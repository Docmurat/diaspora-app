-- Веха 75 «Закрываем чтение для чужих» (аудит 21.12.2026).
-- Запуск на ВМ (один раз; повторный запуск безопасен):
--   docker exec -i supabase-db psql -U supabase_admin -d postgres -v ON_ERROR_STOP=1 < ~/veha75-security.sql
--
-- Что нашёл аудит:
--   1) стена помощи (посты, комментарии, вложения) читалась БЕЗ ВХОДА —
--      правила стояли на «public» и пропускали активные посты всем;
--   2) список участников, открытые телефоны, ресурсы и афишу мог читать
--      любой вошедший — в том числе ещё НЕ одобренный и заблокированный.
-- Что делаем: вводим проверку «я — одобренный, не заблокированный, не
-- удалённый участник» и добавляем её в эти правила. Всё остальное в
-- правилах — СЛОВО В СЛОВО как было (сверено с выводом аудита).
-- Основатель и модераторы — одобренные участники, их это не задевает.
-- Демо-аккаунт одобрен: видит то же, что раньше (свои запреты у него
-- остаются в правилах как были).

begin;

create or replace function public.is_current_user_member()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.users u
    where u.id = auth.uid()
      and u.moderation_status = 'approved'
      and u.is_blocked = false
      and u.is_deleted = false
  );
$$;

revoke all on function public.is_current_user_member() from public;
grant execute on function public.is_current_user_member() to authenticated, anon;

-- 1. Анкеты: чужие одобренные — только участнику.
alter policy "Approved users are visible to authenticated users" on public.users
  using (
    ((moderation_status = 'approved' and is_blocked = false and is_deleted = false
      and coalesce(is_demo, false) = false and not public.is_current_user_demo()
      and public.is_current_user_member()))
    or (auth.uid() = id)
    or public.is_current_user_admin()
  );

-- 2. Телефоны: открытый телефон — только участнику.
alter policy "phone read own visible or admin" on public.users_private
  using (
    (auth.uid() = user_id)
    or public.is_current_user_admin()
    or (public.is_current_user_member() and exists (
      select 1 from public.users u
      where u.id = users_private.user_id
        and u.phone_visible = true
        and u.moderation_status = 'approved'
        and u.is_blocked = false
        and u.is_deleted = false))
  );

-- 3. Посты стены: активные и архивные — только участникам.
alter policy hp_select on public.help_posts
  using (
    ((status = any (array['active', 'archived']) and public.is_current_user_member()))
    or (author_id = auth.uid())
    or exists (select 1 from public.users u
               where u.id = auth.uid() and u.role = any (array['owner', 'moderator']))
  );

-- 4. Комментарии стены — только участникам.
alter policy hc_select on public.help_comments
  using (
    (public.is_current_user_member() and exists (
      select 1 from public.help_posts p
      where p.id = help_comments.post_id
        and p.status <> 'blocked'
        and (p.comments_hidden = false
             or p.author_id = auth.uid()
             or exists (select 1 from public.users u
                        where u.id = auth.uid()
                          and u.qualification_confirmed_at is not null
                          and u.category = p.category))))
    or exists (select 1 from public.help_posts p
               where p.id = help_comments.post_id and p.author_id = auth.uid())
    or exists (select 1 from public.users u
               where u.id = auth.uid() and u.role = any (array['owner', 'moderator']))
  );

-- 5. Вложения стены (записи о файлах) — только участникам.
alter policy ha_select on public.help_attachments
  using (
    (public.is_current_user_member()
     and exists (select 1 from public.help_posts p
                 where p.id = help_attachments.post_id
                   and (p.status = any (array['active', 'archived']) or p.author_id = auth.uid()))
     and (is_hidden = false
          or exists (select 1 from public.help_posts p
                     where p.id = help_attachments.post_id and p.author_id = auth.uid())
          or exists (select 1 from public.help_posts p, public.users u
                     where p.id = help_attachments.post_id
                       and u.id = auth.uid()
                       and u.qualification_confirmed_at is not null
                       and u.category = p.category)))
    or exists (select 1 from public.users u
               where u.id = auth.uid() and u.role = any (array['owner', 'moderator']))
  );

-- 6. Ресурсы и Афиша — только участникам.
alter policy resources_select on public.resources
  using (public.is_current_user_member());

alter policy events_select on public.events
  using (public.is_current_user_member());

-- 7. Файлы вложений стены на полке — дополнительно только участникам.
alter policy "help members can view attachments" on storage.objects
  using (
    bucket_id = 'help-attachments'
    and public.is_current_user_member()
    and public.can_view_help_object(((storage.foldername(name))[1])::uuid,
                                    (storage.foldername(name))[2])
  );

commit;

notify pgrst, 'reload schema';

-- Проверка: должно показать 8 (правил с новой проверкой).
select count(*) as zakryto_pravil
from pg_policies
where (qual ilike '%is_current_user_member%')
  and ((schemaname = 'public' and tablename in
        ('users','users_private','help_posts','help_comments','help_attachments','resources','events'))
       or (schemaname = 'storage' and tablename = 'objects'));
