-- ВЕХА 82 (26.12.2026): ссылки на магазины приложений у ресурса.
-- Google Play, RuStore и App Store — по желанию; основная ссылка url
-- остаётся обязательной (нет сайта — в ней лежит первая из ссылок на
-- магазин, чтобы прежние версии приложения открывали карточку).
-- Правила доступа не меняются. Повторный запуск безопасен.

begin;

alter table public.resources
  add column if not exists url_android text
    check (url_android ~* '^https?://'),
  add column if not exists url_rustore text
    check (url_rustore ~* '^https?://'),
  add column if not exists url_ios text
    check (url_ios ~* '^https?://');

commit;

notify pgrst, 'reload schema';

select case when count(*) = 3
  then 'ГОТОВО: ссылки на магазины добавлены'
  else 'НЕ ГОТОВО' end as "Веха 82"
from information_schema.columns
where table_schema = 'public' and table_name = 'resources'
  and column_name in ('url_android', 'url_rustore', 'url_ios');
