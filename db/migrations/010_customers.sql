-- 010_customers.sql
-- Who the company builds for.
--
-- customers: one profile per era. The founding customer is solo founders
-- (org/company/customer.md). At the first plan of each later era, the
-- department holding the pen sets the era's customer by its mandate: Growth
-- widens it to a segment not served before, Brand describes the same people
-- anew, Essence returns it to solo founders. Each profile names one person who
-- stands for the segment, their work and the problem the product solves for
-- them. Profiles are never retired: the plans read every one. Safe to run more
-- than once.

create table if not exists customers (
  era            integer primary key check (era between 1 and 13),
  sprint_number  integer not null,
  set_by         text not null check (set_by in ('Essence', 'Growth', 'Brand')),
  direction      text not null check (direction in ('founding', 'widen', 'reframe', 'return')),
  segment        text not null,
  name           text not null,
  role           text not null,
  problem        text not null,
  reason         text not null,
  created_at     timestamptz not null default now()
);

create or replace trigger customers_append_only
  before update or delete on customers for each row execute function append_only();

-- The homepage's "Who it's for" section joins the foundation (see
-- db/seed-foundation.sql), with its first reading, where the foundation is
-- already in place.
do $$
begin
  if exists (select 1 from elements where made_sprint = 0) then
    insert into elements (id, route, label, department, made_sprint, first_screen, locked)
    values ('home.customer', '/', 'Who it is for', null, 0, false, false)
    on conflict (id) do nothing;
    insert into element_readings (sprint_number, element_id, ink, reach, era)
    values (0, 'home.customer', 0.22, 0.06, 1)
    on conflict do nothing;
  end if;
end $$;

do $$
begin
  grant select on customers to product_site;
  grant select, insert on customers to product_loop;
exception when insufficient_privilege or undefined_object then
  raise notice 'Skipped the grants on customers.';
end $$;
