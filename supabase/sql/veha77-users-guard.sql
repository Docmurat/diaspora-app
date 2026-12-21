-- Веха 77 «Сторож анкеты» (аудит правил записи 21.12.2026).
-- Запуск на ВМ (один раз; повторный запуск безопасен):
--   docker exec -i supabase-db psql -U supabase_admin -d postgres -v ON_ERROR_STOP=1 < ~/veha77-users-guard.sql
--
-- Что нашёл аудит (audit-server-4): правило «Users can update own profile»
-- разрешает человеку менять СВОЮ строку users целиком, без ограничений
-- по полям, а защитного триггера не было. Значит, участник в обход
-- приложения мог сам себе поставить role = 'owner' / 'moderator',
-- moderation_status = 'approved', снять блокировку, вернуть удалённый
-- профиль, подтвердить себе квалификацию. При регистрации (insert своей
-- строки) — так же сразу записать себя одобренным модератором.
--
-- Что делаем: сторож BEFORE INSERT/UPDATE на users. Он срабатывает
-- ТОЛЬКО когда запрос идёт напрямую от вошедшего человека (роль
-- authenticated) и человек НЕ основатель и НЕ модератор. Серверные
-- функции (security definer), триггеры и модерация его не замечают.
-- Всё, что делает приложение участника, разрешено как раньше (сверено с
-- кодом: регистрация, анкета, экран ожидания, обращение, удаление
-- профиля, «в сети», фильтры стены).
--
-- Правила для участника:
--   • role, is_blocked, is_demo, qualification_confirmed_at,
--     invited_by_user_id, invite_code_used — менять нельзя;
--   • is_deleted — можно только включить (удалить себя), вернуть — нет;
--   • moderation_status — можно поменять только на 'pending' или
--     'needs_revision' (повторная подача), 'approved' — никогда;
--   • имя и фамилию одобренный участник меняет только через заявку
--     «Смена ФИО» (во время доработки анкеты — можно, как в приложении);
--   • сменил категорию — подтверждённая квалификация снимается (иначе
--     открылись бы скрытые материалы чужой категории).
-- При регистрации участник может создать себя только как
-- role='user', moderation_status='pending', без блокировок и отметок.

begin;

create or replace function public.guard_users_self_edit()
returns trigger
language plpgsql
-- НЕ security definer: сторожу нужно видеть, КТО на самом деле пишет
-- (current_user = authenticated у запроса из приложения; у серверных
-- функций — их владелец).
security invoker
set search_path = public
as $$
begin
  -- Не прямой запрос человека (сервер, функции, триггеры) — не трогаем.
  if current_user <> 'authenticated' then
    return new;
  end if;

  -- Основатель и модераторы правят как раньше.
  if public.is_current_user_admin() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if coalesce(new.role, 'user') <> 'user'
       or coalesce(new.moderation_status, 'pending') <> 'pending'
       or coalesce(new.is_blocked, false)
       or coalesce(new.is_deleted, false)
       or coalesce(new.is_demo, false)
       or new.qualification_confirmed_at is not null then
      raise exception 'Нельзя: новая анкета создаётся только как обычная заявка';
    end if;
    return new;
  end if;

  -- UPDATE своей строки
  if new.role is distinct from old.role
     or new.is_blocked is distinct from old.is_blocked
     or new.is_demo is distinct from old.is_demo
     or new.invited_by_user_id is distinct from old.invited_by_user_id
     or new.invite_code_used is distinct from old.invite_code_used then
    raise exception 'Нельзя: эти поля меняет только администрация';
  end if;

  if coalesce(old.is_deleted, false) and not coalesce(new.is_deleted, false) then
    raise exception 'Нельзя: восстановить профиль может только основатель';
  end if;

  if new.moderation_status is distinct from old.moderation_status
     and new.moderation_status not in ('pending', 'needs_revision') then
    raise exception 'Нельзя: статус анкеты меняет только модерация';
  end if;

  if old.moderation_status = 'approved'
     and (new.first_name is distinct from old.first_name
          or new.last_name is distinct from old.last_name) then
    raise exception 'Нельзя: имя меняется через заявку «Смена ФИО»';
  end if;

  if new.category is distinct from old.category then
    -- Новая категория — квалификацию нужно подтвердить заново.
    new.qualification_confirmed_at := null;
  elsif new.qualification_confirmed_at is distinct from old.qualification_confirmed_at then
    raise exception 'Нельзя: квалификацию подтверждает только модерация';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_guard_users_self_edit on public.users;
create trigger trg_guard_users_self_edit
  before insert or update on public.users
  for each row execute function public.guard_users_self_edit();

commit;

-- Проверка: должно показать 1.
select count(*) as storozh_anket
from pg_trigger
where tgname = 'trg_guard_users_self_edit' and not tgisinternal;
