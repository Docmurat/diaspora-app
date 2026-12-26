-- ВЕХА 85 (26.12.2026): МЕСТО РАБОТЫ, ПОИСК НА СЕРВЕРЕ, порядок в странах.
--   • users.workplaces — до трёх мест: [{"org": "...", "city": "..."}],
--     пусто у тех, кто не указал. Лежит в самой анкете, поэтому
--     отдельных запросов к базе не добавляет;
--   • триггер приводит в порядок: лишние пробелы, пустые строки; «РФ»,
--     «Российская Федерация», «Russia» → «Россия» (в том числе от старых
--     версий приложения); профиль удалён — места работы стираются;
--   • city_suggestions() — города, которые указали хотя бы ДВА участника
--     (только названия: ни имён, ни количества);
--   • search_people() — список людей и поиск страницами, на сервере;
--   • уже заполненные анкеты: все варианты России → «Россия».
-- Повторный запуск безопасен.

begin;

alter table public.users add column if not exists workplaces jsonb;

create or replace function public.workplaces_valid(p jsonb)
returns boolean
language plpgsql
immutable
set search_path = public
as $valid$
declare
  item jsonb;
begin
  if p is null then return true; end if;
  if jsonb_typeof(p) <> 'array' then return false; end if;
  if jsonb_array_length(p) not between 1 and 3 then return false; end if;
  for item in select value from jsonb_array_elements(p) loop
    if jsonb_typeof(item) <> 'object'
       or jsonb_typeof(item -> 'org') is distinct from 'string'
       or jsonb_typeof(item -> 'city') is distinct from 'string'
       or char_length(item ->> 'org') not between 2 and 120
       or char_length(item ->> 'city') not between 2 and 60 then
      return false;
    end if;
  end loop;
  return true;
end;
$valid$;

do $veha85$
begin
  if not exists (select 1 from pg_constraint
                 where conname = 'users_workplaces_check') then
    alter table public.users
      add constraint users_workplaces_check
      check (public.workplaces_valid(workplaces));
  end if;
end
$veha85$;

-- Страны хранятся списком через запятую (Веха 24): порядок и число
-- частей менять нельзя, правим только написание каждой.
create or replace function public.tidy_countries(p text)
returns text
language sql
immutable
set search_path = public
as $tidy$
  select string_agg(
    case when regexp_replace(lower(part), '[^a-zа-яё]', '', 'g') in
      ('рф', 'россия', 'россии', 'росия', 'рассия', 'российскаяфедерация',
       'rf', 'russia', 'russianfederation', 'rossiya', 'rossia')
      then 'Россия' else btrim(part) end,
    ', ' order by ord)
  from unnest(string_to_array(p, ',')) with ordinality as x(part, ord);
$tidy$;

create or replace function public.users_tidy_profile()
returns trigger
language plpgsql
set search_path = public
as $trg$
begin
  if coalesce(new.is_deleted, false) or new.purged_at is not null then
    new.workplaces := null;
  elsif jsonb_typeof(new.workplaces) = 'array' then
    -- Берём только название и город; полностью пустые места отбрасываем.
    select jsonb_agg(jsonb_build_object('org', w.org, 'city', w.city)
                     order by w.ord)
    into new.workplaces
    from (
      select ord,
        btrim(regexp_replace(coalesce(v ->> 'org', ''), '\s+', ' ', 'g')) as org,
        btrim(regexp_replace(coalesce(v ->> 'city', ''), '\s+', ' ', 'g')) as city
      from jsonb_array_elements(new.workplaces) with ordinality as e(v, ord)
    ) w
    where w.org <> '' or w.city <> '';
  elsif jsonb_typeof(new.workplaces) = 'null' then
    new.workplaces := null;
  end if;

  if new.country is not null and new.country <> '' then
    new.country := public.tidy_countries(new.country);
  end if;
  return new;
end;
$trg$;

-- «update of …»: на ежеминутную отметку «в сети» триггер не срабатывает.
drop trigger if exists trg_users_tidy_profile on public.users;
create trigger trg_users_tidy_profile
  before insert or update of workplaces, country, is_deleted, purged_at
  on public.users
  for each row execute function public.users_tidy_profile();

