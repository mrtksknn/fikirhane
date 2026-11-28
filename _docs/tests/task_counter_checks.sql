-- ==============================================================================
-- Görev numarası sayacı kontrolleri — supabase_task_counter.sql çalıştıktan SONRA.
-- Her blok BEGIN … ROLLBACK: hiçbir şey kalıcı değişmez. Blokları tek tek çalıştırın.
-- <A> = gerçek bir kullanıcı id'si:  SELECT id, username FROM public.profiles LIMIT 1;
-- ==============================================================================

-- T1. Sayaç hiçbir projede en büyük numaranın gerisinde değil → 0 satır
SELECT t.project_id, max(t.number) AS max_number, c.last_number
  FROM public.project_tasks t
  LEFT JOIN public.project_task_counters c ON c.project_id = t.project_id
 GROUP BY t.project_id, c.last_number
HAVING c.last_number IS NULL OR c.last_number < max(t.number);

-- T2. Son görev silinince numara tekrar verilmez: 1, 2, (2 sil), 3
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"<A>","role":"authenticated"}', true);
INSERT INTO public.projects (user_id, title, is_private) VALUES ('<A>', 'Test Sayaç', true);
INSERT INTO public.project_tasks (project_id, title)
SELECT id, 'Bir' FROM public.projects WHERE title = 'Test Sayaç' RETURNING number;      -- 1
INSERT INTO public.project_tasks (project_id, title)
SELECT id, 'İki' FROM public.projects WHERE title = 'Test Sayaç' RETURNING number;      -- 2
DELETE FROM public.project_tasks WHERE title = 'İki'
   AND project_id = (SELECT id FROM public.projects WHERE title = 'Test Sayaç');
INSERT INTO public.project_tasks (project_id, title)
SELECT id, 'Üç' FROM public.projects WHERE title = 'Test Sayaç' RETURNING number;       -- 3
-- İstemcinin gönderdiği numara yok sayılır
INSERT INTO public.project_tasks (project_id, title, number)
SELECT id, 'Dört', 99 FROM public.projects WHERE title = 'Test Sayaç' RETURNING number; -- 4
ROLLBACK;

-- T3. Kullanıcı sayaç tablosunu okuyamaz / değiştiremez → permission denied
BEGIN;
SET LOCAL ROLE authenticated;
SELECT * FROM public.project_task_counters;
ROLLBACK;
