-- ВЕХА 84 (26.12.2026): сроки хранения файлов (решение владельца).
--   Стена:     опубликованный пост — 90 дней; в архиве — 30 дней с дня
--              ухода в архив; вернули из архива — 90 дней заново;
--              пост удалили — ближайшей ночью.
--   Обращения: 30 дней.
--   Анкета вычищена (users.purged_at) — файлы человека стираются той же
--              ночью: Стена, обращения, чаты.
--   Чаты в остальном чистит прежний скрипт (90 дней).
-- Здесь — только правила и список. Стирает файлы ночной скрипт
-- ~/purge-help-attachments.sh (в проекте supabase/server/).
-- Повторный запуск безопасен.

begin;

-- С какого дня считать 90 дней, если пост возвращали из архива.
alter table public.help_posts add column if not exists files_from timestamptz;
alter table public.help_attachments add column if not exists purged_at timestamptz;

create or replace function public.help_post_files_clock()
returns trigger
language plpgsql
set search_path = public
as $clock$
begin
  if old.status = 'archived' and new.status = 'active' then
    new.files_from := now();
  elsif new.status = 'archived' and old.status is distinct from 'archived' then
    new.archived_at := coalesce(new.archived_at, now());
  else
    -- Счёт ведёт только база: из приложения его не сдвинуть.
    new.files_from := old.files_from;
  end if;
  return new;
end;
$clock$;

drop trigger if exists trg_help_post_files_clock on public.help_posts;
create trigger trg_help_post_files_clock
  before update on public.help_posts
  for each row execute function public.help_post_files_clock();

-- Очередь «что стереть». Служебная: участникам не видна.
create table if not exists public.file_purge_queue (
  bucket text not null,
  name   text not null,
  reason text not null,
  primary key (bucket, name)
);
alter table public.file_purge_queue enable row level security;
revoke all on public.file_purge_queue from public, anon, authenticated;

-- Собрать список заново. Идём от файлов, которые ЛЕЖАТ НА ПОЛКЕ, —
-- поэтому находятся и файлы давно удалённых постов.
create or replace function public.file_purge_collect()
returns void
language plpgsql
security definer
set search_path = public
as $collect$
begin
  delete from public.file_purge_queue;

  -- Стена: файл есть, а записи о нём нет — пост удалён. Три часа запаса,
  -- чтобы не задеть пост, который публикуют прямо сейчас.
  insert into public.file_purge_queue (bucket, name, reason)
  select o.bucket_id, o.name, 'Стена: пост удалён'
  from storage.objects o
  where o.bucket_id = 'help-attachments'
    and o.created_at < now() - interval '3 hours'
    and not exists (select 1 from public.help_attachments a
                    where a.storage_path = o.name)
  on conflict do nothing;

  -- Стена: вышел срок или вычищена анкета автора.
  insert into public.file_purge_queue (bucket, name, reason)
  select o.bucket_id, o.name,
         case when u.purged_at is not null then 'Стена: анкета удалена'
              when p.status = 'archived' and p.archived_at is not null
                then 'Стена: 30 дней в архиве'
              else 'Стена: 90 дней' end
  from storage.objects o
  join public.help_attachments a on a.storage_path = o.name
  join public.help_posts p on p.id = a.post_id
  left join public.users u on u.id = p.author_id
  where o.bucket_id = 'help-attachments'
    and (
      u.purged_at is not null
      or case when p.status = 'archived' and p.archived_at is not null
              then p.archived_at < now() - interval '30 days'
              else greatest(a.created_at, p.files_from)
                     < now() - interval '90 days' end
    )
  on conflict do nothing;

  -- Обращения: 30 дней; анкета вычищена (отправителя или хозяина
  -- обращения); файл загрузился, а сообщение не ушло.
  insert into public.file_purge_queue (bucket, name, reason)
  select o.bucket_id, o.name,
         case when gone.yes then 'Обращения: анкета удалена'
              when o.created_at < now() - interval '30 days'
                then 'Обращения: 30 дней'
              else 'Обращения: сообщение не отправлено' end
  from storage.objects o
  cross join lateral (
    select exists (select 1 from public.users u
                   where u.id::text = split_part(o.name, '/', 1)
                     and u.purged_at is not null)
        or exists (select 1
                   from public.moderation_messages m
                   join public.appeals ap on ap.id::text = m.request_id::text
                   join public.users u on u.id = ap.user_id
                   where m.request_type = 'appeal'
                     and u.purged_at is not null
                     and m.attachments @> jsonb_build_array(
                           jsonb_build_object('path', o.name))) as yes
  ) gone
  where o.bucket_id = 'moderation-files'
    and (
      gone.yes
      or o.created_at < now() - interval '30 days'
      or (o.created_at < now() - interval '1 day'
          and not exists (select 1 from public.moderation_messages m
                          where m.attachments @> jsonb_build_array(
                                  jsonb_build_object('path', o.name))))
    )
  on conflict do nothing;

  -- Чаты: файлы человека, чья анкета вычищена.
  insert into public.file_purge_queue (bucket, name, reason)
  select o.bucket_id, o.name, 'Чаты: анкета удалена'
  from storage.objects o
  join public.messages m on m.attachment_path = o.name
  join public.users u on u.id = m.sender_id
  where o.bucket_id = 'chat-attachments'
    and u.purged_at is not null
  on conflict do nothing;
