-- The foundation: the homepage's elements as they stand at Sprint 0, with a
-- first reading each. Apply after the migrations. Safe to run more than once.
--
-- home.line is the line. It is locked: never a target, never changed.
-- home.scaffold is the stamp that marks the product as still being built.

insert into elements (id, route, label, department, made_sprint, first_screen, locked) values
  ('home.line',     '/', 'The line',       null, 0, true, true),
  ('home.scaffold', '/', 'Building stamp', null, 0, true, false)
on conflict (id) do nothing;

insert into element_readings (sprint_number, element_id, ink, reach, era) values
  (0, 'home.line',     0.18, 0.42, 1),
  (0, 'home.scaffold', 0.30, 0.02, 1)
on conflict do nothing;
