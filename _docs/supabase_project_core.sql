-- ==============================================================================
-- FikirHane: Proje çekirdeği (MVP 1 · Adım 3)
-- Önce: supabase_projects.sql, supabase_project_detail.sql,
--       supabase_public_projects.sql, supabase_profiles.sql  (sıra: supabase_README.md)
-- Eksik varsa betik en başta durur ve hangisinin eksik olduğunu yazar.
-- Supabase Dashboard -> SQL Editor'da çalıştırın. Tekrar çalıştırılabilir.
--
-- Ne yapar
--   * projects: stage (planlama/aktif/tamam/askida) + archived_at.
--     Eski "status" kolonu geçiş süresince stage ile otomatik eşlenir (Adım 15'te kalkar).
--   * project_memberships: gerçek kullanıcı üyeliği (owner / member). Sahip otomatik eklenir.
--   * project_join_requests: katılma isteği; kabul/ret yalnızca sahip (RPC).
--   * Erişim: üye özel projeyi de görür. Ziyaretçi public projede üye listesini (ad + rol) görür.
--
-- Kurallar
--   - Proje başına en çok 20 üye (sahip dahil).
--   - Kişi başına proje başına tek bekleyen istek; reddedilen istekten sonra 7 gün yeni istek yok.
--   - Private ya da arşivli projeye istek atılamaz.
--   - Sahip projeden ayrılamaz / çıkarılamaz; projenin sahibi değiştirilemez.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 0. Önkoşul kontrolü — eksik betik varsa hiçbir şey değiştirmeden durur
-- ------------------------------------------------------------------------------
DO $$
DECLARE
  v_missing TEXT[] := '{}';
BEGIN
  IF to_regclass('public.projects') IS NULL THEN
    v_missing := v_missing || '1) supabase_projects.sql';
  END IF;
  IF to_regclass('public.project_tasks') IS NULL
     OR to_regprocedure('public.is_project_owner(uuid)') IS NULL THEN
    v_missing := v_missing || '2) supabase_project_detail.sql';
  END IF;
  IF to_regclass('public.project_supports') IS NULL
     OR to_regclass('public.project_comments') IS NULL THEN
    v_missing := v_missing || '3) supabase_public_projects.sql';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns
                  WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'username') THEN
    v_missing := v_missing || '4) supabase_profiles.sql';
  END IF;

  IF cardinality(v_missing) > 0 THEN
    RAISE EXCEPTION 'Önce şu betikleri bu sırayla çalıştırın: %', array_to_string(v_missing, ', ')
      USING HINT = 'Sonra supabase_project_core.sql dosyasını tekrar çalıştırın. Bu betik hiçbir değişiklik yapmadı.';
  END IF;
END;
$$;

-- ------------------------------------------------------------------------------
-- 1. projects: aşama ve arşiv
-- ------------------------------------------------------------------------------
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS stage TEXT;
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ;

-- Eski durum → aşama
UPDATE public.projects
   SET stage = CASE status
                 WHEN 'Geliştiriliyor' THEN 'aktif'
                 WHEN 'Canlı'          THEN 'tamam'
                 WHEN 'Donduruldu'     THEN 'askida'
                 WHEN 'İptal edildi'   THEN 'askida'
                 ELSE 'planlama'
               END
 WHERE stage IS NULL;

