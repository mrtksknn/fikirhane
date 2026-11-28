-- ==============================================================================
-- FikirHane: profiles (MVP 1 · Adım 1)
-- Supabase Dashboard -> SQL Editor'da çalıştırın. Tekrar çalıştırılabilir.
-- Diğer betiklerden ÖNCE ya da sonra çalışabilir; mevcut profiles tablosunu korur.
--
-- Ne yapar
--   * profiles: username (tekil), bio, skills alanları eklenir.
--   * Var olan kullanıcılara otomatik username atanır.
--   * Yeni kayıtta profil satırı ve username otomatik oluşur.
--   * profiles tablosuna doğrudan erişim: yalnızca kendi satırı (oku + sınırlı güncelle).
--     Tablodaki TÜM eski politikalar silinir ve yeniden yazılır.
--   * Başkalarının profili yalnızca SECURITY DEFINER fonksiyonlarla, e-posta OLMADAN döner.
--
-- Kurallar
--   username: ^[a-z0-9_]{3,20}$ (küçük harf, rakam, alt çizgi)
--   full_name ≤ 80, bio ≤ 300, skills ≤ 15 adet (her biri ≤ 30)
--   avatar_url: boş ya da https://
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Tablo ve kolonlar
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS full_name  TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS avatar_url TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS username   TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS bio        TEXT   NOT NULL DEFAULT '';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS skills     TEXT[] NOT NULL DEFAULT '{}';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now();
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

-- ------------------------------------------------------------------------------
-- 2. Username üretimi
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.fh_slugify_username(p_raw TEXT)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT left(
    regexp_replace(
      lower(translate(coalesce(p_raw, ''), 'ğüşıöçĞÜŞİÖÇ ', 'gusiocgusioc_')),
      '[^a-z0-9_]+', '', 'g'
    ),
    15
  );
$$;

-- Tekil username üretir: taban (≤15) ya da taban_xxxx (≤20)
CREATE OR REPLACE FUNCTION public.fh_generate_username(p_seed TEXT)
RETURNS TEXT
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_base TEXT := public.fh_slugify_username(p_seed);
  v_try  TEXT;
  v_i    INT  := 0;
BEGIN
  IF char_length(v_base) < 3 THEN
    v_base := 'uye';
  END IF;
  v_try := v_base;
  WHILE EXISTS (SELECT 1 FROM public.profiles WHERE username = v_try) LOOP
    v_i := v_i + 1;
    IF v_i > 25 THEN
      RAISE EXCEPTION 'username üretilemedi: %', v_base;
    END IF;
    v_try := v_base || '_' || substr(md5(random()::text || clock_timestamp()::text), 1, 4);
  END LOOP;
  RETURN v_try;
END;
$$;

REVOKE ALL ON FUNCTION public.fh_generate_username(TEXT) FROM PUBLIC, anon, authenticated;

-- ------------------------------------------------------------------------------
-- 3. Eksik profilleri oluştur + username backfill (satır satır: tekillik görünür kalır)
-- ------------------------------------------------------------------------------
INSERT INTO public.profiles (id)
SELECT u.id FROM auth.users u
WHERE NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = u.id);

DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT p.id,
           coalesce(nullif(trim(p.full_name), ''),
                    nullif(trim(u.raw_user_meta_data->>'full_name'), ''),
                    split_part(u.email, '@', 1)) AS seed
      FROM public.profiles p
      LEFT JOIN auth.users u ON u.id = p.id
     WHERE p.username IS NULL OR p.username !~ '^[a-z0-9_]{3,20}$'
  LOOP
    UPDATE public.profiles
       SET username = public.fh_generate_username(r.seed)
     WHERE id = r.id;
  END LOOP;
END;
$$;

-- Boş ad → e-posta öncesi kısım
UPDATE public.profiles p
   SET full_name = left(split_part(u.email, '@', 1), 80)
  FROM auth.users u
 WHERE u.id = p.id AND (p.full_name IS NULL OR trim(p.full_name) = '');

