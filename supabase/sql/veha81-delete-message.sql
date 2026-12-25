-- ВЕХА 81 (25.12.2026): удалить СВОЁ сообщение в чате — у обоих.
-- delete_my_message(id):
--   • только автор и только своё; прав на правку messages участникам не
--     добавляем — всё делает эта функция;
--   • текст и имя файла СТИРАЮТСЯ, на их месте «Сообщение удалено»;
--   • превью в списке чатов меняется, если сообщение было последним;
--   • уведомление о нём в колокольчике собеседника убирается (пуш, уже
--     показанный на телефоне, отозвать нельзя).
-- Файл вложения удаляет приложение (правило chat_files_delete_own);
-- не вышло — уберёт 90-дневный чистильщик: путь к файлу сохраняем.
-- Повторный запуск безопасен.

begin;

create or replace function public.delete_my_message(p_message_id text)
returns boolean
language plpgsql
security definer
set search_path = public
as $veha81$
declare
  m public.messages%rowtype;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  select * into m
  from public.messages
  where id::text = p_message_id and sender_id = auth.uid()
  for update;

  if not found then
    return false;
  end if;
  if m.is_deleted then
    return true;
  end if;

  delete from public.notifications n
  using public.chat_participants cp
  where cp.chat_id = m.chat_id
    and cp.user_id <> m.sender_id
    and n.user_id = cp.user_id
    and n.type = 'message'
    and n.link like '/chat?userId=' || m.sender_id::text || '&%'
    and n.body = left(coalesce(m.text, ''), 140)
    and n.created_at between m.created_at - interval '3 seconds'
                         and m.created_at + interval '3 seconds';

  update public.messages
  set is_deleted = true,
      text = 'Сообщение удалено',
      attachment_name = null,
      updated_at = now()
  where id = m.id;

  update public.chats c
  set last_message_text = 'Сообщение удалено'
  where c.id = m.chat_id
    and not exists (
      select 1 from public.messages x
      where x.chat_id = m.chat_id and x.created_at > m.created_at
    );

  return true;
end;
$veha81$;

revoke all on function public.delete_my_message(text) from public;
revoke all on function public.delete_my_message(text) from anon;
grant execute on function public.delete_my_message(text) to authenticated;

-- Файл с полки может убрать только автор сообщения, к которому он приложен.
drop policy if exists chat_files_delete_own on storage.objects;
create policy chat_files_delete_own on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'chat-attachments'
    and exists (
      select 1 from public.messages m
      where m.attachment_path = storage.objects.name
        and m.sender_id = auth.uid()
    )
  );

commit;

notify pgrst, 'reload schema';

select case when
    exists (select 1 from pg_proc where proname = 'delete_my_message')
    and exists (select 1 from pg_policies where schemaname = 'storage'
                and policyname = 'chat_files_delete_own')
  then 'ГОТОВО: удаление сообщений включено'
  else 'НЕ ГОТОВО' end as "Веха 81";
