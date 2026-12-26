-- ВЕХА 87 (26.12.2026).
-- 1) ПОИСК: «бухгалтер Москва» — город сверяется с «Где можно меня
--    найти»; «Компания X Москва» — с городом организации. Удалённый
--    работник по первому запросу уходит в «Возможно, подойдёт».
-- 2) ЧАТ: изменить СВОЁ текстовое сообщение в первые 5 минут —
--    edit_my_message(id, text). Прав на правку messages участникам не
--    добавляем, всё делает функция. Ответ: ok | late | denied.
-- Нужны Вехи 81, 85, 86. Повторный запуск безопасен.

begin;

-- ── 1. ПОИСК ────────────────────────────────────────────────────────

alter table public.people_search
  add column if not exists org text not null default '';

-- «Московский государственный университет» → «мгу» (от трёх слов).
create or replace function public.search_initials(p text)
returns text
language sql
immutable
set search_path = public
as $initials$
  select coalesce((
    select string_agg(left(x.word, 1), '' order by x.n)
    from regexp_split_to_table(public.search_words(p), ' ')
         with ordinality x(word, n)
    where x.word !~ '^[0-9]'
      and x.word <> all (array['ооо','зао','ао','пао','гбуз','фгбу','им','имени'])
    having count(*) >= 3), '');
$initials$;

create or replace function public.people_search_refresh(p_user uuid)
returns void
language plpgsql
security definer
set search_path = public
as $refresh$
declare
  u public.users%rowtype;
  who text;
begin
  delete from public.people_search where user_id = p_user;
  select * into u from public.users where id = p_user;
  if not found or coalesce(u.is_deleted, false) or u.purged_at is not null then
    return;
  end if;

  who := concat_ws(' ', u.first_name, u.last_name, u.category, u.profession);

  insert into public.people_search (user_id, line, strong, weak)
  values (p_user, 0,
    ' ' || public.search_expand(public.search_words(
             concat_ws(' ', who, u.city, u.country))) || ' ',
    ' ' || public.search_words(u.bio) || ' ');

  insert into public.people_search (user_id, line, org, strong)
  select p_user, w.ord,
    -- Только название: по нему видно, что ищут организацию.
    ' ' || public.search_expand(public.search_words(w.v ->> 'org'))
    || ' ' || public.search_initials(w.v ->> 'org') || ' ',
    ' ' || public.search_expand(public.search_words(
             concat_ws(' ', who, w.v ->> 'org', w.v ->> 'city')))
    || ' ' || public.search_initials(w.v ->> 'org')
    || ' '
  from jsonb_array_elements(coalesce(u.workplaces, '[]'::jsonb))
       with ordinality as w(v, ord);
end;
$refresh$;
create or replace function public.search_people(
  p_query  text default '',
  p_saved  boolean default false,
  p_limit  integer default 30,
  p_offset integer default 0
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $search$
declare
  words    text[];
  required text[];
  -- «в», «имени», «г» не ищем вовсе
  stops    constant text[] := array['в','во','на','и','г','гор','ул','им','имени','the','in','of'];
  -- могут совпасть, но не обязаны: один пишет «Клиника Шифа», другой «Шифа»
  generic  constant text[] := array['клиника','клиники','клинике','больница',
    'больницы','больнице','поликлиника','поликлинике','центр','центре',
    'компания','компании','фирма','организация','завод','школа','магазин',
    'ооо','оао','зао','ао','пао','ип','гбуз','гауз','фгбу','гбу','мбуз',
    'фгбоу','clinic','hospital','company'];
  result   jsonb;
begin
  if not (public.is_current_user_admin()
          or (public.is_current_user_member()
              and not public.is_current_user_demo())) then
    return jsonb_build_object('total', 0, 'items', '[]'::jsonb);
  end if;

  p_limit  := least(greatest(coalesce(p_limit, 30), 1), 200);
  p_offset := greatest(coalesce(p_offset, 0), 0);

  select array_agg(distinct w) into words
  from (select w from regexp_split_to_table(
          public.search_words(left(p_query, 200)), ' ') w
        where w <> '' and w <> all (stops) limit 10) x;
  words := coalesce(words, '{}');
  select coalesce(array_agg(w), '{}') into required
  from unnest(words) w where w <> all (generic);
  -- Остались одни цифры («больница 13») или ничего — обязательно всё.
  if not exists (select 1 from unnest(required) w where w !~ '^[0-9]+$') then
    required := words;
  end if;

  with visible as materialized (
    select u.id, u.created_at
    from public.users u
    where u.moderation_status = 'approved'
      and not coalesce(u.is_blocked, false)
      and not coalesce(u.is_deleted, false)
      and not coalesce(u.is_demo, false)
      and (not coalesce(p_saved, false) or exists (
        select 1 from public.favorites f
        where f.user_id::text = auth.uid()::text
          and f.favorite_user_id::text = u.id::text))
  ),
  q as materialized (
    select w as word, w = any (required) as req, w ~ '^[0-9]+$' as num,
           -- Окончание длинного слова не важно: «Калинина» = «Калинин».
           case when char_length(w) >= 6 then
             regexp_replace(w, '(?<=.{4})(ами|ями|ого|его|ому|ему|ыми|ими|ой|ей|ом|ем|ах|ях|ая|яя|ое|ее|ые|ие|ый|ий|ую|юю|а|я|о|е|ы|и|у|ю|ь|й)$', '')
           else w end as stem
    from unnest(words) w
  ),
  hit as (
    select s.user_id, s.line, q.word, q.req,
      -- Слово нашлось в НАЗВАНИИ этого места работы?
      (s.line > 0 and case when q.num
         then s.org like '% ' || q.word || ' %'
         else s.org like '% ' || q.stem || '%' end) as in_org,
      case
        when s.strong like '% ' || q.word || ' %' then 3.0
        when q.num then case when s.weak like '% ' || q.word || ' %' then 1.0 else 0 end
        when s.strong like '% ' || q.word || '%' then 2.5
        when s.strong like '% ' || q.stem || '%' then 2.0
        when s.weak like '% ' || q.stem || '%' then 1.0
        -- середина слова: годится только для «Возможно, подойдёт»
        when char_length(q.word) >= 4
             and (s.strong like '%' || q.word || '%'
                  or s.weak like '%' || q.word || '%') then 0.1
        else 0
      end as score
    from public.people_search s
    join visible v on v.id = s.user_id
    cross join q
  ),
  by_line as (
    select user_id, line,
           -- Ищут организацию (её название есть в запросе) — важен её
           -- город; ищут человека — важно, где его можно найти, то есть
           -- только строчка «дом» (решение владельца 26.12.2026).
           bool_and(score >= 1 or not req)
             and (line = 0 or bool_or(in_org)) as whole,
           sum(case when req then score else score * 0.2 end) as score
    from hit group by user_id, line
  ),
  best as (
    select distinct on (user_id) user_id, whole, score
    from by_line order by user_id, whole desc, score desc
  ),
  by_user as (
    select user_id, count(distinct word) filter (where req and score > 0) as found
    from hit group by user_id
  ),
  ranked as (
    select v.id, v.created_at, 1 as match, 0.0 as score
    from visible v where cardinality(words) = 0
    union all
    select v.id, v.created_at,
           case when l.whole then 1 else 2 end, l.score
    from visible v
    join by_user b on b.user_id = v.id and b.found = cardinality(required)
    join best l on l.user_id = v.id
    where cardinality(words) > 0
  ),
  page as (
    select * from ranked
    order by match, score desc, created_at desc, id
    limit p_limit offset p_offset
  )
  select jsonb_build_object(
    'total', (select count(*) from ranked),
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
          'id', u.id, 'first_name', u.first_name, 'last_name', u.last_name,
          'birth_date', u.birth_date, 'country', u.country, 'city', u.city,
          'category', u.category, 'profession', u.profession,
          'workplaces', u.workplaces, 'bio', u.bio, 'telegram', u.telegram,
          'extra_info', u.extra_info, 'avatar_path', u.avatar_path,
          'created_at', u.created_at, 'match', p.match)
        order by p.match, p.score desc, p.created_at desc, p.id)
      from page p join public.users u on u.id = p.id), '[]'::jsonb))
  into result;

  return result;
