-- 008_identity.sql
-- Who the company wants to be, and who works there.
--
-- role_models: at the first plan of each era, each department researches and
-- nominates a real product, company or institution to learn from, and the
-- three choose one together. The pick, the era's mission and the practices it
-- borrows are read by every plan, review and era design that follows.
--
-- staff: the people the departments hire when they choose a role model. The
-- leads of record stay in sprints; together they are the org. Nobody leaves:
-- both tables only grow. Safe to run more than once.

create table if not exists role_models (
  era            integer primary key check (era between 1 and 13),
  sprint_number  integer not null,
  name           text not null,
  nominated_by   text not null check (nominated_by in ('Essence', 'Growth', 'Brand')),
  reason         text not null,
  mission        text not null,
  practices      jsonb not null,
  places         jsonb not null,
  nominations    jsonb not null,
  created_at     timestamptz not null default now()
);

create table if not exists staff (
  name           text primary key,
  department     text not null check (department in ('Essence', 'Growth', 'Brand')),
  title          text not null,
  bio            text not null,
  joined_sprint  integer not null,
  era            integer not null,
  created_at     timestamptz not null default now()
);

create or replace trigger role_models_append_only
  before update or delete on role_models for each row execute function append_only();
create or replace trigger staff_append_only
  before update or delete on staff for each row execute function append_only();

do $$
begin
  grant select on role_models, staff to product_site;
  grant select, insert on role_models, staff to product_loop;
exception when insufficient_privilege or undefined_object then
  raise notice 'Skipped the grants on role_models and staff.';
end $$;
