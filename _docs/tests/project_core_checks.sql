-- ==============================================================================
-- Proje çekirdeği kontrolleri — supabase_project_core.sql çalıştıktan SONRA.
-- Her blok BEGIN … ROLLBACK: hiçbir şey kalıcı değişmez. Blokları tek tek çalıştırın.
--
-- Hazırlık: iki gerçek kullanıcı id'si ve kullanıcı adı
--   SELECT id, username FROM public.profiles LIMIT 2;
-- Aşağıda <A> = sahip, <B> = başka kullanıcı, <B_USERNAME> = B'nin kullanıcı adı.
-- Her blok kendi test projesini oluşturur.
-- ==============================================================================

-- T1. Her projenin tam bir sahip üyeliği var → 0 satır
SELECT p.id FROM public.projects p
LEFT JOIN public.project_memberships m ON m.project_id = p.id AND m.role = 'owner'
WHERE m.user_id IS DISTINCT FROM p.user_id;

-- T2. stage ↔ status eşleşmesi tutarlı → 0 satır
SELECT id, status, stage FROM public.projects
WHERE (stage = 'aktif'  AND status <> 'Geliştiriliyor')
   OR (stage = 'tamam'  AND status <> 'Canlı')
   OR (stage = 'askida' AND status NOT IN ('Donduruldu', 'İptal edildi'));

-- T3. Yeni proje: sahip üyeliği otomatik, stage→status türetilir
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"<A>","role":"authenticated"}', true);
INSERT INTO public.projects (user_id, title, stage, is_private)
VALUES ('<A>', 'Test T3', 'aktif', false)
RETURNING status, stage;                                                  -- Geliştiriliyor, aktif
SELECT role FROM public.project_memberships
 WHERE project_id = (SELECT id FROM public.projects WHERE title = 'Test T3');   -- owner
ROLLBACK;

-- T4. Sahip, user_id'yi değiştiremez → user_id <A> kalır
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"<A>","role":"authenticated"}', true);
INSERT INTO public.projects (user_id, title, is_private) VALUES ('<A>', 'Test T4', false);
UPDATE public.projects SET user_id = '<B>' WHERE title = 'Test T4' RETURNING user_id;  -- <A>
ROLLBACK;

-- T5. Katılma isteği akışı: B ister → A görür → A kabul eder → B üye
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"<A>","role":"authenticated"}', true);
INSERT INTO public.projects (user_id, title, is_private) VALUES ('<A>', 'Test T5', false);
SELECT set_config('request.jwt.claims', '{"sub":"<B>","role":"authenticated"}', true);
INSERT INTO public.project_join_requests (project_id, message)
VALUES ((SELECT id FROM public.projects WHERE title = 'Test T5'), 'Katılmak isterim');
SELECT can_request, request_id IS NOT NULL AS has_pending
  FROM public.get_project_access((SELECT id FROM public.projects WHERE title = 'Test T5'));  -- false, true
SELECT set_config('request.jwt.claims', '{"sub":"<A>","role":"authenticated"}', true);
SELECT count(*) FROM public.get_join_requests((SELECT id FROM public.projects WHERE title = 'Test T5')); -- 1
SELECT public.decide_join_request(
  (SELECT r.id FROM public.project_join_requests r JOIN public.projects p ON p.id = r.project_id WHERE p.title = 'Test T5'),
  true);                                                                                     -- accepted
SELECT username, role FROM public.get_project_members((SELECT id FROM public.projects WHERE title = 'Test T5')); -- A owner, B member
ROLLBACK;

-- T6. İkinci bekleyen istek → 23505; üyeyken istek → P0004
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"<A>","role":"authenticated"}', true);
INSERT INTO public.projects (user_id, title, is_private) VALUES ('<A>', 'Test T6', false);
SELECT set_config('request.jwt.claims', '{"sub":"<B>","role":"authenticated"}', true);
INSERT INTO public.project_join_requests (project_id) VALUES ((SELECT id FROM public.projects WHERE title = 'Test T6'));
INSERT INTO public.project_join_requests (project_id) VALUES ((SELECT id FROM public.projects WHERE title = 'Test T6')); -- HATA 23505
ROLLBACK;

-- T7. Private projeye istek → P0003 (B projeyi göremez bile)
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"<A>","role":"authenticated"}', true);
INSERT INTO public.projects (user_id, title, is_private) VALUES ('<A>', 'Test T7', true);
SELECT set_config('request.jwt.claims', '{"sub":"<B>","role":"authenticated"}', true);
SELECT count(*) FROM public.projects WHERE title = 'Test T7';            -- 0 (göremez)
SELECT count(*) FROM public.get_project_access(
  (SELECT id FROM public.projects WHERE title = 'Test T7'));             -- 0
ROLLBACK;