-- ------------------------------------------------------------------------------
-- 4. Kısıtlar ve indeksler
-- ------------------------------------------------------------------------------
ALTER TABLE public.profiles ALTER COLUMN username SET NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fh_profiles_username_format') THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT fh_profiles_username_format CHECK (username ~ '^[a-z0-9_]{3,20}$');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fh_profiles_bio_len') THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT fh_profiles_bio_len CHECK (char_length(bio) <= 300);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fh_profiles_skills_len') THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT fh_profiles_skills_len CHECK (cardinality(skills) <= 15);
  END IF;
  -- Eski verilerde ihlal olabilir: NOT VALID → yalnızca yeni yazımlarda zorunlu
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fh_profiles_full_name_len') THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT fh_profiles_full_name_len CHECK (char_length(full_name) <= 80) NOT VALID;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fh_profiles_avatar_https') THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT fh_profiles_avatar_https CHECK (avatar_url IS NULL OR avatar_url ~ '^https://') NOT VALID;
  END IF;
END;
$$;

CREATE UNIQUE INDEX IF NOT EXISTS fh_profiles_username_uniq ON public.profiles (username);
-- Önek araması (search_profiles) için
CREATE INDEX IF NOT EXISTS fh_profiles_username_prefix ON public.profiles (username text_pattern_ops);

-- ------------------------------------------------------------------------------
-- 5. Tetikleyiciler
-- ------------------------------------------------------------------------------
-- Ekleme: ad, avatar, username ve beceri temizliği
CREATE OR REPLACE FUNCTION public.fh_profiles_before_write()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_email  TEXT;
  v_meta   JSONB;
  v_wanted TEXT;
BEGIN
  IF TG_OP = 'INSERT' THEN
    SELECT u.email, coalesce(u.raw_user_meta_data, '{}'::jsonb)
      INTO v_email, v_meta
      FROM auth.users u
     WHERE u.id = NEW.id;

    IF NEW.full_name IS NULL OR trim(NEW.full_name) = '' THEN
      NEW.full_name := left(coalesce(
        nullif(trim(v_meta->>'full_name'), ''),
        nullif(trim(v_meta->>'name'), ''),
        split_part(coalesce(v_email, ''), '@', 1)
      ), 80);
    END IF;

    IF NEW.avatar_url IS NULL THEN
      NEW.avatar_url := coalesce(v_meta->>'avatar_url', v_meta->>'picture');
      IF NEW.avatar_url IS NOT NULL AND NEW.avatar_url !~ '^https://' THEN
        NEW.avatar_url := NULL;
      END IF;
    END IF;

    NEW.username := lower(trim(NEW.username));
    IF NEW.username IS NULL
       OR NEW.username !~ '^[a-z0-9_]{3,20}$'
       OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.username = NEW.username) THEN
      v_wanted := lower(trim(v_meta->>'username'));
      IF v_wanted ~ '^[a-z0-9_]{3,20}$'
         AND NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.username = v_wanted) THEN
        NEW.username := v_wanted;
      ELSE
        NEW.username := public.fh_generate_username(
          coalesce(v_wanted, NEW.full_name, split_part(coalesce(v_email, ''), '@', 1))
        );
      END IF;
    END IF;

    NEW.created_at := now();
  ELSE
    -- Güncelleme: kimlik ve oluşturma tarihi değişmez
    NEW.id := OLD.id;
    NEW.created_at := OLD.created_at;
    NEW.username := lower(trim(NEW.username));
  END IF;

  -- Ad boşaltılırsa username görünür ad olur
  NEW.full_name  := coalesce(nullif(trim(NEW.full_name), ''), NEW.username);
  NEW.bio        := trim(coalesce(NEW.bio, ''));
  -- Beceriler: kırp, boşları at, tekilleştir, 30 karakterle sınırla
  NEW.skills := coalesce((
    SELECT array_agg(s ORDER BY ord)
      FROM (
        SELECT DISTINCT ON (lower(s)) left(trim(s), 30) AS s, ord
          FROM unnest(coalesce(NEW.skills, '{}')) WITH ORDINALITY AS t(s, ord)
         WHERE trim(s) <> ''
         ORDER BY lower(s), ord
      ) x
  ), '{}');
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS fh_profiles_before_write ON public.profiles;
CREATE TRIGGER fh_profiles_before_write
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.fh_profiles_before_write();

-- Yeni auth kullanıcısı → profil satırı.
-- Ad "zz_" ile başlar: varsa eski kayıt tetikleyicisinden SONRA çalışır (Postgres
-- tetikleyicileri ada göre sıralar). Satır zaten varsa hiçbir şey yapmaz.
CREATE OR REPLACE FUNCTION public.fh_handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = NEW.id) THEN
    INSERT INTO public.profiles (id) VALUES (NEW.id);
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.fh_handle_new_user() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS zz_fikirhane_on_auth_user_created ON auth.users;
CREATE TRIGGER zz_fikirhane_on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.fh_handle_new_user();

