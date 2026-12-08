-- close-pilot.sql
-- Closes the pilot: the sprints shipped before the count began again at
-- Sprint 1. org/close-pilot.mjs runs it once, in one transaction with the
-- reset (db/reset-sprint-0.sql and the Sprint 0 seed), with the owner's role,
-- after the pilot's last sprint has shipped and before the next sprint is
-- planned.
--
--   1. The whole record is copied, as it stands, into the pilot schema, one
--      table for each (loop.posts as pilot.loop_posts and so on), for the
--      book. The posting tokens are not copied. The copies are append-only,
--      like the originals. Nothing the loop or the site runs reads them.
--   2. The spend ledger keeps every row, filed under Sprint 0.
--
-- The reset then clears the live tables and seeds Sprint 0 and the foundation
-- again, so Sprint 1 plans from the foundation alone. The pilot's releases
-- move from sprint-NNNN to pilot-NN, and its archive pages from
-- /archive/sprint-NNNN to /archive/pilot-NN; the copies' addresses are
-- rewritten to match.

do $$
declare
  last_sprint integer;
  t record;
  copy_name text;
begin
  select coalesce(max(number), 0) into last_sprint from sprints;
  if last_sprint = 0 then
    raise exception 'There is no pilot to close: no sprint after Sprint 0.';
  end if;
  if to_regnamespace('pilot') is not null then
    raise exception 'The pilot is already closed: the pilot schema exists.';
  end if;
  if exists (select 1 from sprints where number > 0 and shipped_at is null) then
    raise exception 'Sprint % has not shipped. Close the pilot only after its last sprint ships.',
      (select min(number) from sprints where number > 0 and shipped_at is null);
  end if;

  -- 1. The archive.
  create schema pilot;
  for t in
    select table_schema, table_name
      from information_schema.tables
     where table_type = 'BASE TABLE'
       and table_schema in ('public', 'loop', 'store')
       and not (table_schema = 'loop' and table_name = 'tokens')
     order by table_schema, table_name
  loop
    copy_name := case when t.table_schema = 'public' then t.table_name else t.table_schema || '_' || t.table_name end;
    execute format('create table pilot.%I as table %I.%I', copy_name, t.table_schema, t.table_name);
    execute format(
      'create trigger %I before update or delete on pilot.%I for each row execute function append_only()',
      copy_name || '_append_only', copy_name);
  end loop;

  create table pilot.about (
    sprints    integer not null,
    tags       jsonb not null,
    closed_at  timestamptz not null default now()
  );
  insert into pilot.about (sprints, tags)
  select last_sprint, jsonb_agg(jsonb_build_object(
           'sprint', n,
           'was', 'sprint-' || lpad(n::text, 4, '0'),
           'now', 'pilot-' || lpad(n::text, 2, '0')) order by n)
    from generate_series(1, last_sprint) as n;
  create trigger about_append_only before update or delete on pilot.about
    for each row execute function append_only();

  -- 2. The spend ledger keeps every row, since the money was spent, so the
  -- run's total still counts the pilot. Its rows are filed under Sprint 0, so
  -- they are not read as the new count's.
  alter table loop.spend disable trigger user;
  update loop.spend
     set note = concat_ws(': ', 'Pilot, week ' || sprint_number, note),
         sprint_number = 0
   where sprint_number > 0;
  alter table loop.spend enable trigger user;
end $$;
