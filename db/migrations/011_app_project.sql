-- 011: the app opens on its project. The project header on /app (what the
-- project is, who it is built for this era and where its work stands) joins
-- the foundation (see db/seed-foundation.sql), with its first reading, where
-- the foundation is already in place.
do $$
begin
  if exists (select 1 from elements where made_sprint = 0) then
    insert into elements (id, route, label, department, made_sprint, first_screen, locked)
    values ('app.project', '/app', 'Project', null, 0, true, false)
    on conflict (id) do nothing;
    insert into element_readings (sprint_number, element_id, ink, reach, era)
    values (0, 'app.project', 0.30, 0.20, 1)
    on conflict do nothing;
  end if;
end $$;
