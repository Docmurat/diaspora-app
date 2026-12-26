#!/bin/bash
# НОЧНОЙ УБОРЩИК ФАЙЛОВ: Стена, обращения, файлы вычищенных анкет
# (Веха 84, 26.12.2026). Лежит на ВМ: ~/purge-help-attachments.sh, зовёт
# его cron в 03:30. Правила — в базе (veha84-file-retention.sql).
#   bash ~/purge-help-attachments.sh --check   только показать
#   bash ~/purge-help-attachments.sh           стереть
# Ключей здесь НЕТ: служебный ключ берётся из ~/supabase/.env на ВМ.
set -euo pipefail

ENV_FILE="$HOME/supabase/.env"
LOG="$HOME/purge-attachments.log"
API="http://localhost:8000/storage/v1/object"

sql() {
  docker exec -i supabase-db psql -v ON_ERROR_STOP=1 -qAtX \
    -U supabase_admin -d postgres -c "$1"
}
say() { echo "$(date '+%F %T') $*" | tee -a "$LOG"; }
trap 'say "ОШИБКА уборщика файлов (строка $LINENO)"' ERR

sql "select public.file_purge_collect();" > /dev/null

if [ "${1:-}" = "--check" ]; then
  echo "К удалению (ничего не стёрто):"
  sql "select reason || ' — ' || count(*) from public.file_purge_queue group by reason order by reason;"
  echo "ВСЕГО: $(sql 'select count(*) from public.file_purge_queue;')"
  exit 0
fi

KEY=$(grep -E '^SERVICE_ROLE_KEY=' "$ENV_FILE" | head -1 | cut -d= -f2- | tr -d "\"'\r")
if [ -z "$KEY" ]; then
  say "ОШИБКА: в .env нет SERVICE_ROLE_KEY"
  exit 1
fi

total=0
for bucket in help-attachments moderation-files chat-attachments; do
  while true; do
    body=$(sql "select public.file_purge_batch('$bucket');")
    [ -n "$body" ] || break
    # Ключ — через временный поток, а не в строке команды.
    printf '%s' "$body" | curl -sS --fail -o /dev/null -X DELETE \
      -H @<(printf 'Authorization: Bearer %s\napikey: %s\n' "$KEY" "$KEY") \
      -H 'Content-Type: application/json' --data-binary @- "$API/$bucket"
    n=$(sql "select public.file_purge_done();")
    # Полка ничего не отдала — выходим, иначе крутились бы вечно.
    if [ "$n" -eq 0 ]; then
      say "ОШИБКА: полка $bucket не удалила файлы"
      exit 1
    fi
    total=$((total + n))
  done
done

say "стёрто файлов (Стена, обращения, удалённые анкеты): $total"
