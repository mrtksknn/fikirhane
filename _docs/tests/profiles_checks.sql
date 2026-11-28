-- ==============================================================================
-- profiles kontrolleri — supabase_profiles.sql çalıştıktan SONRA.
-- SQL Editor'da blok blok çalıştırın. Hiçbir şey kalıcı değişmez (ROLLBACK).
-- <A> ve <B> yerine iki gerçek kullanıcı id'si yazın:
--   SELECT id, username FROM public.profiles LIMIT 2;
-- ==============================================================================

-- T1. Her auth kullanıcısının profili ve geçerli username'i var → 0 satır beklenir
SELECT u.id FROM auth.users u
LEFT JOIN public.profiles p ON p.id = u.id
WHERE p.id IS NULL OR p.username !~ '^[a-z0-9_]{3,20}$';

-- T2. Username tekrarı yok → 0 satır
SELECT username, count(*) FROM public.profiles GROUP BY username HAVING count(*) > 1;

-- T3. Slug: Türkçe karakter ve boşluk
SELECT public.fh_slugify_username('Şükrü Çağlar İnce');  -- sukru_caglar_in

-- T4. A, B'nin satırını OKUYAMAZ → 0 satır
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"<A>","role":"authenticated"}', true);
SELECT id FROM public.profiles WHERE id = '<B>';
ROLLBACK;

-- T5. A, B'yi GÜNCELLEYEMEZ → "UPDATE 0"
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"<A>","role":"authenticated"}', true);
UPDATE public.profiles SET bio = 'hack' WHERE id = '<B>';
ROLLBACK;

-- T6. A kendi id / created_at kolonunu değiştiremez → "permission denied"
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"<A>","role":"authenticated"}', true);
UPDATE public.profiles SET created_at = now() WHERE id = '<A>';
ROLLBACK;

-- T7. A profil satırı ekleyemez / silemez → "permission denied"
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"<A>","role":"authenticated"}', true);
DELETE FROM public.profiles WHERE id = '<A>';
ROLLBACK;

-- T8. Geçersiz username → check ihlali (23514)
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"<A>","role":"authenticated"}', true);
UPDATE public.profiles SET username = 'AB' WHERE id = '<A>';
ROLLBACK;

-- T9. Beceriler temizlenir: tekrar ve boşluk atılır → {React,SQL}
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"<A>","role":"authenticated"}', true);
UPDATE public.profiles SET skills = ARRAY[' React ', 'react', '', 'SQL'] WHERE id = '<A>' RETURNING skills;
ROLLBACK;

-- T10. RPC'ler e-posta döndürmez ve kendini aramada göstermez
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"<A>","role":"authenticated"}', true);
SELECT * FROM public.get_profile_by_username((SELECT username FROM public.profiles WHERE id = '<B>'));
SELECT * FROM public.search_profiles('a', 8);     -- 0 satır (en az 2 karakter)
SELECT * FROM public.search_profiles('%_', 8);    -- joker karakter kaçışlı: herkesi döndürmez
ROLLBACK;

-- T11. Misafir (anon): profil okuyamaz, sadece username kontrolü yapabilir
BEGIN;
SET LOCAL ROLE anon;
SELECT public.is_username_available('bu_ad_bos_olmali_9');  -- true
SELECT public.is_username_available('AB');                  -- false (format)
SELECT * FROM public.profiles LIMIT 1;                       -- permission denied
ROLLBACK;

-- T12. anon get_profile_by_username çağıramaz → permission denied
BEGIN;
SET LOCAL ROLE anon;
SELECT * FROM public.get_profile_by_username('test');
ROLLBACK;
