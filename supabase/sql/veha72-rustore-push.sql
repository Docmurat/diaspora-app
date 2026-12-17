-- Веха 72 «Пуши в приложении из RuStore»: каналы доставки в подписках.
-- Запуск на ВМ (один раз, повторный запуск безопасен):
--   docker exec -i supabase-db psql -U supabase_admin -d postgres -v ON_ERROR_STOP=1 < ~/veha72-rustore-push.sql
-- После — cd ~/supabase && docker compose restart rest
--
-- Что меняется:
-- 1) push_subscriptions.kind — канал: web (сайт, Веха 65), rustore
--    (Android из RuStore, сейчас), fcm и apns — заготовки под Google
--    Play и App Store. У приложений адрес устройства (токен) лежит в той
--    же колонке endpoint (она уже уникальна), ключи p256dh/auth нужны
--    только сайту — у остальных пустые.
-- 2) register_push_token(...) — приложение записывает адрес телефона.
--    Один телефон — одна запись, за последним вошедшим: если на этом
--    телефоне раньше сидел другой участник, его запись стирается, и
--    его пуши сюда больше не придут.
-- Сайт и его записи не меняются (у них kind = 'web' по умолчанию).

begin;

alter table public.push_subscriptions
  add column if not exists kind text not null default 'web';

alter table public.push_subscriptions
  drop constraint if exists push_subscriptions_kind_check;
alter table public.push_subscriptions
  add constraint push_subscriptions_kind_check
  check (kind in ('web', 'rustore', 'fcm', 'apns'));

alter table public.push_subscriptions alter column p256dh drop not null;
alter table public.push_subscriptions alter column auth drop not null;

-- У сайта ключи шифрования по-прежнему обязательны.
alter table public.push_subscriptions
  drop constraint if exists push_subscriptions_web_keys_check;
alter table public.push_subscriptions
  add constraint push_subscriptions_web_keys_check
  check (kind <> 'web' or (p256dh is not null and auth is not null));

create or replace function public.register_push_token(
  p_kind text,
  p_token text,
  p_lang text default 'ru',
  p_device text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $reg$
declare
  v_uid uuid := auth.uid();
  v_lang text;
begin
  if v_uid is null then
    raise exception 'Нужен вход';
  end if;

  if p_kind is null or p_kind not in ('rustore', 'fcm', 'apns') then
    raise exception 'Неизвестный канал пушей';
  end if;

  if p_token is null or length(p_token) < 8 or length(p_token) > 4096 then
    raise exception 'Неверный адрес устройства';
  end if;

  v_lang := case when p_lang in ('ru', 'en', 'kb') then p_lang else 'ru' end;

  -- Телефон перешёл к другому участнику — прежняя запись уходит.
  delete from public.push_subscriptions
   where endpoint = p_token
     and user_id <> v_uid;

  insert into public.push_subscriptions
    (user_id, endpoint, p256dh, auth, lang, user_agent, kind, updated_at)
  values
    (v_uid, p_token, null, null, v_lang, left(p_device, 200), p_kind, now())
  on conflict (endpoint) do update
    set lang = excluded.lang,
        user_agent = excluded.user_agent,
        kind = excluded.kind,
        updated_at = now();
end;
$reg$;

revoke all on function public.register_push_token(text, text, text, text) from public, anon;
grant execute on function public.register_push_token(text, text, text, text) to authenticated;

commit;

-- Свежее устройство таблицы — службе API.
notify pgrst, 'reload schema';
