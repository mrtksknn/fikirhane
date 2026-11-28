-- ==============================================================================
-- Fikir kontrolleri — supabase_ideas.sql çalıştıktan SONRA.
-- Her blok BEGIN … ROLLBACK: veri değişmez. Blokları tek tek çalıştırın.
-- <A> = sahip id, <B> = üye olacak kullanıcı id, <C> = üye olmayan kullanıcı id
-- <B_USERNAME> = B'nin kullanıcı adı
--   SELECT id, username FROM public.profiles LIMIT 3;
-- ==============================================================================

-- T1. Üye fikir sunar; yazar ve durum sunucuda belirlenir
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"<A>","role":"authenticated"}', true);
INSERT INTO public.projects (user_id, title, is_private) VALUES ('<A>', 'Fikir T1', false);
SELECT public.add_project_member((SELECT id FROM public.projects WHERE title = 'Fikir T1'), '<B_USERNAME>');
SELECT set_config('request.jwt.claims', '{"sub":"<B>","role":"authenticated"}', true);
INSERT INTO public.project_ideas (project_id, title, author_id, status)
VALUES ((SELECT id FROM public.projects WHERE title = 'Fikir T1'), 'Karanlık mod', '<A>', 'accepted')
RETURNING author_id = '<B>' AS author_is_b, status;               -- true, open
ROLLBACK;

-- T2. Üye olmayan (C) fikirleri göremez, sunamaz
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"<A>","role":"authenticated"}', true);
INSERT INTO public.projects (user_id, title, is_private) VALUES ('<A>', 'Fikir T2', false);
INSERT INTO public.project_ideas (project_id, title) VALUES ((SELECT id FROM public.projects WHERE title = 'Fikir T2'), 'Gizli fikir');
SELECT set_config('request.jwt.claims', '{"sub":"<C>","role":"authenticated"}', true);
SELECT count(*) FROM public.project_ideas WHERE project_id = (SELECT id FROM public.projects WHERE title = 'Fikir T2'); -- 0
SELECT count(*) FROM public.get_project_ideas((SELECT id FROM public.projects WHERE title = 'Fikir T2'));           -- 0
INSERT INTO public.project_ideas (project_id, title) VALUES ((SELECT id FROM public.projects WHERE title = 'Fikir T2'), 'Sızma'); -- HATA RLS
ROLLBACK;

-- T3. Üye durumu doğrudan değiştiremez (permission denied); sahip ret notu olmadan reddedemez (P0024)
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"<A>","role":"authenticated"}', true);
INSERT INTO public.projects (user_id, title, is_private) VALUES ('<A>', 'Fikir T3', false);
SELECT public.add_project_member((SELECT id FROM public.projects WHERE title = 'Fikir T3'), '<B_USERNAME>');
SELECT set_config('request.jwt.claims', '{"sub":"<B>","role":"authenticated"}', true);
INSERT INTO public.project_ideas (project_id, title) VALUES ((SELECT id FROM public.projects WHERE title = 'Fikir T3'), 'Öneri');
SELECT set_config('request.jwt.claims', '{"sub":"<A>","role":"authenticated"}', true);
SELECT public.decide_idea((SELECT id FROM public.project_ideas WHERE title = 'Öneri'), false, '');  -- HATA P0024
ROLLBACK;

BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"<A>","role":"authenticated"}', true);
INSERT INTO public.projects (user_id, title, is_private) VALUES ('<A>', 'Fikir T3b', false);
INSERT INTO public.project_ideas (project_id, title) VALUES ((SELECT id FROM public.projects WHERE title = 'Fikir T3b'), 'Öneri B');
UPDATE public.project_ideas SET status = 'accepted' WHERE title = 'Öneri B';       -- HATA permission denied (status kolonu)
ROLLBACK;

-- T4. Ret notuyla ret → yazar notu görür; karar verilen fikir düzenlenemez / silinemez (yazar)
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"<A>","role":"authenticated"}', true);
INSERT INTO public.projects (user_id, title, is_private) VALUES ('<A>', 'Fikir T4', false);
SELECT public.add_project_member((SELECT id FROM public.projects WHERE title = 'Fikir T4'), '<B_USERNAME>');
SELECT set_config('request.jwt.claims', '{"sub":"<B>","role":"authenticated"}', true);
INSERT INTO public.project_ideas (project_id, title) VALUES ((SELECT id FROM public.projects WHERE title = 'Fikir T4'), 'Mobil uygulama');
SELECT set_config('request.jwt.claims', '{"sub":"<A>","role":"authenticated"}', true);
SELECT public.decide_idea((SELECT id FROM public.project_ideas WHERE title = 'Mobil uygulama'), false, 'Şimdilik web öncelikli');  -- rejected
SELECT set_config('request.jwt.claims', '{"sub":"<B>","role":"authenticated"}', true);
SELECT status, decision_note FROM public.get_my_ideas() WHERE title = 'Mobil uygulama';  -- rejected, Şimdilik web öncelikli
UPDATE public.project_ideas SET title = 'Değişti' WHERE title = 'Mobil uygulama';  -- UPDATE 0 (politika: yalnızca açık)
DELETE FROM public.project_ideas WHERE title = 'Mobil uygulama';                   -- DELETE 0
ROLLBACK;

