-- ВЕХА 86 (26.12.2026): поиск считает «къ» и «к», «гъ» и «г» одной
-- буквой («Кашхатау» находит «Къашхатау»), в анкетах при этом остаётся
-- родное написание. Плюс одна анкета: «аул. Кызыл-Октябрь» →
-- «Кызыл-Октябрь». Нужна Веха 85. Повторный запуск безопасен.

begin;

create or replace function public.search_words(p text)
returns text
language sql
immutable
set search_path = public
as $words$
  select btrim(regexp_replace(
    regexp_replace(
      regexp_replace(
        replace(replace(replace(lower(coalesce(p, '')),
          'ё', 'е'), 'къ', 'к'), 'гъ', 'г'),
        '([0-9])([^0-9[:space:]])', '\1 \2', 'g'),
      '([^0-9[:space:]])([0-9])', '\1 \2', 'g'),
    '[^[:alnum:]]+', ' ', 'g'));
$words$;

update public.users
set city = replace(city, 'аул. Кызыл-Октябрь', 'Кызыл-Октябрь')
where city like '%аул. Кызыл-Октябрь%';

-- Пересчитать поиск по всем анкетам.
select count(public.people_search_refresh(id)) as "Анкет обработано"
from public.users;

commit;

select case when public.search_words('Къашхатау Гъ') = 'кашхатау г'
             and not exists (select 1 from public.users
                             where city like '%аул. Кызыл%')
  then 'ГОТОВО: поиск понимает «къ» и «гъ»'
  else 'НЕ ГОТОВО: пришлите этот вывод' end as "Веха 86";
