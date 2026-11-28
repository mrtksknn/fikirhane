-- ==============================================================================
-- Görev kontrolleri — supabase_tasks.sql çalıştıktan SONRA.
-- Her blok BEGIN … ROLLBACK: veri değişmez. Blokları tek tek çalıştırın.
-- <A> = sahip id, <B> = üye olacak kullanıcı id, <C> = üçüncü kullanıcı id (üye değil)
-- <B_USERNAME>, <C_USERNAME> = kullanıcı adları
--   SELECT id, username FROM public.profiles LIMIT 3;
-- ==============================================================================

-- Ortak hazırlık her blokta: A public bir proje açar, B'yi üye ekler.

-- T1. Üye görev açar; numara sunucuda verilir, created_by = B
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"<A>","role":"authenticated"}', true);
INSERT INTO public.projects (user_id, title, is_private) VALUES ('<A>', 'Görev T1', false);
SELECT public.add_project_member((SELECT id FROM public.projects WHERE title = 'Görev T1'), '<B_USERNAME>');
SELECT set_config('request.jwt.claims', '{"sub":"<B>","role":"authenticated"}', true);
INSERT INTO public.project_tasks (project_id, title, number, created_by)
VALUES ((SELECT id FROM public.projects WHERE title = 'Görev T1'), 'İlk görev', 999, '<A>')
RETURNING number, created_by;                                    -- 1, <B>  (istemci değerleri yok sayıldı)
ROLLBACK;

-- T2. Üye görevi kendine alır → olur; başkasına atar → P0011
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"<A>","role":"authenticated"}', true);
INSERT INTO public.projects (user_id, title, is_private) VALUES ('<A>', 'Görev T2', false);
SELECT public.add_project_member((SELECT id FROM public.projects WHERE title = 'Görev T2'), '<B_USERNAME>');
INSERT INTO public.project_tasks (project_id, title, number) VALUES ((SELECT id FROM public.projects WHERE title = 'Görev T2'), 'İş', 0);
SELECT set_config('request.jwt.claims', '{"sub":"<B>","role":"authenticated"}', true);
UPDATE public.project_tasks SET assignee_id = '<B>'
 WHERE project_id = (SELECT id FROM public.projects WHERE title = 'Görev T2')
RETURNING assignee_id, assignee_name;                            -- <B>, B'nin adı
UPDATE public.project_tasks SET assignee_id = '<A>'
 WHERE project_id = (SELECT id FROM public.projects WHERE title = 'Görev T2');  -- HATA P0011
ROLLBACK;

-- T3. Sahip herkese atar; üye olmayana atanamaz → P0010
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"<A>","role":"authenticated"}', true);
INSERT INTO public.projects (user_id, title, is_private) VALUES ('<A>', 'Görev T3', false);
SELECT public.add_project_member((SELECT id FROM public.projects WHERE title = 'Görev T3'), '<B_USERNAME>');
INSERT INTO public.project_tasks (project_id, title, number, assignee_id)
VALUES ((SELECT id FROM public.projects WHERE title = 'Görev T3'), 'B için', 0, '<B>')
RETURNING assignee_id;                                           -- <B>
INSERT INTO public.project_tasks (project_id, title, number, assignee_id)
VALUES ((SELECT id FROM public.projects WHERE title = 'Görev T3'), 'C için', 0, '<C>');  -- HATA P0010
ROLLBACK;

-- T4. Üye görev silemez (DELETE 0); sahip siler (DELETE 1)
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"<A>","role":"authenticated"}', true);
INSERT INTO public.projects (user_id, title, is_private) VALUES ('<A>', 'Görev T4', false);
SELECT public.add_project_member((SELECT id FROM public.projects WHERE title = 'Görev T4'), '<B_USERNAME>');
INSERT INTO public.project_tasks (project_id, title, number) VALUES ((SELECT id FROM public.projects WHERE title = 'Görev T4'), 'Sil beni', 0);
SELECT set_config('request.jwt.claims', '{"sub":"<B>","role":"authenticated"}', true);
DELETE FROM public.project_tasks WHERE project_id = (SELECT id FROM public.projects WHERE title = 'Görev T4');  -- DELETE 0
SELECT set_config('request.jwt.claims', '{"sub":"<A>","role":"authenticated"}', true);
DELETE FROM public.project_tasks WHERE project_id = (SELECT id FROM public.projects WHERE title = 'Görev T4');  -- DELETE 1
ROLLBACK;

