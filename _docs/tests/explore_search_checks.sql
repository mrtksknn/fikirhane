-- ==============================================================================
-- Keşfet arama kontrolleri — supabase_explore_search.sql çalıştıktan SONRA.
-- Her blok BEGIN … ROLLBACK: hiçbir şey kalıcı değişmez. Blokları tek tek çalıştırın.
-- <A> = gerçek bir kullanıcı id'si:  SELECT id, username FROM public.profiles LIMIT 1;
-- ==============================================================================

-- T1. Türkçe sadeleştirme ve LIKE kaçışı
SELECT public.fh_search_norm('İstanbul ŞİŞLİ Çağrı'),   -- istanbul sisli cagri
       public.fh_search_pattern('  %_a\ '),              -- %\%\_a\\%
       public.fh_search_pattern('   ');                   -- NULL

-- T2. Arama, aşama ve sıralama
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"<A>","role":"authenticated"}', true);
INSERT INTO public.projects (user_id, title, tags, stage, is_private) VALUES
  ('<A>', 'Test Ağaç Dikimi', ARRAY['çevre'], 'aktif', false),
  ('<A>', 'Test Gizli Proje', ARRAY['çevre'], 'aktif', true),
  ('<A>', 'Test 100% Kod',    ARRAY['yazılım'], 'planlama', false);
SELECT title FROM public.search_public_projects('agac');               -- Test Ağaç Dikimi
SELECT title FROM public.search_public_projects('CEVRE');              -- yalnızca Test Ağaç Dikimi (gizli gelmez)
SELECT title FROM public.search_public_projects('100%');               -- Test 100% Kod
SELECT title FROM public.search_public_projects('%');                  -- yalnızca Test 100% Kod (% joker değil)
SELECT title FROM public.search_public_projects('test', 'planlama');   -- Test 100% Kod
SELECT title FROM public.search_public_projects('test', 'gecersiz');   -- iki açık test projesi (süzgeç yok sayılır)
SELECT * FROM public.get_public_project_stage_counts('test');          -- aktif 1, planlama 1 (+ varsa diğerleri)
SELECT count(*) FROM public.search_public_projects('', NULL, 'liked', 1000, 0) ; -- en çok 100
ROLLBACK;

-- T3. Giriş yapmamış kullanıcı (anon) çağıramaz → permission denied
BEGIN;
SET LOCAL ROLE anon;
SELECT * FROM public.search_public_projects();
ROLLBACK;

-- T4. Yardımcı fonksiyon doğrudan çağrılamaz → permission denied
BEGIN;
SET LOCAL ROLE authenticated;
SELECT * FROM public.fh_public_projects_matching(NULL);
ROLLBACK;
