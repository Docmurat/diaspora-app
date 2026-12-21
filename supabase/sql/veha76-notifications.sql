-- Веха 76 «Уведомления: чаты — сервером, подделка — закрыта» (21.12.2026).
-- Запуск на ВМ (один раз; повторный запуск безопасен):
--   docker exec -i supabase-db psql -U supabase_admin -d postgres -v ON_ERROR_STOP=1 < ~/veha76-notifications.sql
--
-- Что нашёл аудит (audit-server-3):
--   1) правило «insert notifications» — with check (true): ЛЮБОЙ вошедший
--      мог создать уведомление ЛЮБОМУ человеку с любым текстом и ссылкой,
--      и оно уходило пушем (путь для обмана);
--   2) уведомление о новом сообщении в чате создавал ТЕЛЕФОН отправителя
--      (messageService.notifyParticipants): нет связи / закрыл
--      приложение — получатель без уведомления и пуша.
-- Что делаем:
--   а) триггер trg_notify_new_message на messages — уведомление о
--      сообщении теперь создаёт СЕРВЕР (тот же заголовок, текст, ссылка);
--   б) вставлять уведомления вручную могут только основатель и
--      модераторы (их служебные «Заявка одобрена» и т.п.) и не типа
--      'message' — так старые версии приложения без обновления не
--      сделают дублей: их попытка тихо не пройдёт, сервер пришлёт сам.
-- ЗАЩИТА: если хоть одна функция, которая пишет в notifications, НЕ
-- security definer (работает с правами человека), файл ОСТАНОВИТСЯ и
-- ничего не поменяет — иначе ужесточение сломало бы её.
-- «Выходной» не трогаем: признак задачи модерации глушилка ставит сама
-- по ссылке '/moderation%' — проверено, работает для всех.

begin;

do $$
declare
  bad text;
begin
  select string_agg(p.proname, ', ')
    into bad
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public'
    and p.prosrc ilike '%insert into%notifications%'
    and not p.prosecdef
    and p.proname <> 'notify_on_new_message';

  if bad is not null then
    raise exception 'СТОП: функции пишут уведомления без security definer: %', bad;
  end if;
end $$;

-- Кодирование для ссылки (как encodeURIComponent в приложении).
create or replace function public.url_encode(input text)
returns text
language plpgsql
immutable
as $$
declare
  bytes bytea := convert_to(coalesce(input, ''), 'UTF8');
  result text := '';
  i int;
  c int;
begin
  for i in 0 .. length(bytes) - 1 loop
    c := get_byte(bytes, i);
    if (c between 48 and 57) or (c between 65 and 90) or (c between 97 and 122)
       or c in (45, 46, 95, 126) then
      result := result || chr(c);
    else
      result := result || '%' || upper(lpad(to_hex(c), 2, '0'));
    end if;
  end loop;
  return result;
end;
$$;

-- Уведомление о новом сообщении — каждому участнику чата, кроме автора.
-- Повторяет прежний код приложения (messageService.notifyParticipants).
create or replace function public.notify_on_new_message()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  sender_name text;
begin
  select nullif(btrim(coalesce(u.first_name, '') || ' ' || coalesce(u.last_name, '')), '')
    into sender_name
  from public.users u
  where u.id = new.sender_id;

  sender_name := coalesce(sender_name, 'Участник');

  insert into public.notifications (user_id, type, title, body, link)
  select cp.user_id,
         'message',
         'Новое сообщение: ' || sender_name,
         left(coalesce(new.text, ''), 140),
         '/chat?userId=' || new.sender_id::text || '&name=' || public.url_encode(sender_name)
  from public.chat_participants cp
  where cp.chat_id = new.chat_id
    and cp.user_id <> new.sender_id;

  return new;
end;
$$;

drop trigger if exists trg_notify_new_message on public.messages;
create trigger trg_notify_new_message
  after insert on public.messages
  for each row execute function public.notify_on_new_message();

-- Ручная вставка уведомлений — только основатель и модераторы, не чатовые.
alter policy "insert notifications" on public.notifications
  with check (public.is_current_user_admin() and type <> 'message');

commit;

-- Проверка: триггер есть (1) и правило вставки ужесточено (t).
select
  (select count(*) from pg_trigger
    where tgname = 'trg_notify_new_message' and not tgisinternal) as trigger_chata,
  (select with_check ilike '%is_current_user_admin%' from pg_policies
    where schemaname = 'public' and tablename = 'notifications'
      and policyname = 'insert notifications') as vstavka_zakryta;