ALTER TABLE public.projects ALTER COLUMN stage SET DEFAULT 'planlama';
ALTER TABLE public.projects ALTER COLUMN stage SET NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fh_projects_stage_check') THEN
    ALTER TABLE public.projects
      ADD CONSTRAINT fh_projects_stage_check CHECK (stage IN ('planlama', 'aktif', 'tamam', 'askida'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fh_projects_title_len') THEN
    ALTER TABLE public.projects
      ADD CONSTRAINT fh_projects_title_len CHECK (char_length(trim(title)) BETWEEN 1 AND 120) NOT VALID;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fh_projects_description_len') THEN
    ALTER TABLE public.projects
      ADD CONSTRAINT fh_projects_description_len CHECK (char_length(description) <= 4000) NOT VALID;
  END IF;
END;
$$;

-- Keşfet: herkese açık + arşivsiz, en yeniler önce
DROP INDEX IF EXISTS public.idx_projects_public_created;
CREATE INDEX IF NOT EXISTS fh_projects_public_live
  ON public.projects (created_at DESC)
  WHERE is_private = false AND archived_at IS NULL;

-- Yazım koruması + status ↔ stage eşleme (geçiş dönemi)
CREATE OR REPLACE FUNCTION public.fh_projects_before_write()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    -- Sahip ve oluşturma tarihi değişmez
    NEW.user_id := OLD.user_id;
    NEW.created_at := OLD.created_at;

    IF NEW.stage IS DISTINCT FROM OLD.stage AND NEW.status IS NOT DISTINCT FROM OLD.status THEN
      NEW.status := CASE NEW.stage
                      WHEN 'aktif'  THEN 'Geliştiriliyor'
                      WHEN 'tamam'  THEN 'Canlı'
                      WHEN 'askida' THEN 'Donduruldu'
                      ELSE 'Planlama'
                    END;
    ELSIF NEW.status IS DISTINCT FROM OLD.status AND NEW.stage IS NOT DISTINCT FROM OLD.stage THEN
      NEW.stage := CASE NEW.status
                     WHEN 'Geliştiriliyor' THEN 'aktif'
                     WHEN 'Canlı'          THEN 'tamam'
                     WHEN 'Donduruldu'     THEN 'askida'
                     WHEN 'İptal edildi'   THEN 'askida'
                     ELSE 'planlama'
                   END;
    END IF;
  ELSE
    -- Ekleme: eski arayüz yalnızca status gönderir (stage varsayılan 'planlama' kalır),
    -- yeni arayüz stage gönderir → diğer alan ondan türetilir.
    IF coalesce(NEW.stage, 'planlama') = 'planlama' THEN
      NEW.stage := CASE NEW.status
                     WHEN 'Geliştiriliyor' THEN 'aktif'
                     WHEN 'Canlı'          THEN 'tamam'
                     WHEN 'Donduruldu'     THEN 'askida'
                     WHEN 'İptal edildi'   THEN 'askida'
                     ELSE 'planlama'
                   END;
    ELSE
      NEW.status := CASE NEW.stage
                      WHEN 'aktif'  THEN 'Geliştiriliyor'
                      WHEN 'tamam'  THEN 'Canlı'
                      WHEN 'askida' THEN 'Donduruldu'
                      ELSE 'Planlama'
                    END;
    END IF;
  END IF;
  NEW.title := trim(NEW.title);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS fh_projects_before_write ON public.projects;
CREATE TRIGGER fh_projects_before_write
  BEFORE INSERT OR UPDATE ON public.projects
  FOR EACH ROW EXECUTE FUNCTION public.fh_projects_before_write();

-- ------------------------------------------------------------------------------
-- 2. project_memberships
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.project_memberships (
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id    UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role       TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'member')),
  -- Ekipteki görevi (ör. "Frontend"); yalnızca sahip değiştirir
  title      TEXT NOT NULL DEFAULT '' CHECK (char_length(title) <= 40),
  joined_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (project_id, user_id)
);
-- "Üyesi olduğum projeler" (Projelerim, Panom)
CREATE INDEX IF NOT EXISTS fh_memberships_user ON public.project_memberships (user_id, project_id);
-- Proje başına tek sahip satırı
CREATE UNIQUE INDEX IF NOT EXISTS fh_memberships_one_owner
  ON public.project_memberships (project_id) WHERE role = 'owner';

-- Var olan projelerin sahiplerini ekle
INSERT INTO public.project_memberships (project_id, user_id, role, joined_at)
SELECT p.id, p.user_id, 'owner', p.created_at
  FROM public.projects p
ON CONFLICT (project_id, user_id) DO UPDATE SET role = 'owner';

-- Yeni proje → sahip üyeliği
CREATE OR REPLACE FUNCTION public.fh_projects_after_insert()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.project_memberships (project_id, user_id, role)
  VALUES (NEW.id, NEW.user_id, 'owner')
  ON CONFLICT (project_id, user_id) DO UPDATE SET role = 'owner';
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.fh_projects_after_insert() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS fh_projects_after_insert ON public.projects;
CREATE TRIGGER fh_projects_after_insert
  AFTER INSERT ON public.projects
  FOR EACH ROW EXECUTE FUNCTION public.fh_projects_after_insert();