end;
$search$;

-- Пересчитать поиск по всем анкетам.
select count(public.people_search_refresh(id)) as "Анкет обработано"
from public.users;

-- ── 2. ИЗМЕНИТЬ СООБЩЕНИЕ ───────────────────────────────────────────

alter table public.messages add column if not exists edited_at timestamptz;

create or replace function public.edit_my_message(p_message_id text, p_text text)
returns text
language plpgsql
security definer
set search_path = public
as $edit$
declare
  m public.messages%rowtype;
  new_text text := btrim(coalesce(p_text, ''), E' \n\r\t');
begin
  if auth.uid() is null or not public.is_current_user_member()
     or new_text = '' or char_length(new_text) > 10000 then
    return 'denied';
  end if;

  select * into m
  from public.messages
  where id::text = p_message_id and sender_id = auth.uid()
  for update;

  if not found or m.is_deleted or m.attachment_type is not null then
    return 'denied';
  end if;
  -- Переписка закрыта блокировкой — менять тоже нельзя.
  if exists (
    select 1
    from public.chat_participants cp
    join public.user_blocks b
      on (b.blocker_user_id = cp.user_id and b.blocked_user_id = m.sender_id)
      or (b.blocker_user_id = m.sender_id and b.blocked_user_id = cp.user_id)
    where cp.chat_id = m.chat_id and cp.user_id <> m.sender_id
  ) then
    return 'denied';
  end if;
  if m.text = new_text then
    return 'ok';
  end if;
  -- Начать можно в первые 5 минут (следит приложение), ещё 2 минуты —
  -- чтобы дописать начатое.
  if m.created_at < now() - interval '7 minutes' then
    return 'late';
  end if;

  update public.notifications n
  set body = left(new_text, 140)
  from public.chat_participants cp
  where cp.chat_id = m.chat_id
    and cp.user_id <> m.sender_id
    and n.user_id = cp.user_id
    and n.type = 'message'
    and n.link like '/chat?userId=' || m.sender_id::text || '&%'
    and n.body = left(coalesce(m.text, ''), 140)
    and n.created_at between m.created_at - interval '3 seconds'
                         and m.created_at + interval '3 seconds';

  update public.messages
  set text = new_text, edited_at = now(), updated_at = now()
  where id = m.id;

  update public.chats c
  set last_message_text = new_text
  where c.id = m.chat_id
    and not exists (
      select 1 from public.messages x
      where x.chat_id = m.chat_id and x.created_at > m.created_at
    );

  return 'ok';
end;
$edit$;

revoke all on function public.edit_my_message(text, text) from public, anon;
grant execute on function public.edit_my_message(text, text) to authenticated;

commit;

notify pgrst, 'reload schema';

select case when
    exists (select 1 from pg_proc where proname = 'edit_my_message')
    and has_column_privilege('authenticated', 'public.messages', 'edited_at', 'SELECT')
    and (select prosrc from pg_proc where proname = 'search_people') like '%in_org%'
  then 'ГОТОВО: поиск и изменение сообщений включены'
  else 'НЕ ГОТОВО: пришлите этот вывод' end as "Веха 87";
