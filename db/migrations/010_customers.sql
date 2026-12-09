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

do $$
begin
  grant select on customers to product_site;
  grant select, insert on customers to product_loop;
exception when insufficient_privilege or undefined_object then
  raise notice 'Skipped the grants on customers.';
end $$;
