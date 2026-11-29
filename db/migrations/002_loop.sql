-- 002_loop.sql
-- The daily loop: when each sprint shipped and through which pull request,
-- and the loop's one-line status for every day it runs. Safe to run more than
-- once.

alter table sprints add column if not exists shipped_at timestamptz;
alter table sprints add column if not exists pr_number integer;

-- One line per run of the loop: what was due, what it did and how it went.
create table if not exists loop_status (
  id             bigserial primary key,
  sprint_number  integer,
  action         text not null,
  outcome        text not null check (outcome in ('success', 'failure', 'skipped', 'cancelled')),
  line           text not null,
  run_url        text,
  created_at     timestamptz not null default now()
);

create or replace trigger loop_status_append_only
  before update or delete on loop_status for each row execute function append_only();
