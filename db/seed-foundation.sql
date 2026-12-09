-- The foundation: every element on the site as it stands at Sprint 0, with a
-- first reading each, so Sprint 1 plans from the whole site. The record takes
-- its own readings from the first sprint it ships. Apply after the
-- migrations. Safe to run more than once.
--
-- home.line is the line. It is locked: never a target, never changed.

insert into elements (id, route, label, department, made_sprint, first_screen, locked) values
  ('home.line',            '/',          'The line',                 null, 0, true,  true),
  ('home.eyebrow',         '/',          'Eyebrow',                  null, 0, true,  false),
  ('home.headline',        '/',          'Headline',                 null, 0, true,  false),
  ('home.lede',            '/',          'Opening paragraph',        null, 0, true,  false),
  ('home.actions',         '/',          'Calls to action',          null, 0, true,  false),
  ('home.preview',         '/',          'Product preview',          null, 0, false, false),
  ('home.customer',        '/',          'Who it is for',            null, 0, false, false),
  ('home.pillars',         '/',          'Pillars',                  null, 0, false, false),
  ('home.pillar.plan',     '/',          'Pillar: plan',             null, 0, false, false),
  ('home.pillar.research', '/',          'Pillar: research',         null, 0, false, false),
  ('home.pillar.ship',     '/',          'Pillar: ship',             null, 0, false, false),
  ('home.feature.sprints', '/',          'Feature: sprints',         null, 0, false, false),
  ('home.feature.tasks',   '/',          'Feature: tasks',           null, 0, false, false),
  ('home.releases',        '/',          'Latest releases',          null, 0, false, false),
  ('home.note',            '/',          'Closing note',             null, 0, false, false),
  ('home.cta',             '/',          'Closing call to action',   null, 0, false, false),
  ('app.head',             '/app',       'App header',               null, 0, true,  false),
  ('app.project',          '/app',       'Project',                  null, 0, true,  false),
  ('app.workspace',        '/app',       'Workspace',                null, 0, true,  false),
  ('app.side',             '/app',       'Workspace sidebar',        null, 0, true,  false),
  ('app.week',             '/app',       'This week',                null, 0, false, false),
  ('app.tasks',            '/app',       'Tasks',                    null, 0, false, false),
  ('app.sprints',          '/app',       'Sprints',                  null, 0, false, false),
  ('app.releases',         '/app',       'Releases',                 null, 0, false, false),
  ('changelog.updates',    '/changelog', 'Updates',                  null, 0, true,  false),
  ('pricing.head',         '/pricing',   'Pricing header',           null, 0, true,  false),
  ('pricing.plans',        '/pricing',   'Plans',                    null, 0, true,  false),
  ('pricing.plan.beta',    '/pricing',   'Plan: beta',               null, 0, true,  false),
  ('pricing.questions',    '/pricing',   'Questions',                null, 0, false, false),
  ('partners.head',        '/partners',  'Partners header',          null, 0, true,  false),
  ('partners.list',        '/partners',  'Partners',                 null, 0, true,  false),
  ('privacy.head',         '/privacy',   'Privacy header',           null, 0, true,  false),
  ('privacy.terms',        '/privacy',   'Privacy policy',           null, 0, true,  false),
  ('terms.head',           '/terms',     'Terms header',             null, 0, true,  false),
  ('terms.list',           '/terms',     'Terms',                    null, 0, true,  false)
on conflict (id) do nothing;

insert into element_readings (sprint_number, element_id, ink, reach, era)
select 0, id,
       case when id = 'home.line' then 0.18 when first_screen then 0.30 else 0.22 end,
       case when id = 'home.line' then 0.42 when first_screen then 0.20 else 0.06 end,
       1
  from elements
 where made_sprint = 0
on conflict do nothing;
