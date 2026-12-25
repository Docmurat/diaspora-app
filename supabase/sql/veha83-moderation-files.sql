-- ВЕХА 83 (26.12.2026): фото и документы в обращениях к администрации.
--   • moderation_messages.attachments — список файлов сообщения
--     [{path, name, size, type}], пусто у обычных сообщений;
--   • закрытая полка «moderation-files» (до 15 МБ): файл кладёт человек
--     в СВОЮ папку <его id>/…, видят его сам автор, основатель и
--     модераторы, и участник, в переписку которого файл отправили.
-- Повторный запуск безопасен.

begin;

alter table public.moderation_messages
  add column if not exists attachments jsonb;

do $veha83$
begin
  if not exists (select 1 from pg_constraint
                 where conname = 'moderation_messages_attachments_check') then
    alter table public.moderation_messages
      add constraint moderation_messages_attachments_check
      check (attachments is null
             or (jsonb_typeof(attachments) = 'array'
                 and jsonb_array_length(attachments) <= 10));
  end if;
end
$veha83$;

insert into storage.buckets (id, name, public, file_size_limit)
values ('moderation-files', 'moderation-files', false, 15728640)
on conflict (id) do nothing;

-- Кто может открыть файл. SECURITY DEFINER — чтобы проверка не зависела
-- от правил чтения других таблиц; внутри только auth.uid() (урок 15.08).
create or replace function public.can_view_moderation_file(p_name text)
returns boolean
language sql
stable
security definer
set search_path = public
as $can_view$
  select auth.uid() is not null and (
    split_part(p_name, '/', 1) = auth.uid()::text
    or exists (
      select 1 from public.users u
      where u.id = auth.uid()
        and u.role in ('owner', 'moderator')
        and u.is_deleted = false
    )
    or exists (
      select 1
      from public.moderation_messages m
      join public.appeals a on a.id::text = m.request_id::text
      where m.request_type = 'appeal'
        and a.user_id = auth.uid()
        and m.author_role = 'moderator'
        and coalesce(m.is_internal, false) = false
        and m.attachments @> jsonb_build_array(
              jsonb_build_object('path', p_name))
    )
  );
$can_view$;

revoke all on function public.can_view_moderation_file(text) from public;
grant execute on function public.can_view_moderation_file(text) to authenticated;

drop policy if exists moderation_files_select on storage.objects;
create policy moderation_files_select on storage.objects
  for select to authenticated
  using (bucket_id = 'moderation-files'
         and public.can_view_moderation_file(name));

drop policy if exists moderation_files_insert on storage.objects;
create policy moderation_files_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'moderation-files'
              and split_part(name, '/', 1) = auth.uid()::text);

commit;

notify pgrst, 'reload schema';

select case when
    exists (select 1 from information_schema.columns
            where table_schema = 'public'
              and table_name = 'moderation_messages'
              and column_name = 'attachments')
    and (select count(*) from pg_policies
         where schemaname = 'storage'
           and policyname like 'moderation_files_%') = 2
  then 'ГОТОВО: вложения в обращениях включены'
  else 'НЕ ГОТОВО' end as "Веха 83";