create or replace function public.city_suggestions()
returns table (city text, country text)
language sql
stable
security definer
set search_path = public
as $cities$
  with u as (
    select id, country, city, workplaces
    from public.users
    where moderation_status = 'approved'
      and not coalesce(is_deleted, false)
      and not coalesce(is_blocked, false)
      and not coalesce(is_demo, false)
  ),
  named as (
    select u.id, btrim(c.part) as city,
           nullif(btrim((string_to_array(u.country, ','))[c.ord]), '') as country
    from u, unnest(string_to_array(u.city, ',')) with ordinality as c(part, ord)
    union all
    select u.id, btrim(w.v ->> 'city'), null
    from u, jsonb_array_elements(coalesce(u.workplaces, '[]'::jsonb)) as w(v)
  )
  select mode() within group (order by n.city),
         mode() within group (order by n.country)
  from named n
  where char_length(n.city) between 2 and 60
  group by lower(replace(n.city, 'ё', 'е'))
  having count(distinct n.id) >= 2
  order by 1
  limit 1000;
$cities$;

revoke all on function public.city_suggestions() from public;
grant execute on function public.city_suggestions() to anon, authenticated;

-- ── ПОИСК ЛЮДЕЙ НА СЕРВЕРЕ ──────────────────────────────────────────
-- У человека несколько СТРОЧЕК: «дом» (имя, сфера, профессия, город и
-- страна жизни, «О себе») и по одной на каждое место работы (имя, сфера,
-- профессия, организация, город организации). Все слова запроса должны
-- найтись в ОДНОЙ строчке — поэтому «ГКБ 13 Москва» не найдёт того, кто
-- живёт в Москве, а в ГКБ 13 работает в Черкесске (такие идут ниже,
-- match = 2, «Возможно, подойдёт»).

-- «ГКБ №13-А» → «гкб 13 а»
create or replace function public.search_words(p text)
returns text
language sql
immutable
set search_path = public
as $words$
  select btrim(regexp_replace(
    regexp_replace(
      regexp_replace(replace(lower(coalesce(p, '')), 'ё', 'е'),
                     '([0-9])([^0-9[:space:]])', '\1 \2', 'g'),
      '([^0-9[:space:]])([0-9])', '\1 \2', 'g'),
    '[^[:alnum:]]+', ' ', 'g'));
$words$;

-- К тексту анкеты добавляем сокращения и полные названия.
create or replace function public.search_expand(p text)
returns text
language sql
immutable
set search_path = public
as $expand$
  select p || coalesce((
    select ' ' || string_agg(v.names, ' ')
    from (values
      (array['гкб', 'городская клиническая больница']),
      (array['дгкб', 'детская городская клиническая больница']),
      (array['црб', 'центральная районная больница']),
      (array['цгб', 'центральная городская больница']),
      (array['ркб', 'республиканская клиническая больница']),
      (array['окб', 'областная клиническая больница']),
      (array['ккб', 'краевая клиническая больница']),
      (array['гб', 'городская больница']),
      (array['гп', 'городская поликлиника']),
      (array['дгп', 'детская городская поликлиника']),
      (array['сп', 'стоматологическая поликлиника']),
      (array['ржд', 'российские железные дороги']),
      (array['мвд', 'министерство внутренних дел']),
      (array['мчс', 'министерство чрезвычайных ситуаций']),
      (array['мгу', 'московский государственный университет']),
      (array['кчгу', 'карачаево черкесский государственный университет']),
      (array['кбгу', 'кабардино балкарский государственный университет']),
      (array['россия', 'рф', 'российская федерация']),
      (array['москва', 'мск']),
      (array['санкт петербург', 'спб', 'питер', 'петербург']),
      (array['екатеринбург', 'екб']),
      (array['кчр', 'карачаево черкесия', 'карачаево черкесская республика']),
      (array['кбр', 'кабардино балкария', 'кабардино балкарская республика']),
      (array['сша', 'америка']),
      (array['оаэ', 'эмираты', 'объединенные арабские эмираты'])
    ) as d(forms)
    cross join lateral (select array_to_string(d.forms, ' ') as names) v
    where exists (select 1 from unnest(d.forms) f
                  where ' ' || p || ' ' like '% ' || f || ' %')
  ), '');
