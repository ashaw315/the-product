-- 004_design.sql
-- The design agent's record. Safe to run more than once.
--
--   design_eras    each era from 2 to 13 as designed when it arrived, or the
--                  note that its draft was used. The loop writes these to
--                  design/eras-designed.json on the era's first sprint.
--   design_moves   the visual moves the design agent picks for a sprint's
--                  tickets before the build
--   compositions   the design agent's judgment of each sprint's render before
--                  it merges: balanced or not, its notes, and whether the
--                  sprint merged on the fallback
--   captures       gain the "view" kind: a first-screen picture of a page

create table if not exists design_eras (
  n              integer primary key check (n between 2 and 13),
  sprint_number  integer not null references sprints(number),
  source         text not null check (source in ('designed', 'draft')),
  era            jsonb,
  tries          integer not null,
  problems       jsonb not null default '[]',
  created_at     timestamptz not null default now(),
  check (source <> 'designed' or era is not null)
);

create table if not exists design_moves (
  sprint_number  integer primary key references sprints(number),
  moves          jsonb not null,
  created_at     timestamptz not null default now()
);

create table if not exists compositions (
  id             bigserial primary key,
  sprint_number  integer not null references sprints(number),
  attempt        integer not null check (attempt between 1 and 4),
  balanced       boolean not null,
  fallback       boolean not null default false,
  routes         text[] not null,
  notes          jsonb not null,
  created_at     timestamptz not null default now(),
  unique (sprint_number, attempt)
);

create or replace trigger design_eras_append_only
  before update or delete on design_eras for each row execute function append_only();
create or replace trigger design_moves_append_only
  before update or delete on design_moves for each row execute function append_only();
create or replace trigger compositions_append_only
  before update or delete on compositions for each row execute function append_only();

alter table captures drop constraint if exists captures_kind_check;
alter table captures add constraint captures_kind_check check (kind in ('png', 'pdf', 'line', 'html', 'view'));

do $$
begin
  grant select on design_eras, design_moves, compositions to product_site;
  grant select, insert on design_eras, design_moves, compositions to product_loop;
  grant usage on sequence compositions_id_seq to product_loop;
exception when insufficient_privilege or undefined_object then
  raise notice 'Skipped the design grants.';
end $$;