-- ------------------------------------------------------------------------------
-- 6. RLS ve yetkiler
-- ------------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Bilinmeyen eski politikalar (ör. "herkes görebilir") e-posta sızdırabilir: hepsini sil
DO $$
DECLARE
  pol RECORD;
BEGIN
  FOR pol IN SELECT policyname FROM pg_policies WHERE schemaname = 'public' AND tablename = 'profiles' LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.profiles', pol.policyname);
  END LOOP;
END;
$$;

CREATE POLICY "fh_profiles_select_own"
  ON public.profiles FOR SELECT TO authenticated
  USING (id = (SELECT auth.uid()));

CREATE POLICY "fh_profiles_update_own"
  ON public.profiles FOR UPDATE TO authenticated
  USING (id = (SELECT auth.uid()))
  WITH CHECK (id = (SELECT auth.uid()));

-- Ekleme yalnızca tetikleyiciyle, silme yalnızca auth.users CASCADE ile
REVOKE ALL ON public.profiles FROM anon;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.profiles FROM authenticated;
GRANT SELECT ON public.profiles TO authenticated;
GRANT UPDATE (username, full_name, avatar_url, bio, skills) ON public.profiles TO authenticated;

-- ------------------------------------------------------------------------------
-- 7. Herkese açık okuma fonksiyonları (e-posta asla dönmez)
-- ------------------------------------------------------------------------------
-- Profil sayfası: /u/:username
CREATE OR REPLACE FUNCTION public.get_profile_by_username(p_username TEXT)
RETURNS TABLE (
  id UUID,
  username TEXT,
  full_name TEXT,
  avatar_url TEXT,
  bio TEXT,
  skills TEXT[],
  created_at TIMESTAMPTZ
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT p.id, p.username, p.full_name, p.avatar_url, p.bio, p.skills, p.created_at
    FROM public.profiles p
   WHERE (SELECT auth.uid()) IS NOT NULL
     AND p.username = lower(trim(p_username))
   LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.get_profile_by_username(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_profile_by_username(TEXT) TO authenticated;

-- Üye ekleme araması: username önek ya da ad içerir. En az 2 karakter, en çok 20 sonuç.
CREATE OR REPLACE FUNCTION public.search_profiles(p_query TEXT, p_limit INT DEFAULT 8)
RETURNS TABLE (
  id UUID,
  username TEXT,
  full_name TEXT,
  avatar_url TEXT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  WITH q AS (
    SELECT lower(trim(coalesce(p_query, ''))) AS raw,
           replace(replace(replace(lower(trim(coalesce(p_query, ''))), '\', '\\'), '%', '\%'), '_', '\_') AS esc
  )
  SELECT p.id, p.username, p.full_name, p.avatar_url
    FROM public.profiles p, q
   WHERE (SELECT auth.uid()) IS NOT NULL
     AND char_length(q.raw) BETWEEN 2 AND 40
     AND p.id <> (SELECT auth.uid())
     AND (p.username LIKE q.esc || '%' OR p.full_name ILIKE '%' || q.esc || '%')
   ORDER BY (p.username = q.raw) DESC, (p.username LIKE q.esc || '%') DESC, p.username
   LIMIT least(greatest(coalesce(p_limit, 8), 1), 20);
$$;

REVOKE ALL ON FUNCTION public.search_profiles(TEXT, INT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.search_profiles(TEXT, INT) TO authenticated;

-- Kayıt formu: username boşta mı? (giriş yapmamış kullanıcı da sorar)
-- Oturum açıksa kendi username'i "boşta" sayılır (profil düzenleme için).
CREATE OR REPLACE FUNCTION public.is_username_available(p_username TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT lower(trim(coalesce(p_username, ''))) ~ '^[a-z0-9_]{3,20}$'
     AND NOT EXISTS (
       SELECT 1 FROM public.profiles p
        WHERE p.username = lower(trim(p_username))
          AND p.id IS DISTINCT FROM (SELECT auth.uid())
     );
$$;

REVOKE ALL ON FUNCTION public.is_username_available(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_username_available(TEXT) TO anon, authenticated;