$expand$;

create table if not exists public.people_search (
  user_id uuid not null references public.users(id) on delete cascade,
  line    smallint not null,           -- 0 — «дом», 1–3 — места работы
  strong  text not null,
  weak    text not null default '',    -- «О себе»: совпадение весит меньше
  primary key (user_id, line)
);
alter table public.people_search enable row level security;
revoke all on public.people_search from public, anon, authenticated;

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

  insert into public.people_search (user_id, line, strong)
  select p_user, w.ord,
    ' ' || public.search_expand(public.search_words(
             concat_ws(' ', who, w.v ->> 'org', w.v ->> 'city')))
    -- Первые буквы: «Московский государственный университет» → «мгу».
    || ' ' || coalesce((
         select string_agg(left(x.word, 1), '' order by x.n)
         from regexp_split_to_table(public.search_words(w.v ->> 'org'), ' ')
              with ordinality x(word, n)
         where x.word !~ '^[0-9]'
           and x.word <> all (array['ооо','зао','ао','пао','гбуз','фгбу','им','имени'])
         having count(*) >= 3), '')
    || ' '
  from jsonb_array_elements(coalesce(u.workplaces, '[]'::jsonb))
       with ordinality as w(v, ord);
end;
$refresh$;
revoke all on function public.people_search_refresh(uuid)
  from public, anon, authenticated;

create or replace function public.users_search_trigger()
returns trigger
language plpgsql
security definer
set search_path = public
as $st$
begin
  perform public.people_search_refresh(new.id);
  return null;
end;
$st$;

drop trigger if exists trg_users_search on public.users;
create trigger trg_users_search
  after insert or update of first_name, last_name, category, profession,
    city, country, bio, workplaces, is_deleted, purged_at
  on public.users
  for each row execute function public.users_search_trigger();

-- Поиск и сам список людей, страницами. Ответ:
--   {"total": сколько всего, "items": [{…анкета…, "match": 1|2}]}
-- Почта и телефон не отдаются. Видят только одобренные участники.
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
           bool_and(score >= 1 or not req) as whole,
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

revoke all on function public.search_people(text, boolean, integer, integer) from public, anon;
grant execute on function public.search_people(text, boolean, integer, integer) to authenticated;

-- Старые анкеты: что на что меняем и у скольких людей.
drop table if exists pg_temp.country_fix;
create temp table country_fix as
select country as was, public.tidy_countries(country) as now_is
from public.users
where country is not null and country <> ''
  and country is distinct from public.tidy_countries(country);

update public.users
set country = public.tidy_countries(country)
where country is not null and country <> ''
  and country is distinct from public.tidy_countries(country);

-- Заполнить поиск по всем нынешним анкетам.
select count(public.people_search_refresh(id)) as "Анкет обработано"
from public.users;

commit;

notify pgrst, 'reload schema';

select was as "Исправлено: было", now_is as "стало", count(*) as "анкет"
from country_fix group by 1, 2 order by 3 desc, 1;

select btrim(c) as "Страна сейчас", count(*) as "анкет"
from public.users, unnest(string_to_array(country, ',')) c
where not coalesce(is_deleted, false) and btrim(c) <> ''
group by 1 order by 2 desc, 1;

select btrim(c) as "Город сейчас", count(*) as "анкет"
from public.users, unnest(string_to_array(city, ',')) c
where not coalesce(is_deleted, false) and btrim(c) <> ''
group by 1 order by 1;

select case when has_column_privilege('authenticated', 'public.users', 'workplaces', 'SELECT')
             and has_column_privilege('authenticated', 'public.users', 'workplaces', 'UPDATE')
             and has_column_privilege('authenticated', 'public.users', 'workplaces', 'INSERT')
             and public.search_words('ГКБ №13') = 'гкб 13'
             and exists (select 1 from public.people_search)
  then 'ГОТОВО: место работы и поиск включены'
  else 'НЕ ГОТОВО: пришлите этот вывод' end as "Веха 85";