-- T5. Üye olmayan (C) public projenin görevlerini göremez, ekleyemez
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"<A>","role":"authenticated"}', true);
INSERT INTO public.projects (user_id, title, is_private) VALUES ('<A>', 'Görev T5', false);
INSERT INTO public.project_tasks (project_id, title, number) VALUES ((SELECT id FROM public.projects WHERE title = 'Görev T5'), 'Gizli iş', 0);
SELECT set_config('request.jwt.claims', '{"sub":"<C>","role":"authenticated"}', true);
SELECT count(*) FROM public.project_tasks WHERE project_id = (SELECT id FROM public.projects WHERE title = 'Görev T5');   -- 0
SELECT count(*) FROM public.get_project_tasks((SELECT id FROM public.projects WHERE title = 'Görev T5'));              -- 0
INSERT INTO public.project_tasks (project_id, title, number) VALUES ((SELECT id FROM public.projects WHERE title = 'Görev T5'), 'Sızma', 0); -- HATA RLS
ROLLBACK;

-- T6. Üye ayrılınca görevleri boşa düşer; Panom'dan da çıkar
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"<A>","role":"authenticated"}', true);
INSERT INTO public.projects (user_id, title, is_private) VALUES ('<A>', 'Görev T6', false);
SELECT public.add_project_member((SELECT id FROM public.projects WHERE title = 'Görev T6'), '<B_USERNAME>');
INSERT INTO public.project_tasks (project_id, title, number, assignee_id, due_date, priority)
VALUES ((SELECT id FROM public.projects WHERE title = 'Görev T6'), 'B işi', 0, '<B>', current_date + 3, 'yuksek');
SELECT set_config('request.jwt.claims', '{"sub":"<B>","role":"authenticated"}', true);
SELECT title, project_title, priority FROM public.get_my_tasks(false) WHERE project_title = 'Görev T6';  -- 1 satır
DELETE FROM public.project_memberships
 WHERE project_id = (SELECT id FROM public.projects WHERE title = 'Görev T6') AND user_id = '<B>';
SELECT count(*) FROM public.get_my_tasks(false) WHERE project_title = 'Görev T6';                        -- 0
SELECT set_config('request.jwt.claims', '{"sub":"<A>","role":"authenticated"}', true);
SELECT assignee_id, assignee_name FROM public.project_tasks
 WHERE project_id = (SELECT id FROM public.projects WHERE title = 'Görev T6');                           -- NULL, ''
ROLLBACK;

-- T7. Üye numara / proje / açan kişi değiştiremez (sessizce korunur)
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"<A>","role":"authenticated"}', true);
INSERT INTO public.projects (user_id, title, is_private) VALUES ('<A>', 'Görev T7', false);
SELECT public.add_project_member((SELECT id FROM public.projects WHERE title = 'Görev T7'), '<B_USERNAME>');
INSERT INTO public.project_tasks (project_id, title, number) VALUES ((SELECT id FROM public.projects WHERE title = 'Görev T7'), 'Sabit', 0);
SELECT set_config('request.jwt.claims', '{"sub":"<B>","role":"authenticated"}', true);
UPDATE public.project_tasks SET number = 77, created_by = '<B>', title = 'Yeni ad'
 WHERE project_id = (SELECT id FROM public.projects WHERE title = 'Görev T7')
RETURNING number, created_by = '<A>' AS creator_kept, title;   -- 1, true, Yeni ad
ROLLBACK;

-- T8. Geçersiz öncelik → 23514
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"<A>","role":"authenticated"}', true);
INSERT INTO public.projects (user_id, title, is_private) VALUES ('<A>', 'Görev T8', false);
INSERT INTO public.project_tasks (project_id, title, number, priority)
VALUES ((SELECT id FROM public.projects WHERE title = 'Görev T8'), 'X', 0, 'acil');   -- HATA 23514
ROLLBACK;

-- T9. Misafir (anon) görev okuyamaz → permission denied
BEGIN;
SET LOCAL ROLE anon;
SELECT * FROM public.get_my_tasks(false);
ROLLBACK;
