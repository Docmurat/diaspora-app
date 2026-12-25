-- ВЕХА 80 (25.12.2026): ответ на сообщение в чате.
-- В messages появляется поле reply_to — на какое сообщение отвечает это.
-- Ответить можно только на сообщение ИЗ ТОГО ЖЕ чата (держит сама база).
-- Если исходное сообщение исчезнет, ответ останется, цитата — нет.
-- Повторный запуск безопасен. Правила доступа не меняются.

begin;

do $veha80$
declare
  id_type text;
begin
  select format_type(a.atttypid, a.atttypmod) into id_type
  from pg_attribute a
  where a.attrelid = 'public.messages'::regclass and a.attname = 'id';

  execute format(
    'alter table public.messages add column if not exists reply_to %s', id_type);

  if not exists (select 1 from pg_constraint where conname = 'messages_id_chat_key'
                 and conrelid = 'public.messages'::regclass) then
    alter table public.messages
      add constraint messages_id_chat_key unique (id, chat_id);
  end if;

  if not exists (select 1 from pg_constraint where conname = 'messages_reply_to_fkey'
                 and conrelid = 'public.messages'::regclass) then
    alter table public.messages
      add constraint messages_reply_to_fkey
      foreign key (reply_to, chat_id) references public.messages (id, chat_id)
      on delete set null (reply_to);
  end if;
end
$veha80$;

create index if not exists messages_reply_to_idx
  on public.messages (reply_to) where reply_to is not null;

commit;

notify pgrst, 'reload schema';

select 'ГОТОВО: поле reply_to есть' as "Веха 80"
from information_schema.columns
where table_schema = 'public' and table_name = 'messages'
  and column_name = 'reply_to';
