-- 007_spend.sql
-- What the run spends on Claude: one row for each planning step, design step,
-- composition check and build, in dollars. The loop plans and builds nothing
-- more once the total reaches its stop (org/lib/spend.mjs). Append-only, and
-- kept through a reset, since the money was spent. Safe to run more than once.

create schema if not exists loop;

create table if not exists loop.spend (
  id             bigserial primary key,
  sprint_number  integer,
  stage          text not null check (stage in ('before', 'plan', 'design', 'compose', 'build')),
  usd            numeric(10, 4) not null check (usd >= 0),
  note           text,
  created_at     timestamptz not null default now()
);

create or replace trigger loop_spend_append_only
  before update or delete on loop.spend for each row execute function append_only();

-- Sprint 1 and the launch were spent before the ledger: Sprint 1 cost about
-- $0.50, counted here as $1.00.
insert into loop.spend (sprint_number, stage, usd, note)
select 1, 'before', 1.00, 'Sprint 1 and the launch, before the ledger'
 where not exists (select 1 from loop.spend where stage = 'before');

do $$
begin
  grant usage on schema loop to product_loop;
  grant select, insert on loop.spend to product_loop;
  grant usage on sequence loop.spend_id_seq to product_loop;
exception when insufficient_privilege or undefined_object then
  raise notice 'Skipped the loop role''s grants on loop.spend.';
end $$;
