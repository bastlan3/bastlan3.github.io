#!/usr/bin/env bash
# Tests the migration on a throwaway local Postgres. Never touches Supabase.
set -euo pipefail
here="$(cd "$(dirname "$0")/.." && pwd)"
bin="$(ls -d /usr/lib/postgresql/*/bin | tail -1)"
tmp="$(mktemp -d)"
run() { if [ "$(id -u)" = 0 ]; then runuser -u postgres -- "$@"; else "$@"; fi; }
[ "$(id -u)" = 0 ] && chown postgres "$tmp"
trap 'run "$bin/pg_ctl" -D "$tmp/db" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$tmp"' EXIT
cd "$tmp"
run "$bin/initdb" -D "$tmp/db" -U postgres -A trust --locale=C.UTF-8 -E UTF8 >/dev/null
run "$bin/pg_ctl" -D "$tmp/db" -o "-k $tmp -c listen_addresses=''" -l "$tmp/log" -w start >/dev/null
sql() { psql -h "$tmp" -U postgres -v ON_ERROR_STOP=1 -q "$@"; }
# The roles and default grants a Supabase project starts with.
sql -c "create role anon; create role authenticated; grant usage on schema public to anon, authenticated;
        alter default privileges in schema public grant execute on functions to anon, authenticated;"
for f in "$here"/supabase/migrations/*.sql; do sql -f - < "$f"; done
sql -At -f - < "$here/tests/seal_log_test.sql" 2>&1 | sed '/^$/d'
echo "SQL tests passed"
