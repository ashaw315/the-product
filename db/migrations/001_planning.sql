-- 001_planning.sql
-- Planning moves into this repository. This migration adds what the planning
-- job reads and writes: the department holding each sprint, the three
-- restatements of the vision, the requirements each department adds to a
-- ticket, the roadmap, the elements on every page and the updates placed on
-- them. Safe to run more than once.

-- Sprints: which department planned it, and when it was built.
alter table sprints add column if not exists department text
  check (department in ('Essence', 'Growth', 'Brand'));
alter table sprints add column if not exists built_at timestamptz;

-- Tickets: what kind of work it is and what it acts on.
alter table tickets add column if not exists kind text
  check (kind in ('feature', 'update'));
alter table tickets add column if not exists department text;
alter table tickets add column if not exists element_id text;
alter table tickets add column if not exists roadmap_id text;

-- Each department restates the vision once per sprint.
create table if not exists restatements (
  sprint_number integer not null references sprints(number),
  department    text not null check (department in ('Essence', 'Growth', 'Brand')),
  statement     text not null,
  word_count    integer not null,
  name          text,      -- Brand: the name it gives the product this sprint
  same_product  boolean,   -- Brand: whether it is still the product of the first day
  created_at    timestamptz not null default now(),
  primary key (sprint_number, department)
);

-- The two reviewing departments each add one requirement to every ticket,
-- on the same element the ticket acts on.
create table if not exists ticket_requirements (
  ticket_id   text not null references tickets(id),
  department  text not null check (department in ('Essence', 'Growth', 'Brand')),
  property    text not null check (property in ('strip', 'space', 'heat', 'size', 'era', 'tilt')),
  note        text not null,
  created_at  timestamptz not null default now(),
  primary key (ticket_id, department)
);

-- The roadmap: every feature ever planned. Items are never edited; what
-- happens to an item is recorded as an event.
create table if not exists roadmap_items (
  id              text primary key,          -- R-0001
  title           text not null,
  description     text not null,
  department      text not null check (department in ('Essence', 'Growth', 'Brand')),
  sprint_planned  integer not null references sprints(number),
  route           text not null,             -- the page it lives on
  builds_on       text not null,             -- a roadmap item id or a route
  created_at      timestamptz not null default now()
);

create table if not exists roadmap_events (
  id             bigserial primary key,
  item_id        text not null references roadmap_items(id),
  sprint_number  integer not null,
  event          text not null check (event in ('planned', 'built', 'shipped', 'carried', 'reversed')),
  note           text,
  created_at     timestamptz not null default now()
);
create index if not exists roadmap_events_item on roadmap_events (item_id, sprint_number);

-- Every element on every page. Elements are registered by the record and
-- never removed. department is null for the foundation laid in Sprint 0.
create table if not exists elements (
  id           text primary key,             -- e.g. 'home.tile-grid'
  route        text not null,
  label        text not null,
  department   text check (department in ('Essence', 'Growth', 'Brand')),
  made_sprint  integer not null default 0,
  first_screen boolean not null default false,
  locked       boolean not null default false, -- never a target (the line)
  roadmap_id   text references roadmap_items(id),
  created_at   timestamptz not null default now()
);

-- The record's reading of each element, once per sprint.
create table if not exists element_readings (
  sprint_number integer not null,
  element_id    text not null references elements(id),
  ink           numeric not null,   -- share of the element's area carrying ink
  reach         numeric not null,   -- share of the first screen it occupies
  era           integer not null,   -- the era of its current skin
  created_at    timestamptz not null default now(),
  primary key (sprint_number, element_id)
);

-- Each sprint, the department holding the pen places one update over an
-- element another department made. The original stays beneath it.
create table if not exists reversals (
  id             bigserial primary key,
  sprint_number  integer not null references sprints(number),
  element_id     text not null references elements(id),
  department     text not null check (department in ('Essence', 'Growth', 'Brand')),
  ticket_id      text not null references tickets(id),
  created_at     timestamptz not null default now(),
  unique (sprint_number)
);
create index if not exists reversals_element on reversals (element_id, sprint_number);

-- These tables are append-only.
create or replace function append_only() returns trigger
language plpgsql as $$
begin
  raise exception '% is append-only', tg_table_name;
end
$$;

create or replace trigger restatements_append_only
  before update or delete on restatements for each row execute function append_only();
create or replace trigger ticket_requirements_append_only
  before update or delete on ticket_requirements for each row execute function append_only();
create or replace trigger roadmap_items_append_only
  before update or delete on roadmap_items for each row execute function append_only();
create or replace trigger roadmap_events_append_only
  before update or delete on roadmap_events for each row execute function append_only();
create or replace trigger elements_append_only
  before update or delete on elements for each row execute function append_only();
create or replace trigger element_readings_append_only
  before update or delete on element_readings for each row execute function append_only();
create or replace trigger reversals_append_only
  before update or delete on reversals for each row execute function append_only();