end;
$collect$;

-- Следующая пачка для Storage API (до 100 имён), пусто — null.
create or replace function public.file_purge_batch(p_bucket text)
returns text
language sql
security definer
set search_path = public
as $batch$
  select json_build_object('prefixes', json_agg(q.name))::text
  from (select name from public.file_purge_queue
        where bucket = p_bucket order by name limit 100) q
  having count(*) > 0;
$batch$;

-- После удаления: отметить то, чего на полке уже НЕТ, и убрать из
-- очереди. Возвращает, сколько файлов стёрто.
create or replace function public.file_purge_done()
returns integer
language plpgsql
security definer
set search_path = public
as $done$
declare
  gone_names text[];
  n integer;
begin
  create temp table if not exists _gone (bucket text, name text) on commit drop;
  truncate _gone;
  with d as (
    delete from public.file_purge_queue q
    where not exists (select 1 from storage.objects o
                      where o.bucket_id = q.bucket and o.name = q.name)
    returning q.bucket, q.name
  )
  insert into _gone select bucket, name from d;
  get diagnostics n = row_count;

  update public.help_attachments a set purged_at = now()
  from _gone g
  where g.bucket = 'help-attachments' and a.storage_path = g.name
    and a.purged_at is null;

  -- В сообщении остаётся строка «срок хранения истёк».
  select array_agg(name) into gone_names from _gone
  where bucket = 'moderation-files';
  update public.moderation_messages m
  set attachments = (
    select jsonb_agg(case when f.v ->> 'path' = any (gone_names)
                          then f.v || '{"purged": true}'::jsonb else f.v end
                     order by f.i)
    from jsonb_array_elements(m.attachments) with ordinality f(v, i))
  where jsonb_typeof(m.attachments) = 'array'
    and exists (select 1 from jsonb_array_elements(m.attachments) x(v)
                where x.v ->> 'path' = any (gone_names));

  update public.messages m
  set attachment_path = null, attachment_name = null
  from _gone g
  where g.bucket = 'chat-attachments' and m.attachment_path = g.name;

  return n;
end;
$done$;

revoke all on function public.file_purge_collect() from public, anon, authenticated;
revoke all on function public.file_purge_batch(text) from public, anon, authenticated;
revoke all on function public.file_purge_done() from public, anon, authenticated;

commit;

notify pgrst, 'reload schema';

select 'ГОТОВО: правила хранения файлов включены' as "Веха 84";
