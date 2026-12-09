-- reset-sprint-0.sql
-- Clears every sprint, ticket and record row, so the product starts again at
-- Sprint 0. Run it once, only after the database's earlier data has been
-- saved. org/reset.mjs runs it, then re-seeds Sprint 0 and the foundation, in
-- one transaction.
--
-- The append-only triggers guard rows against update and delete; truncate is
-- the one way to clear them, and only the owner's role can run it.

truncate table sprints, tickets, features, hits, tests, captures restart identity cascade;

-- The loop's status lines, its posts, the design director's eras, moves and
-- composition checks, the role models, the staff, the customers, the campaigns, the intranet's documents and the feature store, where
-- they exist,
-- start again too; the posting tokens are kept. (The ledger and the press releases go
-- with the sprints they reference.)
do $$
begin
  if to_regclass('public.loop_status') is not null then
    truncate table loop_status restart identity;
  end if;
  if to_regclass('loop.posts') is not null then
    truncate table loop.posts restart identity;
  end if;
  if to_regclass('public.compositions') is not null then
    truncate table compositions, design_moves, design_eras restart identity;
  end if;
  if to_regclass('public.role_models') is not null then
    truncate table role_models, staff;
  end if;
  if to_regclass('public.customers') is not null then
    truncate table customers;
  end if;
  if to_regclass('public.campaigns') is not null then
    truncate table campaigns;
  end if;
  if to_regclass('public.intranet_docs') is not null then
    truncate table intranet_docs restart identity;
  end if;
  if to_regclass('store.entries') is not null then
    truncate table store.entries, store.collections restart identity;
  end if;
end $$;