-- Üyelik yazım koruması: sahip satırı korunur, rol değişmez, sınır uygulanır
CREATE OR REPLACE FUNCTION public.fh_memberships_guard()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_count INT;
BEGIN
  IF TG_OP = 'DELETE' THEN
    -- Proje ya da kullanıcı silinirken (CASCADE) sahip satırı da gider; aksi halde korunur.
    -- (auth.users silinirken CASCADE sırası belirsiz: kullanıcı yoksa izin ver)
    IF OLD.role = 'owner'
       AND EXISTS (SELECT 1 FROM public.projects WHERE id = OLD.project_id)
       AND EXISTS (SELECT 1 FROM auth.users WHERE id = OLD.user_id) THEN
      RAISE EXCEPTION 'Proje sahibi projeden çıkarılamaz' USING ERRCODE = 'P0001';
    END IF;
    RETURN OLD;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    NEW.project_id := OLD.project_id;
    NEW.user_id := OLD.user_id;
    NEW.role := OLD.role;
    NEW.joined_at := OLD.joined_at;
    NEW.title := trim(NEW.title);
    RETURN NEW;
  END IF;

  -- INSERT: üye sınırı (eşzamanlı eklemelere karşı proje satırı kilitlenir)
  IF NEW.role = 'member' THEN
    PERFORM 1 FROM public.projects WHERE id = NEW.project_id FOR UPDATE;
    SELECT count(*) INTO v_count FROM public.project_memberships WHERE project_id = NEW.project_id;
    IF v_count >= 20 THEN
      RAISE EXCEPTION 'Proje üye sınırına (20) ulaştı' USING ERRCODE = 'P0002';
    END IF;
  END IF;
  NEW.title := trim(NEW.title);
  NEW.joined_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS fh_memberships_guard ON public.project_memberships;
CREATE TRIGGER fh_memberships_guard
  BEFORE INSERT OR UPDATE OR DELETE ON public.project_memberships
  FOR EACH ROW EXECUTE FUNCTION public.fh_memberships_guard();

-- ------------------------------------------------------------------------------
-- 3. Erişim yardımcıları
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_project_member(p_project_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.project_memberships m
     WHERE m.project_id = p_project_id AND m.user_id = (SELECT auth.uid())
  );
$$;

REVOKE ALL ON FUNCTION public.is_project_member(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_project_member(UUID) TO authenticated;

-- Görme yetkisi: sahip, üye ya da herkese açık proje (giriş şart).
-- Eski politikalar (alt tablolar, destek, yorum) bu fonksiyonu kullanır: üyeler otomatik kapsanır.
CREATE OR REPLACE FUNCTION public.can_view_project(p_project_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT (SELECT auth.uid()) IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.projects p
     WHERE p.id = p_project_id
       AND (
         p.is_private = false
         OR p.user_id = (SELECT auth.uid())
         OR EXISTS (
           SELECT 1 FROM public.project_memberships m
            WHERE m.project_id = p.id AND m.user_id = (SELECT auth.uid())
         )
       )
  );
$$;

REVOKE ALL ON FUNCTION public.can_view_project(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_view_project(UUID) TO authenticated;

-- ------------------------------------------------------------------------------
-- 4. RLS: projects (üyeler özel projeyi görür) ve memberships
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "fh_members_can_view_projects" ON public.projects;
CREATE POLICY "fh_members_can_view_projects"
  ON public.projects FOR SELECT TO authenticated
  USING (public.is_project_member(id));

ALTER TABLE public.project_memberships ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "fh_memberships_select" ON public.project_memberships;
CREATE POLICY "fh_memberships_select"
  ON public.project_memberships FOR SELECT TO authenticated
  USING (public.can_view_project(project_id));

-- Ekleme yalnızca tetikleyici ve RPC ile (doğrudan INSERT politikası yok)

-- Sahip: üye ünvanını (title) düzenler
DROP POLICY IF EXISTS "fh_memberships_owner_update" ON public.project_memberships;
CREATE POLICY "fh_memberships_owner_update"
  ON public.project_memberships FOR UPDATE TO authenticated
  USING (public.is_project_owner(project_id))
  WITH CHECK (public.is_project_owner(project_id));

-- Sahip üyeyi çıkarır; üye kendisi ayrılır (sahip satırını tetikleyici korur)
DROP POLICY IF EXISTS "fh_memberships_delete" ON public.project_memberships;
CREATE POLICY "fh_memberships_delete"
  ON public.project_memberships FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()) OR public.is_project_owner(project_id));

