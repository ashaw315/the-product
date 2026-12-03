-- 006_align.sql
-- Brand's second property is align: one more step onto the era's grid.
-- tilt stays allowed so rows written before this keep their meaning.
-- Safe to run more than once.

alter table ticket_requirements drop constraint if exists ticket_requirements_property_check;
alter table ticket_requirements add constraint ticket_requirements_property_check
  check (property in ('strip', 'space', 'heat', 'size', 'era', 'tilt', 'align'));