-- T5. Kabul iki kez verilemez → P0023; üye karar veremez → P0022
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"<A>","role":"authenticated"}', true);
INSERT INTO public.projects (user_id, title, is_private) VALUES ('<A>', 'Fikir T5', false);
SELECT public.add_project_member((SELECT id FROM public.projects WHERE title = 'Fikir T5'), '<B_USERNAME>');
INSERT INTO public.project_ideas (project_id, title) VALUES ((SELECT id FROM public.projects WHERE title = 'Fikir T5'), 'Bildirim');
SELECT set_config('request.jwt.claims', '{"sub":"<B>","role":"authenticated"}', true);
SELECT public.decide_idea((SELECT id FROM public.project_ideas WHERE title = 'Bildirim'), true, '');  -- HATA P0022
ROLLBACK;

BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"<A>","role":"authenticated"}', true);
INSERT INTO public.projects (user_id, title, is_private) VALUES ('<A>', 'Fikir T5b', false);
INSERT INTO public.project_ideas (project_id, title) VALUES ((SELECT id FROM public.projects WHERE title = 'Fikir T5b'), 'Bildirim B');
SELECT public.decide_idea((SELECT id FROM public.project_ideas WHERE title = 'Bildirim B'), true, '');  -- accepted
SELECT public.decide_idea((SELECT id FROM public.project_ideas WHERE title = 'Bildirim B'), true, '');  -- HATA P0023
ROLLBACK;

-- T6. Beğeni ve yorum: sayaçlar, "ben beğendim", çift beğeni 23505, yorum silme yetkisi
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"<A>","role":"authenticated"}', true);
INSERT INTO public.projects (user_id, title, is_private) VALUES ('<A>', 'Fikir T6', false);
SELECT public.add_project_member((SELECT id FROM public.projects WHERE title = 'Fikir T6'), '<B_USERNAME>');
INSERT INTO public.project_ideas (project_id, title) VALUES ((SELECT id FROM public.projects WHERE title = 'Fikir T6'), 'Etiketler');
SELECT set_config('request.jwt.claims', '{"sub":"<B>","role":"authenticated"}', true);
INSERT INTO public.project_idea_likes (idea_id) VALUES ((SELECT id FROM public.project_ideas WHERE title = 'Etiketler'));
INSERT INTO public.project_idea_comments (idea_id, body) VALUES ((SELECT id FROM public.project_ideas WHERE title = 'Etiketler'), 'Bence iyi');
SELECT like_count, comment_count, liked_by_me
  FROM public.get_project_ideas((SELECT id FROM public.projects WHERE title = 'Fikir T6'));   -- 1, 1, true
SELECT author_name, body FROM public.get_idea_comments((SELECT id FROM public.project_ideas WHERE title = 'Etiketler'));  -- B'nin adı
SELECT set_config('request.jwt.claims', '{"sub":"<A>","role":"authenticated"}', true);
DELETE FROM public.project_idea_comments WHERE body = 'Bence iyi';              -- DELETE 1 (sahip)
INSERT INTO public.project_idea_likes (idea_id, user_id)
VALUES ((SELECT id FROM public.project_ideas WHERE title = 'Etiketler'), '<B>');  -- HATA RLS (başkası adına beğeni)
ROLLBACK;

-- T7. Arşivli projeye fikir sunulamaz → P0020
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"<A>","role":"authenticated"}', true);
INSERT INTO public.projects (user_id, title, is_private, archived_at) VALUES ('<A>', 'Fikir T7', false, now());
INSERT INTO public.project_ideas (project_id, title) VALUES ((SELECT id FROM public.projects WHERE title = 'Fikir T7'), 'Geç'); -- HATA P0020
ROLLBACK;

-- T8. Misafir (anon) erişemez → permission denied
BEGIN;
SET LOCAL ROLE anon;
SELECT * FROM public.get_my_ideas();
ROLLBACK;
