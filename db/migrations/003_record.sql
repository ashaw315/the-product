-- 003_record.sql
-- The whole-site record and the feature store. Safe to run more than once.
--
--   ledger            one row per sprint: the numbers of every route, written by
--                     code at each merge and committed as ledger/sprint-NNNN.json
--   captures          gains the file kind, its SHA-256 and whether the page
--                     changed, so unchanged pages are confirmed by checksum
--   store.*           the feature store: named collections of structured values
--                     (counts, choices, numbers; never free text), append-only,
--                     with a row cap per collection and a rate limit per visitor
--   product_site,     append-only roles: the site reads the record and adds to
--   product_loop      the store; the loop adds rows and sets the three sprint
--                     dates. Neither can update or delete a record row.

-- The ledger -----------------------------------------------------------------

create table if not exists ledger (
  sprint_number integer primary key references sprints(number),
  routes        integer not null,   -- pages on the site
  depth         integer not null,   -- how deep the site map goes
  features      integer not null,   -- collections in the feature store
  flows         integer not null,   -- pages reached only through another page
  elements      integer not null,   -- data-element ids on every page
  ink           numeric not null,   -- the site's average ink, 0 to 1
  data          jsonb not null,     -- the whole ledger, as committed
  created_at    timestamptz not null default now()
);

create or replace trigger ledger_append_only
  before update or delete on ledger for each row execute function append_only();

-- Captures -------------------------------------------------------------------

alter table captures add column if not exists kind text not null default 'png'
  check (kind in ('png', 'pdf', 'line', 'html'));
alter table captures add column if not exists sha256 text;
alter table captures add column if not exists bytes integer;
alter table captures add column if not exists changed boolean not null default true;

create index if not exists captures_page on captures (page, sprint_number);

-- The feature store ------------------------------------------------------------

create schema if not exists store;

-- A collection is declared in app/collections.json and registered on first
-- use. Its kind fixes what an entry may hold:
--   count   nothing but the fact of the entry (a press, a vote, a visit)
--   choice  one of the collection's listed choices
--   number  a number between the collection's min and max
create table if not exists store.collections (
  name          text primary key check (name ~ '^[a-z][a-z0-9-]{1,47}$'),
  kind          text not null check (kind in ('count', 'choice', 'number')),
  choices       text[] check (choices is null or cardinality(choices) between 1 and 24),
  min_value     numeric,
  max_value     numeric,
  cap           integer not null default 5000 check (cap between 1 and 20000),
  created_at    timestamptz not null default now(),
  check (kind <> 'choice' or choices is not null),
  check (kind <> 'number' or (min_value is not null and max_value is not null and min_value < max_value))
);

create table if not exists store.entries (
  id            bigserial primary key,
  collection    text not null references store.collections(name),
  choice        text,
  value         numeric,
  source        text not null default 'visitor' check (source in ('visitor', 'record', 'test')),
  visitor       text check (visitor is null or visitor ~ '^[0-9a-f]{16}$'),  -- a salted hash, never an address
  created_at    timestamptz not null default now()
);

create index if not exists store_entries_collection on store.entries (collection, created_at);
create index if not exists store_entries_visitor on store.entries (visitor, created_at) where visitor is not null;

-- Each entry must fit its collection, stay under the collection's cap and keep
-- a visitor to 30 entries in ten minutes across the store.
create or replace function store.check_entry() returns trigger
language plpgsql as $$
declare
  c store.collections%rowtype;
  n integer;
begin
  select * into c from store.collections where name = new.collection;
  if c.kind = 'count' and (new.choice is not null or new.value is not null) then
    raise exception 'a count holds no value';
  elsif c.kind = 'choice' and (new.value is not null or new.choice is null or not new.choice = any (c.choices)) then
    raise exception 'not one of the collection''s choices';
  elsif c.kind = 'number' and (new.choice is not null or new.value is null or new.value < c.min_value or new.value > c.max_value) then
    raise exception 'a number outside the collection''s range';
  end if;

  select count(*) into n from store.entries where collection = new.collection;
  if n >= c.cap then
    raise exception 'collection % is full', new.collection using errcode = 'P0001', hint = 'full';
  end if;

  if new.visitor is not null then
    select count(*) into n from store.entries
     where visitor = new.visitor and created_at > now() - interval '10 minutes';
    if n >= 30 then
      raise exception 'too many entries' using errcode = 'P0001', hint = 'rate';
    end if;
  end if;
  return new;
end
$$;

create or replace trigger store_entries_check
  before insert on store.entries for each row execute function store.check_entry();

create or replace trigger store_entries_append_only
  before update or delete on store.entries for each row execute function append_only();

create or replace trigger store_collections_append_only
  before update or delete on store.collections for each row execute function append_only();

-- Append-only roles ------------------------------------------------------------

-- The roles carry no login. To use them, make a login role that is a member of
-- one (in Neon's console) and point the site's or the loop's DATABASE_URL at
-- it. Where the connecting role may not create roles, this step is skipped.
do $$
begin
  if not exists (select from pg_roles where rolname = 'product_site') then
    create role product_site nologin;
  end if;
  if not exists (select from pg_roles where rolname = 'product_loop') then
    create role product_loop nologin;
  end if;

  grant usage on schema public, store to product_site, product_loop;

  grant select on all tables in schema public to product_site;
  grant select, insert on store.collections, store.entries to product_site;
  grant usage on sequence store.entries_id_seq to product_site;

  grant select, insert on all tables in schema public, store to product_loop;
  grant usage on all sequences in schema public, store to product_loop;
  grant update (built_at, shipped_at, pr_number) on sprints to product_loop;
exception when insufficient_privilege then
  raise notice 'Skipped the append-only roles: this role cannot create or grant roles.';
end $$;

-- Release notes posted to the product's own accounts ---------------------------

-- One row per post tried, and the posting tokens as each is renewed (the
-- latest row per network is the one in use). The site's role can read
-- neither: they live in their own schema.
create schema if not exists loop;

create table if not exists loop.posts (
  id             bigserial primary key,
  sprint_number  integer not null,
  network        text not null check (network in ('instagram', 'threads')),
  ok             boolean not null,
  post_id        text,
  error          text,
  created_at     timestamptz not null default now()
);

create table if not exists loop.tokens (
  id             bigserial primary key,
  network        text not null check (network in ('instagram', 'threads')),
  token          text not null,
  expires_at     timestamptz,
  created_at     timestamptz not null default now()
);

create or replace trigger loop_posts_append_only
  before update or delete on loop.posts for each row execute function append_only();
create or replace trigger loop_tokens_append_only
  before update or delete on loop.tokens for each row execute function append_only();

do $$
begin
  grant usage on schema loop to product_loop;
  grant select, insert on all tables in schema loop to product_loop;
  grant usage on all sequences in schema loop to product_loop;
exception when insufficient_privilege or undefined_object then
  raise notice 'Skipped the loop schema grants.';
end $$;
