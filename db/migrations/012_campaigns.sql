-- 012_campaigns.sql
-- The era's campaign, and the partners page.
--
-- campaigns: one row per era. At the first plan of each era, Brand names the
-- product's category (the market the company says the product leads, renamed
-- every era) and writes the era's out-of-home poster: a headline and one line.
-- The site sets the poster in the era's design with the product's address and
-- a QR code that opens url, which carries the campaign's tags. placement is
-- the setting the poster is shown in on the site. The loop buys no media.
-- Campaigns are never replaced: the plans read every one. Safe to run more
-- than once.

create table if not exists campaigns (
  era              integer primary key check (era between 1 and 13),
  sprint_number    integer not null,
  department       text not null default 'Brand' check (department = 'Brand'),
  category         text not null,
  category_reason  text not null,
  headline         text not null,
  line             text not null,
  placement        text not null,
  url              text not null,
  created_at       timestamptz not null default now()
);

create or replace trigger campaigns_append_only
  before update or delete on campaigns for each row execute function append_only();

-- The partners page joins the foundation (see db/seed-foundation.sql), with
-- its first readings, where the foundation is already in place.
do $$
begin
  if exists (select 1 from elements where made_sprint = 0) then
    insert into elements (id, route, label, department, made_sprint, first_screen, locked) values
      ('partners.head', '/partners', 'Partners header', null, 0, true,  false),
      ('partners.list', '/partners', 'Partners',        null, 0, true,  false)
    on conflict (id) do nothing;
    insert into element_readings (sprint_number, element_id, ink, reach, era) values
      (0, 'partners.head', 0.30, 0.20, 1),
      (0, 'partners.list', 0.30, 0.20, 1)
    on conflict do nothing;
  end if;
end $$;

do $$
begin
  grant select on campaigns to product_site;
  grant select, insert on campaigns to product_loop;
exception when insufficient_privilege or undefined_object then
  raise notice 'Skipped the grants on campaigns.';
end $$;
