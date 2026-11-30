-- ==============================================================================
-- Panom takvimi kontrolleri — supabase_calendar.sql çalıştıktan SONRA.
-- Her blok BEGIN … ROLLBACK: hiçbir şey kalıcı değişmez. Blokları tek tek çalıştırın.
-- <A> = sahip, <B> = başka kullanıcı:  SELECT id, username FROM public.profiles LIMIT 2;
-- ==============================================================================

-- T1. Üyesi olduğum projenin sprinti gelir, üyesi olmadığım ve arşivlenen gelmez
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"<A>","role":"authenticated"}', true);
INSERT INTO public.projects (user_id, title, is_private) VALUES ('<A>', 'Takvim A', true), ('<A>', 'Takvim Arşiv', true);
INSERT INTO public.project_sprints (project_id, name, start_date, end_date)
SELECT id, 'S1', DATE '2026-12-01', DATE '2026-12-10' FROM public.projects WHERE title IN ('Takvim A', 'Takvim Arşiv');
UPDATE public.projects SET archived_at = now() WHERE title = 'Takvim Arşiv';
SELECT project_title, name FROM public.get_my_sprints(DATE '2026-12-01', DATE '2026-12-31')
 WHERE project_title LIKE 'Takvim%';                                         -- yalnızca Takvim A · S1
SELECT set_config('request.jwt.claims', '{"sub":"<B>","role":"authenticated"}', true);
SELECT count(*) FROM public.get_my_sprints(DATE '2026-12-01', DATE '2026-12-31')
 WHERE project_title LIKE 'Takvim%';                                         -- 0
ROLLBACK;

-- T2. Aralık dışındaki sprint gelmez
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"<A>","role":"authenticated"}', true);
INSERT INTO public.projects (user_id, title, is_private) VALUES ('<A>', 'Takvim B', true);
INSERT INTO public.project_sprints (project_id, name, start_date, end_date)
SELECT id, 'Ocak', DATE '2027-01-05', DATE '2027-01-20' FROM public.projects WHERE title = 'Takvim B';
SELECT count(*) FROM public.get_my_sprints(DATE '2026-12-01', DATE '2026-12-31')
 WHERE project_title = 'Takvim B';                                           -- 0
ROLLBACK;

-- T3. Giriş yapmamış kullanıcı çağıramaz → permission denied
BEGIN;
SET LOCAL ROLE anon;
SELECT * FROM public.get_my_sprints(DATE '2026-12-01', DATE '2026-12-31');
ROLLBACK;