REVOKE ALL ON public.project_memberships FROM anon;
REVOKE INSERT, UPDATE, TRUNCATE ON public.project_memberships FROM authenticated;
GRANT SELECT, DELETE ON public.project_memberships TO authenticated;
GRANT UPDATE (title) ON public.project_memberships TO authenticated;

-- ------------------------------------------------------------------------------
-- 5. project_join_requests
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.project_join_requests (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id  UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id     UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  message     TEXT NOT NULL DEFAULT '' CHECK (char_length(message) <= 300),
  status      TEXT NOT NULL DEFAULT 'pending'
              CHECK (status IN ('pending', 'accepted', 'rejected', 'cancelled')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  decided_at  TIMESTAMPTZ,
  decided_by  UUID REFERENCES auth.users(id) ON DELETE SET NULL
);
-- Kişi başına proje başına tek bekleyen istek
CREATE UNIQUE INDEX IF NOT EXISTS fh_join_requests_one_pending
  ON public.project_join_requests (project_id, user_id) WHERE status = 'pending';
-- Sahibin gelen kutusu
CREATE INDEX IF NOT EXISTS fh_join_requests_project_status
  ON public.project_join_requests (project_id, status, created_at DESC);
-- Kullanıcının kendi istekleri
CREATE INDEX IF NOT EXISTS fh_join_requests_user
  ON public.project_join_requests (user_id, created_at DESC);

-- İstek ekleme: sunucu doğrular (istemci değerleri yok sayılır)
CREATE OR REPLACE FUNCTION public.fh_join_requests_before_insert()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_project RECORD;
BEGIN
  NEW.user_id := (SELECT auth.uid());
  IF NEW.user_id IS NULL THEN
    RAISE EXCEPTION 'Giriş gerekli' USING ERRCODE = '42501';
  END IF;
  NEW.status := 'pending';
  NEW.created_at := now();
  NEW.decided_at := NULL;
  NEW.decided_by := NULL;
  NEW.message := trim(coalesce(NEW.message, ''));

  SELECT p.is_private, p.archived_at INTO v_project
    FROM public.projects p WHERE p.id = NEW.project_id;
  IF NOT FOUND OR v_project.is_private OR v_project.archived_at IS NOT NULL THEN
    RAISE EXCEPTION 'Bu projeye katılma isteği gönderilemez' USING ERRCODE = 'P0003';
  END IF;

  IF EXISTS (SELECT 1 FROM public.project_memberships m
              WHERE m.project_id = NEW.project_id AND m.user_id = NEW.user_id) THEN
    RAISE EXCEPTION 'Zaten bu projenin üyesisiniz' USING ERRCODE = 'P0004';
  END IF;

  IF EXISTS (SELECT 1 FROM public.project_join_requests r
              WHERE r.project_id = NEW.project_id AND r.user_id = NEW.user_id
                AND r.status = 'rejected' AND r.decided_at > now() - interval '7 days') THEN
    RAISE EXCEPTION 'Reddedilen istekten sonra 7 gün beklemelisiniz' USING ERRCODE = 'P0005';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS fh_join_requests_before_insert ON public.project_join_requests;
CREATE TRIGGER fh_join_requests_before_insert
  BEFORE INSERT ON public.project_join_requests
  FOR EACH ROW EXECUTE FUNCTION public.fh_join_requests_before_insert();

ALTER TABLE public.project_join_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "fh_join_requests_select" ON public.project_join_requests;
CREATE POLICY "fh_join_requests_select"
  ON public.project_join_requests FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) OR public.is_project_owner(project_id));

DROP POLICY IF EXISTS "fh_join_requests_insert" ON public.project_join_requests;
CREATE POLICY "fh_join_requests_insert"
  ON public.project_join_requests FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

