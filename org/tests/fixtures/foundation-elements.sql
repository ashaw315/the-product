-- Test fixture: the homepage's elements as the record would register them
-- at Sprint 0, with one reading each. Used only for rehearsal runs.
insert into elements (id, route, label, department, made_sprint, first_screen, locked) values
  ('home.line',     '/', 'The line',          null, 0, true,  true),
  ('home.welcome',  '/', 'Welcome label',     null, 0, true,  false),
  ('home.hero',     '/', 'Dashboard hero',    null, 0, true,  false),
  ('home.tiles',    '/', 'Metric tiles',      null, 0, false, false),
  ('home.velocity', '/', 'Velocity panel',    null, 0, false, false)
on conflict (id) do nothing;

insert into element_readings (sprint_number, element_id, ink, reach, era) values
  (0, 'home.line',     0.12, 0.30, 1),
  (0, 'home.welcome',  0.04, 0.05, 1),
  (0, 'home.hero',     0.38, 0.55, 1),
  (0, 'home.tiles',    0.46, 0.10, 1),
  (0, 'home.velocity', 0.22, 0.00, 1)
on conflict do nothing;
