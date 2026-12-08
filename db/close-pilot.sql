-- close-pilot.sql
-- Closes the pilot: the sprints shipped before the count began again at
-- Sprint 1. org/close-pilot.mjs runs it once, in one transaction, with the
-- owner's role, after the pilot's last sprint has shipped and before the next
-- sprint is planned. Nothing is lost:
--
--   1. The whole record is copied, as it stands, into the pilot schema, one
--      table for each (loop.posts as pilot.loop_posts and so on). The posting
--      tokens are not copied. The copies are append-only, like the originals.
--   2. What the pilot built becomes Sprint 0, the foundation the count starts
--      from: its elements and their last readings, its roadmap and every event
--      on it, its feature store and tests, its last ledger and the last capture
--      of each page, its press release, its role model, its staff and the
--      latest of each intranet document.
--   3. The rest of the pilot's sprints leave the live tables: the sprints
--      themselves, their tickets, requirements, restatements, updates, design
--      moves, composition checks and status lines, and the post log, so the
--      launch post goes out again with the new Sprint 1. They stay in the
--      pilot schema.
--   4. The spend ledger keeps every row, so the run's total still counts the
--      pilot; its rows are filed under Sprint 0.
--
-- The pilot's releases move from sprint-NNNN to pilot-NN, and its archive
-- pages from /archive/sprint-NNNN to /archive/pilot-NN, so every address the
-- carried rows keep is rewritten to match.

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

  -- 2 and 3 change append-only tables, so their triggers are off until the end
  -- of this block, inside the transaction.
  for t in
    select table_schema, table_name
      from information_schema.tables
     where table_type = 'BASE TABLE' and table_schema in ('public', 'loop')
  loop
    execute format('alter table %I.%I disable trigger user', t.table_schema, t.table_name);
  end loop;

  -- The pilot's addresses, rewritten to the archive's.
  create function pg_temp.pilot_address(address text, last_sprint integer) returns text
  language plpgsql immutable as $f$
  declare
    n integer;
  begin
    for n in 1 .. last_sprint loop
      address := replace(address,
        'releases/download/sprint-' || lpad(n::text, 4, '0') || '/',
        'releases/download/pilot-' || lpad(n::text, 2, '0') || '/');
      address := replace(address,
        '/archive/sprint-' || lpad(n::text, 4, '0'),
        '/archive/pilot-' || lpad(n::text, 2, '0'));
    end loop;
    return address;
  end
  $f$;

  update pilot.captures set image_url = pg_temp.pilot_address(image_url, last_sprint);
  update pilot.ledger set data = pg_temp.pilot_address(data::text, last_sprint)::jsonb;

  -- 3. What leaves the live tables. Children before parents.
  delete from reversals where sprint_number > 0;
  delete from ticket_requirements where ticket_id in (select id from tickets where sprint_number > 0);
  delete from tickets where sprint_number > 0;
  delete from restatements where sprint_number > 0;
  delete from compositions where sprint_number > 0;
  delete from design_moves where sprint_number > 0;
  delete from loop_status;
  delete from loop.posts;

  -- 2. What the pilot built becomes Sprint 0.
  update design_eras set sprint_number = 0 where sprint_number > 0;
  update features set sprint_number = 0 where sprint_number > 0;
  update elements set made_sprint = 0 where made_sprint > 0;
  update roadmap_items set sprint_planned = 0 where sprint_planned > 0;
  update roadmap_events set sprint_number = 0 where sprint_number > 0;
  update role_models set sprint_number = 0 where sprint_number > 0;
  update staff set joined_sprint = 0 where joined_sprint > 0;
  update loop.spend set sprint_number = 0 where sprint_number > 0;

  -- The press release that opened the pilot stays on the press page.
  delete from announcements
   where sprint_number > (select min(sprint_number) from announcements where sprint_number > 0);
  update announcements set sprint_number = 0 where sprint_number > 0;

  -- Each element's last reading.
  delete from element_readings r
   where exists (select 1 from element_readings s where s.element_id = r.element_id and s.sprint_number > r.sprint_number);
  update element_readings set sprint_number = 0 where sprint_number > 0;

  -- The tests as the pilot left them.
  delete from tests where sprint_number <> (select max(sprint_number) from tests);
  update tests set sprint_number = 0 where sprint_number > 0;

  -- Each page's last capture of each kind.
  delete from captures c
   where exists (
     select 1 from captures d
      where d.page = c.page and d.kind = c.kind
        and (d.sprint_number > c.sprint_number or (d.sprint_number = c.sprint_number and d.id > c.id)));
  update captures set sprint_number = 0, image_url = pg_temp.pilot_address(image_url, last_sprint)
   where sprint_number > 0;

  -- The last ledger.
  delete from ledger where sprint_number <> (select max(sprint_number) from ledger);
  update ledger set sprint_number = 0, data = jsonb_set(pg_temp.pilot_address(data::text, last_sprint)::jsonb, '{sprint}', '0')
   where sprint_number > 0;

  -- The latest of each intranet document.
  delete from intranet_docs d
   where exists (
     select 1 from intranet_docs e
      where e.kind = d.kind and e.author = d.author
        and (e.sprint_number > d.sprint_number or (e.sprint_number = d.sprint_number and e.id > d.id)));
  update intranet_docs set sprint_number = 0 where sprint_number > 0;

  delete from sprints where number > 0;

  for t in
    select table_schema, table_name
      from information_schema.tables
     where table_type = 'BASE TABLE' and table_schema in ('public', 'loop')
  loop
    execute format('alter table %I.%I enable trigger user', t.table_schema, t.table_name);
  end loop;
end $$;