-- Güncelleme / silme yalnızca RPC ile
REVOKE ALL ON public.project_join_requests FROM anon;
REVOKE UPDATE, DELETE, TRUNCATE ON public.project_join_requests FROM authenticated;
GRANT SELECT ON public.project_join_requests TO authenticated;
GRANT INSERT (project_id, message) ON public.project_join_requests TO authenticated;

-- ------------------------------------------------------------------------------
-- 6. RPC'ler
-- ------------------------------------------------------------------------------
-- Sahip isteği kabul / reddeder. Kabulde üyelik eklenir (sınır tetikleyicide).
CREATE OR REPLACE FUNCTION public.decide_join_request(p_request_id UUID, p_accept BOOLEAN)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_req RECORD;
BEGIN
  SELECT r.* INTO v_req
    FROM public.project_join_requests r
   WHERE r.id = p_request_id
   FOR UPDATE;

  IF NOT FOUND OR NOT public.is_project_owner(v_req.project_id) THEN
    RAISE EXCEPTION 'İstek bulunamadı' USING ERRCODE = 'P0006';
  END IF;
  IF v_req.status <> 'pending' THEN
    RAISE EXCEPTION 'Bu istek zaten sonuçlanmış' USING ERRCODE = 'P0007';
  END IF;

  IF p_accept THEN
    INSERT INTO public.project_memberships (project_id, user_id, role)
    VALUES (v_req.project_id, v_req.user_id, 'member')
    ON CONFLICT (project_id, user_id) DO NOTHING;
  END IF;

  UPDATE public.project_join_requests
     SET status = CASE WHEN p_accept THEN 'accepted' ELSE 'rejected' END,
         decided_at = now(),
         decided_by = (SELECT auth.uid())
   WHERE id = p_request_id;

  RETURN CASE WHEN p_accept THEN 'accepted' ELSE 'rejected' END;
END;
$$;

REVOKE ALL ON FUNCTION public.decide_join_request(UUID, BOOLEAN) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.decide_join_request(UUID, BOOLEAN) TO authenticated;