-- T8. Ret sonrası 7 gün bekleme → P0005
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"<A>","role":"authenticated"}', true);
INSERT INTO public.projects (user_id, title, is_private) VALUES ('<A>', 'Test T8', false);
SELECT set_config('request.jwt.claims', '{"sub":"<B>","role":"authenticated"}', true);
INSERT INTO public.project_join_requests (project_id) VALUES ((SELECT id FROM public.projects WHERE title = 'Test T8'));
SELECT set_config('request.jwt.claims', '{"sub":"<A>","role":"authenticated"}', true);
SELECT public.decide_join_request(
  (SELECT r.id FROM public.project_join_requests r JOIN public.projects p ON p.id = r.project_id WHERE p.title = 'Test T8'),
  false);                                                                 -- rejected
SELECT set_config('request.jwt.claims', '{"sub":"<B>","role":"authenticated"}', true);
SELECT can_request, retry_after IS NOT NULL FROM public.get_project_access(
  (SELECT id FROM public.projects WHERE title = 'Test T8'));             -- false, true
INSERT INTO public.project_join_requests (project_id) VALUES ((SELECT id FROM public.projects WHERE title = 'Test T8')); -- HATA P0005
ROLLBACK;

-- T9. B, A'nın isteğini karara bağlayamaz / üye ekleyemez → P0006 / 42501
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"<A>","role":"authenticated"}', true);
INSERT INTO public.projects (user_id, title, is_private) VALUES ('<A>', 'Test T9', false);
SELECT set_config('request.jwt.claims', '{"sub":"<B>","role":"authenticated"}', true);
SELECT public.add_project_member((SELECT id FROM public.projects WHERE title = 'Test T9'), '<B_USERNAME>'); -- HATA 42501
ROLLBACK;

-- T10. Üye doğrudan üyelik ekleyemez (INSERT yetkisi yok) → permission denied
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"<B>","role":"authenticated"}', true);
INSERT INTO public.project_memberships (project_id, user_id, role)
VALUES ((SELECT id FROM public.projects LIMIT 1), '<B>', 'owner');       -- HATA permission denied
ROLLBACK;

-- T11. Sahip kendi satırını silemez → P0001; üye ayrılabilir
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"<A>","role":"authenticated"}', true);
INSERT INTO public.projects (user_id, title, is_private) VALUES ('<A>', 'Test T11', true);
SELECT public.add_project_member((SELECT id FROM public.projects WHERE title = 'Test T11'), '<B_USERNAME>');
SELECT set_config('request.jwt.claims', '{"sub":"<B>","role":"authenticated"}', true);
SELECT count(*) FROM public.projects WHERE title = 'Test T11';           -- 1 (üye özel projeyi görür)
DELETE FROM public.project_memberships
 WHERE project_id = (SELECT id FROM public.projects WHERE title = 'Test T11') AND user_id = '<B>'; -- DELETE 1
SELECT count(*) FROM public.projects WHERE title = 'Test T11';           -- 0 (artık göremez)
SELECT set_config('request.jwt.claims', '{"sub":"<A>","role":"authenticated"}', true);
DELETE FROM public.project_memberships
 WHERE project_id = (SELECT id FROM public.projects WHERE title = 'Test T11') AND user_id = '<A>'; -- HATA P0001
ROLLBACK;

-- T12. Proje silinince üyelikler ve istekler de silinir (CASCADE, sahip koruması engellemez)
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"<A>","role":"authenticated"}', true);
INSERT INTO public.projects (user_id, title, is_private) VALUES ('<A>', 'Test T12', false);
DELETE FROM public.projects WHERE title = 'Test T12';                    -- DELETE 1
ROLLBACK;

-- T13. Arşivli proje Keşfet'te yok, istek almaz → P0003
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"<A>","role":"authenticated"}', true);
INSERT INTO public.projects (user_id, title, is_private, archived_at) VALUES ('<A>', 'Test T13', false, now());
SELECT count(*) FROM public.get_public_projects(100, 0) WHERE title = 'Test T13'; -- 0
SELECT set_config('request.jwt.claims', '{"sub":"<B>","role":"authenticated"}', true);
INSERT INTO public.project_join_requests (project_id) VALUES ((SELECT id FROM public.projects WHERE title = 'Test T13')); -- HATA P0003
ROLLBACK;

-- T14. get_my_projects: yalnızca üyesi olduğum projeler, rolümle
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"<A>","role":"authenticated"}', true);
SELECT title, my_role, member_count FROM public.get_my_projects(false) LIMIT 5;
ROLLBACK;

-- T15. Misafir (anon) hiçbir fonksiyonu çağıramaz → permission denied
BEGIN;
SET LOCAL ROLE anon;
SELECT * FROM public.get_my_projects(false);
ROLLBACK;
