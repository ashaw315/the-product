-- 009_intranet.sql
-- The company's intranet: the documents its people write each sprint.
--
-- intranet_docs: one row per document. Each sprint the departments write a
-- sprint memo, a research note on what the user panel said, and a study of how
-- a real organization handles the work at hand; at an era's first sprint the
-- pen writes the era's goals, and at its last the retrospective. The panel's
-- own words are kept here too, one row per panelist. After the documents are
-- written, a review reads them against the record: a document that disagrees
-- with the record is kept, marked flagged, and left out of what the planners
-- read. The founding set itself lives in org/company/, not here.
--
-- Append-only: a document is never rewritten. A sprint run twice keeps its
-- first documents (unique per sprint, kind and author). Safe to run more than
-- once.

create table if not exists intranet_docs (
  id             bigserial primary key,
  sprint_number  integer not null,
  kind           text not null check (kind in ('panel', 'research', 'study', 'memo', 'goals', 'retro')),
  department     text check (department is null or department in ('Essence', 'Growth', 'Brand')),
  author         text not null,
  title          text not null,
  body           text not null,
  sources        jsonb not null default '[]'::jsonb,
  status         text not null check (status in ('checked', 'flagged', 'unchecked')),
  flags          jsonb not null default '[]'::jsonb,
  created_at     timestamptz not null default now(),
  unique (sprint_number, kind, author)
);

create index if not exists intranet_docs_sprint on intranet_docs (sprint_number, kind);

create or replace trigger intranet_docs_append_only
  before update or delete on intranet_docs for each row execute function append_only();

do $$
begin
  grant select, insert on intranet_docs to product_loop;
  grant usage on sequence intranet_docs_id_seq to product_loop;
exception when insufficient_privilege or undefined_object then
  raise notice 'Skipped the grants on intranet_docs.';
end $$;