-- İsteyen kişi bekleyen isteğini geri çeker
CREATE OR REPLACE FUNCTION public.cancel_join_request(p_request_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  UPDATE public.project_join_requests
     SET status = 'cancelled', decided_at = now(), decided_by = (SELECT auth.uid())
   WHERE id = p_request_id
     AND user_id = (SELECT auth.uid())
     AND status = 'pending';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Bekleyen istek bulunamadı' USING ERRCODE = 'P0006';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.cancel_join_request(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cancel_join_request(UUID) TO authenticated;

-- Sahip kullanıcı adıyla üye ekler (özel projede de çalışır)
CREATE OR REPLACE FUNCTION public.add_project_member(p_project_id UUID, p_username TEXT)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user UUID;
BEGIN
  IF NOT public.is_project_owner(p_project_id) THEN
    RAISE EXCEPTION 'Yalnızca proje sahibi üye ekleyebilir' USING ERRCODE = '42501';
  END IF;

  SELECT p.id INTO v_user FROM public.profiles p WHERE p.username = lower(trim(p_username));
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'Kullanıcı bulunamadı' USING ERRCODE = 'P0008';
  END IF;

  IF EXISTS (SELECT 1 FROM public.project_memberships m
              WHERE m.project_id = p_project_id AND m.user_id = v_user) THEN
    RAISE EXCEPTION 'Kullanıcı zaten üye' USING ERRCODE = 'P0004';
  END IF;

  INSERT INTO public.project_memberships (project_id, user_id, role)
  VALUES (p_project_id, v_user, 'member');

  -- Bekleyen isteği varsa kabul edilmiş say
  UPDATE public.project_join_requests
     SET status = 'accepted', decided_at = now(), decided_by = (SELECT auth.uid())
   WHERE project_id = p_project_id AND user_id = v_user AND status = 'pending';

  RETURN v_user;
END;
$$;

REVOKE ALL ON FUNCTION public.add_project_member(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.add_project_member(UUID, TEXT) TO authenticated;

-- Üye listesi: ad + rol (+ username, avatar, ünvan). E-posta dönmez.
CREATE OR REPLACE FUNCTION public.get_project_members(p_project_id UUID)
RETURNS TABLE (
  user_id    UUID,
  username   TEXT,
  full_name  TEXT,
  avatar_url TEXT,
  role       TEXT,
  title      TEXT,
  joined_at  TIMESTAMPTZ
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT m.user_id, pr.username, pr.full_name, pr.avatar_url, m.role, m.title, m.joined_at
    FROM public.project_memberships m
    JOIN public.profiles pr ON pr.id = m.user_id
   WHERE m.project_id = p_project_id
     AND public.can_view_project(p_project_id)
   ORDER BY (m.role = 'owner') DESC, m.joined_at;
$$;

REVOKE ALL ON FUNCTION public.get_project_members(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_project_members(UUID) TO authenticated;

-- Sahibin gelen kutusu: bekleyen istekler + isteyenin profili
CREATE OR REPLACE FUNCTION public.get_join_requests(p_project_id UUID)
RETURNS TABLE (
  id         UUID,
  user_id    UUID,
  username   TEXT,
  full_name  TEXT,
  avatar_url TEXT,
  message    TEXT,
  created_at TIMESTAMPTZ
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT r.id, r.user_id, pr.username, pr.full_name, pr.avatar_url, r.message, r.created_at
    FROM public.project_join_requests r
    JOIN public.profiles pr ON pr.id = r.user_id
   WHERE r.project_id = p_project_id
     AND r.status = 'pending'
     AND public.is_project_owner(p_project_id)
   ORDER BY r.created_at;
$$;

REVOKE ALL ON FUNCTION public.get_join_requests(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_join_requests(UUID) TO authenticated;

-- Detay sayfası: benim bu projedeki durumum (tek çağrı)
CREATE OR REPLACE FUNCTION public.get_project_access(p_project_id UUID)
RETURNS TABLE (
  can_view        BOOLEAN,
  my_role         TEXT,       -- 'owner' | 'member' | NULL
  request_id      UUID,       -- bekleyen isteğim
  can_request     BOOLEAN,    -- katılma isteği atabilir miyim
  retry_after     TIMESTAMPTZ, -- ret sonrası bekleme bitişi
  member_count    INT,
  pending_count   INT         -- yalnızca sahip için dolu
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  WITH me AS (SELECT (SELECT auth.uid()) AS uid),
  p AS (
    SELECT pr.id, pr.is_private, pr.archived_at
      FROM public.projects pr
     WHERE pr.id = p_project_id AND public.can_view_project(pr.id)
  ),
  mine AS (
    SELECT m.role FROM public.project_memberships m, me
     WHERE m.project_id = p_project_id AND m.user_id = me.uid
  ),
  req AS (
    SELECT r.id FROM public.project_join_requests r, me
     WHERE r.project_id = p_project_id AND r.user_id = me.uid AND r.status = 'pending'
  ),
  rej AS (
    SELECT max(r.decided_at) + interval '7 days' AS until
      FROM public.project_join_requests r, me
     WHERE r.project_id = p_project_id AND r.user_id = me.uid AND r.status = 'rejected'
  )
  SELECT
    true,
    (SELECT role FROM mine),
    (SELECT id FROM req),
    (NOT EXISTS (SELECT 1 FROM mine)
       AND NOT EXISTS (SELECT 1 FROM req)
       AND NOT p.is_private
       AND p.archived_at IS NULL
       AND coalesce((SELECT until FROM rej), '-infinity') <= now()),
    CASE WHEN (SELECT until FROM rej) > now() THEN (SELECT until FROM rej) END,
    (SELECT count(*)::INT FROM public.project_memberships m WHERE m.project_id = p.id),
    CASE WHEN (SELECT role FROM mine) = 'owner'
         THEN (SELECT count(*)::INT FROM public.project_join_requests r
                WHERE r.project_id = p.id AND r.status = 'pending')
    END
  FROM p;
$$;

REVOKE ALL ON FUNCTION public.get_project_access(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_project_access(UUID) TO authenticated;

-- Projelerim: sahibi ya da üyesi olduğum projeler + sayaçlar (tek sorgu)
CREATE OR REPLACE FUNCTION public.get_my_projects(p_include_archived BOOLEAN DEFAULT false)
RETURNS TABLE (
  id            UUID,
  title         TEXT,
  description   TEXT,
  tags          TEXT[],
  stage         TEXT,
  is_private    BOOLEAN,
  archived_at   TIMESTAMPTZ,
  created_at    TIMESTAMPTZ,
  updated_at    TIMESTAMPTZ,
  my_role       TEXT,
  owner_id      UUID,
  owner_name    TEXT,
  member_count  INT,
  task_total    INT,
  task_done     INT,
  pending_count INT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT
    p.id, p.title, p.description, p.tags, p.stage, p.is_private, p.archived_at,
    p.created_at, p.updated_at,
    m.role,
    p.user_id,
    coalesce(nullif(trim(o.full_name), ''), o.username, 'FikirHane kullanıcısı'),
    (SELECT count(*)::INT FROM public.project_memberships x WHERE x.project_id = p.id),
    tc.total, tc.done,
    CASE WHEN m.role = 'owner'
         THEN (SELECT count(*)::INT FROM public.project_join_requests r
                WHERE r.project_id = p.id AND r.status = 'pending')
         ELSE 0
    END
  FROM public.project_memberships m
  JOIN public.projects p ON p.id = m.project_id
  LEFT JOIN public.profiles o ON o.id = p.user_id
  CROSS JOIN LATERAL (
    SELECT count(*)::INT AS total,
           count(*) FILTER (WHERE t.status = 'Tamamlandı')::INT AS done
      FROM public.project_tasks t
     WHERE t.project_id = p.id
  ) tc
  WHERE m.user_id = (SELECT auth.uid())
    AND (p_include_archived OR p.archived_at IS NULL)
  ORDER BY p.updated_at DESC
  LIMIT 200;
$$;

REVOKE ALL ON FUNCTION public.get_my_projects(BOOLEAN) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_projects(BOOLEAN) TO authenticated;

-- ------------------------------------------------------------------------------
-- 7. Keşfet: arşivli projeler çıkar, aşama eklenir
-- ------------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.get_public_projects(INT, INT);
CREATE OR REPLACE FUNCTION public.get_public_projects(p_limit INT DEFAULT 60, p_offset INT DEFAULT 0)
RETURNS TABLE (
  id UUID,
  user_id UUID,
  title TEXT,
  description TEXT,
  tags TEXT[],
  status TEXT,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ,
  owner_name TEXT,
  owner_avatar TEXT,
  support_count BIGINT,
  comment_count BIGINT,
  task_total BIGINT,
  task_done BIGINT,
  has_supported BOOLEAN,
  stage TEXT,
  member_count BIGINT,
  owner_username TEXT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT
    p.id, p.user_id, p.title, p.description, p.tags, p.status, p.created_at, p.updated_at,
    coalesce(nullif(trim(pr.full_name), ''), 'FikirHane kullanıcısı'),
    pr.avatar_url,
    (SELECT count(*) FROM public.project_supports s WHERE s.project_id = p.id),
    (SELECT count(*) FROM public.project_comments c WHERE c.project_id = p.id),
    tc.total,
    tc.done,
    EXISTS (SELECT 1 FROM public.project_supports s
             WHERE s.project_id = p.id AND s.user_id = (SELECT auth.uid())),
    p.stage,
    (SELECT count(*) FROM public.project_memberships m WHERE m.project_id = p.id),
    pr.username
  FROM public.projects p
  LEFT JOIN public.profiles pr ON pr.id = p.user_id
  CROSS JOIN LATERAL (
    SELECT count(*) AS total, count(*) FILTER (WHERE t.status = 'Tamamlandı') AS done
      FROM public.project_tasks t
     WHERE t.project_id = p.id
  ) tc
  WHERE p.is_private = false
    AND p.archived_at IS NULL
    AND (SELECT auth.uid()) IS NOT NULL
  ORDER BY p.created_at DESC
  LIMIT least(greatest(coalesce(p_limit, 60), 1), 100)
  OFFSET greatest(coalesce(p_offset, 0), 0);
$$;

REVOKE ALL ON FUNCTION public.get_public_projects(INT, INT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_public_projects(INT, INT) TO authenticated;
