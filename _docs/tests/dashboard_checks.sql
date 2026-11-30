-- ==============================================================================
-- Panom aktif sprint kontrolleri — supabase_dashboard.sql çalıştıktan SONRA.
-- Her blok BEGIN … ROLLBACK: hiçbir şey kalıcı değişmez.
-- <A> = gerçek bir kullanıcı id'si:  SELECT id, username FROM public.profiles LIMIT 1;
-- ==============================================================================

-- T1. Bugünü kapsayan sprint sayılarıyla gelir; biten ve 3 günden uzak olan gelmez
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"<A>","role":"authenticated"}', true);
INSERT INTO public.projects (user_id, title, is_private) VALUES ('<A>', 'Panom Test', true);
INSERT INTO public.project_sprints (project_id, name, start_date, end_date)
SELECT id, n, s, e FROM public.projects, (VALUES
  ('Aktif',  DATE '2026-12-01', DATE '2026-12-10'),
  ('Biten',  DATE '2026-11-01', DATE '2026-11-10'),
  ('Uzak',   DATE '2026-12-20', DATE '2026-12-30')) v(n, s, e)
 WHERE title = 'Panom Test';
INSERT INTO public.project_tasks (project_id, sprint_id, title, status, assignee_id)
SELECT p.id, s.id, x.t, x.st, CASE WHEN x.mine THEN '<A>'::uuid END
  FROM public.projects p JOIN public.project_sprints s ON s.project_id = p.id AND s.name = 'Aktif',
       (VALUES ('Bir', 'Tamamlandı', true), ('İki', 'Yapılacak', true), ('Üç', 'Yapılacak', false)) x(t, st, mine)
 WHERE p.title = 'Panom Test';
SELECT name, task_total, task_done, my_open
  FROM public.get_my_active_sprints(DATE '2026-12-05') WHERE project_title = 'Panom Test';  -- Aktif 3 1 1
ROLLBACK;

-- T2. Giriş yapmamış kullanıcı çağıramaz → permission denied
BEGIN;
SET LOCAL ROLE anon;
SELECT * FROM public.get_my_active_sprints(DATE '2026-12-05');
ROLLBACK;
