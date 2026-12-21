-- Веха 74 «Афиша»: мероприятия во вкладке «Знания» (пилюля «Афиша»).
-- Запуск на ВМ (один раз, повторный запуск безопасен):
--   docker exec -i supabase-db psql -U supabase_admin -d postgres -v ON_ERROR_STOP=1 < ~/veha74-events.sql
--
-- Что делает:
--   1) таблица public.events (название, описание, дата, время, город,
--      страна, место, ссылка, картинка);
--   2) читать могут все вошедшие участники;
--   3) добавлять, править и удалять — только основатель и модераторы
--      (та же проверка public.can_manage_resources() из Вехи 71).
-- Картинки афиши лежат на ТОЙ ЖЕ полке «resources» (папка events/):
-- правила полки из Вехи 71 уже пускают туда основателя и модераторов,
-- новой полки не нужно.
-- Предложения мероприятий от участников таблиц НЕ требуют: идут
-- конвейером «Обращения», как предложения ресурсов.

begin;

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 100),
  description text not null check (char_length(btrim(description)) between 1 and 1500),
  event_date date not null,
  -- Время начала «ЧЧ:ММ» — по желанию.
  event_time text check (event_time is null or event_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  city text not null check (char_length(btrim(city)) between 1 and 60),
  country text not null default '' check (char_length(country) <= 60),
  place text check (place is null or char_length(place) <= 150),
  url text check (url is null or url ~* '^https?://'),
  image_url text,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_events_date on public.events (event_date, event_time);

alter table public.events enable row level security;

drop policy if exists events_select on public.events;
create policy events_select on public.events
  for select to authenticated
  using (true);

drop policy if exists events_insert on public.events;
create policy events_insert on public.events
  for insert to authenticated
  with check (public.can_manage_resources());

drop policy if exists events_update on public.events;
create policy events_update on public.events
  for update to authenticated
  using (public.can_manage_resources())
  with check (public.can_manage_resources());

drop policy if exists events_delete on public.events;
create policy events_delete on public.events
  for delete to authenticated
  using (public.can_manage_resources());

grant select, insert, update, delete on public.events to authenticated;
grant all on public.events to service_role;

commit;

notify pgrst, 'reload schema';

-- Проверка: должно показать 4.
select count(*) as pravil_afishi
from pg_policies
where schemaname = 'public' and tablename = 'events';
