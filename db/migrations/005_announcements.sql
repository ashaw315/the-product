-- 005_announcements.sql
-- The company's press releases. Safe to run more than once.
--
--   announcements  each release as the Brand department wrote it, with the
--                  date it is published on and the lead it quotes. The
--                  product launches with one in Sprint 1, published at /press
--                  and posted to the product's own accounts. Append-only.
--
-- The rows reference their sprint, so a reset to Sprint 0 clears them with
-- the sprints.

create table if not exists announcements (
  id             bigserial primary key,
  sprint_number  integer not null unique references sprints(number),
  department     text not null check (department in ('Essence', 'Growth', 'Brand')),
  published_on   date not null,
  headline       text not null,
  subhead        text not null,
  body           jsonb not null check (jsonb_typeof(body) = 'array'),
  quote          text not null,
  quote_name     text not null,
  quote_title    text not null,
  about          text not null,
  created_at     timestamptz not null default now()
);

create or replace trigger announcements_append_only
  before update or delete on announcements for each row execute function append_only();

do $$
begin
  grant select on announcements to product_site;
  grant select, insert on announcements to product_loop;
  grant usage on sequence announcements_id_seq to product_loop;
exception when insufficient_privilege or undefined_object then
  raise notice 'Skipped the announcement grants.';
end $$;
