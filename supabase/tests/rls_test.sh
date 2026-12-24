#!/usr/bin/env bash
# Applies the schema and RLS migration to a throwaway Postgres database that
# mimics Supabase's anon role, then checks what anon can and cannot do.
# Usage: PGHOST=... PGUSER=... supabase/tests/rls_test.sh   (never point at a live project)
set -euo pipefail
cd "$(dirname "$0")/.."
db=rls_test
dropdb --if-exists $db; createdb $db
q() { psql -X -q -v ON_ERROR_STOP=1 -d $db "$@"; }

q <<'SQL'
do $$ begin
  create role anon nologin; exception when duplicate_object then null; end $$;
do $$ begin
  create role authenticated nologin; exception when duplicate_object then null; end $$;
grant usage on schema public to anon, authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated;
SQL
# The schema as it stood before this change, then the migration on top.
q <<'SQL'
create table cards (id uuid default gen_random_uuid() primary key, name text not null, current_value decimal(10,2) default 0);
create table price_snapshots (id uuid default gen_random_uuid() primary key, card_id uuid references cards(id) on delete cascade not null, estimated_value decimal(10,2) not null);
create table portfolio_snapshots (id uuid default gen_random_uuid() primary key, total_value decimal(10,2) not null, card_count integer not null);
SQL
q -f migrations/20261224000000_enable_rls.sql

fail=0
run() { q -c "set role anon" -c "$1" >/dev/null 2>&1; }
ok()     { if run "$2"; then echo "PASS  $1"; else echo "FAIL  $1"; fail=1; fi; }
denied() { if run "$2"; then echo "FAIL  $1"; fail=1; else echo "PASS  $1"; fi; }
count()  { q -tA -c "$1"; }
is()     { if [ "$(count "$2")" = "$3" ]; then echo "PASS  $1"; else echo "FAIL  $1"; fail=1; fi; }

id=11111111-1111-1111-1111-111111111111
ok     "add card and read it back"   "insert into cards(id,name,current_value) values('$id','Pikachu',3) returning *"
ok     "edit card"                   "update cards set current_value=4 where id='$id'"
is     "edit took effect"            "select current_value from cards" 4.00
ok     "add price snapshot"          "insert into price_snapshots(card_id,estimated_value) values('$id',4)"
ok     "add portfolio snapshot"      "insert into portfolio_snapshots(total_value,card_count) values(4,1)"
ok     "read history"                "select * from price_snapshots, portfolio_snapshots"
denied "negative card value"         "insert into cards(name,current_value) values('x',-1)"
denied "blank card name"             "update cards set name='' where id='$id'"
denied "rewrite price history"       "update price_snapshots set estimated_value=999"
denied "delete portfolio history"    "delete from portfolio_snapshots"
denied "truncate cards"              "truncate cards cascade"
ok     "remove card"                 "delete from cards where id='$id'"
is     "card history cascaded"       "select count(*) from price_snapshots" 0
is     "RLS on all three tables"     "select count(*) from pg_class where relrowsecurity and relname in ('cards','price_snapshots','portfolio_snapshots')" 3

dropdb $db
exit $fail
