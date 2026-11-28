-- ==============================================================================
-- FikirHane: Görevler (MVP 1 · Adım 4)
-- Önce: supabase_project_core.sql (sıra: supabase_README.md)
-- Supabase Dashboard -> SQL Editor'da çalıştırın. Tekrar çalıştırılabilir.
--
-- Kurallar (kullanıcı kararları)
--   * Görevleri ve sprintleri yalnızca proje üyeleri görür (ziyaretçi görmez).
--   * Her üye görev açar ve tüm görevleri düzenler.
--   * Atama: üye görevi yalnızca kendine alır (ya da kendi üzerinden bırakır);
--     başkasına atamayı yalnızca sahip yapar. Atanan kişi projenin üyesi olmalıdır.
--   * Silme yalnızca sahip.
--   * Üye projeden çıkınca üzerindeki görevler boşa düşer.
--   * Görev numarası (SE-12) sunucuda verilir; eşzamanlı eklemede çakışmaz.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 0. Önkoşul
-- ------------------------------------------------------------------------------
DO $$
BEGIN
  IF to_regclass('public.project_memberships') IS NULL
     OR to_regprocedure('public.is_project_member(uuid)') IS NULL THEN
    RAISE EXCEPTION 'Önce supabase_project_core.sql çalıştırılmalı'
      USING HINT = 'Sıra: _docs/supabase_README.md. Bu betik hiçbir değişiklik yapmadı.';
  END IF;
END;
$$;

-- ------------------------------------------------------------------------------
-- 1. Yeni kolonlar
-- ------------------------------------------------------------------------------
ALTER TABLE public.project_tasks ADD COLUMN IF NOT EXISTS assignee_id UUID REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE public.project_tasks ADD COLUMN IF NOT EXISTS description TEXT NOT NULL DEFAULT '';
ALTER TABLE public.project_tasks ADD COLUMN IF NOT EXISTS priority TEXT NOT NULL DEFAULT 'orta';
ALTER TABLE public.project_tasks ADD COLUMN IF NOT EXISTS due_date DATE;
ALTER TABLE public.project_tasks ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL;

-- Eski görevler: açan kişi bilinmiyor → proje sahibi
UPDATE public.project_tasks t
   SET created_by = p.user_id
  FROM public.projects p
 WHERE p.id = t.project_id AND t.created_by IS NULL;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fh_tasks_priority_check') THEN
    ALTER TABLE public.project_tasks
      ADD CONSTRAINT fh_tasks_priority_check CHECK (priority IN ('dusuk', 'orta', 'yuksek'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fh_tasks_description_len') THEN
    ALTER TABLE public.project_tasks
      ADD CONSTRAINT fh_tasks_description_len CHECK (char_length(description) <= 2000);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fh_tasks_title_len') THEN
    ALTER TABLE public.project_tasks
      ADD CONSTRAINT fh_tasks_title_len CHECK (char_length(title) <= 200) NOT VALID;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fh_tasks_area_len') THEN
    ALTER TABLE public.project_tasks
      ADD CONSTRAINT fh_tasks_area_len CHECK (char_length(area) <= 30) NOT VALID;
  END IF;
END;
$$;

-- Panom: bana atanan görevler
CREATE INDEX IF NOT EXISTS fh_tasks_assignee
  ON public.project_tasks (assignee_id, status, due_date)
  WHERE assignee_id IS NOT NULL;

-- ------------------------------------------------------------------------------
-- 2. Yazım koruması: numara, değişmez alanlar, atama kuralı
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.fh_tasks_before_write()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid      UUID := (SELECT auth.uid());
  v_is_owner BOOLEAN;
BEGIN
  IF TG_OP = 'INSERT' THEN
    -- Numara sunucuda: proje satırı kilitlenir, eşzamanlı eklemeler sıraya girer
    PERFORM 1 FROM public.projects WHERE id = NEW.project_id FOR UPDATE;
    SELECT coalesce(max(t.number), 0) + 1 INTO NEW.number
      FROM public.project_tasks t WHERE t.project_id = NEW.project_id;
    NEW.created_by := coalesce(v_uid, NEW.created_by);
    NEW.created_at := now();
  ELSE
    NEW.id := OLD.id;
    NEW.project_id := OLD.project_id;
    NEW.number := OLD.number;
    NEW.created_by := OLD.created_by;
    NEW.created_at := OLD.created_at;
  END IF;

  NEW.title := trim(NEW.title);
  NEW.description := trim(coalesce(NEW.description, ''));
  NEW.area := trim(coalesce(NEW.area, ''));

  -- Atama kuralı (SQL Editor / servis rolü: v_uid NULL → kural uygulanmaz)
  IF v_uid IS NOT NULL
     AND (TG_OP = 'INSERT' OR NEW.assignee_id IS DISTINCT FROM OLD.assignee_id) THEN
    v_is_owner := EXISTS (SELECT 1 FROM public.projects p WHERE p.id = NEW.project_id AND p.user_id = v_uid);

    IF NOT v_is_owner THEN
      IF NOT (
        NEW.assignee_id IS NULL AND (TG_OP = 'INSERT' OR OLD.assignee_id = v_uid)
        OR NEW.assignee_id = v_uid
      ) THEN
        RAISE EXCEPTION 'Görevi yalnızca kendinize atayabilirsiniz' USING ERRCODE = 'P0011';
      END IF;
    END IF;
  END IF;

  IF NEW.assignee_id IS NOT NULL
     AND (TG_OP = 'INSERT' OR NEW.assignee_id IS DISTINCT FROM OLD.assignee_id) THEN
    IF NOT EXISTS (SELECT 1 FROM public.project_memberships m
                    WHERE m.project_id = NEW.project_id AND m.user_id = NEW.assignee_id) THEN
      RAISE EXCEPTION 'Görev yalnızca proje üyesine atanabilir' USING ERRCODE = 'P0010';
    END IF;
    -- Eski arayüz için görünen ad (Adım 15'te kolon kalkar)
    SELECT coalesce(nullif(trim(pr.full_name), ''), pr.username) INTO NEW.assignee_name
      FROM public.profiles pr WHERE pr.id = NEW.assignee_id;
  ELSIF NEW.assignee_id IS NULL AND TG_OP = 'UPDATE' AND OLD.assignee_id IS NOT NULL THEN
    NEW.assignee_name := '';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS fh_tasks_before_write ON public.project_tasks;
CREATE TRIGGER fh_tasks_before_write
  BEFORE INSERT OR UPDATE ON public.project_tasks
  FOR EACH ROW EXECUTE FUNCTION public.fh_tasks_before_write();

-- Üye ayrılınca / çıkarılınca görevleri boşa düşer
CREATE OR REPLACE FUNCTION public.fh_memberships_after_delete()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  UPDATE public.project_tasks
     SET assignee_id = NULL
   WHERE project_id = OLD.project_id AND assignee_id = OLD.user_id;
  RETURN OLD;
END;
$$;

REVOKE ALL ON FUNCTION public.fh_memberships_after_delete() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS fh_memberships_after_delete ON public.project_memberships;
CREATE TRIGGER fh_memberships_after_delete
  AFTER DELETE ON public.project_memberships
  FOR EACH ROW EXECUTE FUNCTION public.fh_memberships_after_delete();

-- ------------------------------------------------------------------------------
-- 3. RLS: görevler ve sprintler yalnızca üyelere
-- ------------------------------------------------------------------------------
DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['project_tasks', 'project_sprints'] LOOP
    -- Eski okuma politikaları: sahip + herkese açık ziyaretçi
    EXECUTE format('DROP POLICY IF EXISTS "Owner can view %1$s" ON public.%1$I', t);
    EXECUTE format('DROP POLICY IF EXISTS "Viewers can read public %1$s" ON public.%1$I', t);
    EXECUTE format('DROP POLICY IF EXISTS "fh_members_read_%1$s" ON public.%1$I', t);
    EXECUTE format(
      'CREATE POLICY "fh_members_read_%1$s" ON public.%1$I FOR SELECT TO authenticated USING (public.is_project_member(project_id))', t);
  END LOOP;
END;
$$;

-- Görev ekleme / güncelleme: her üye. Silme: yalnızca sahip ("Owner can delete project_tasks" kalır).
DROP POLICY IF EXISTS "Owner can insert project_tasks" ON public.project_tasks;
DROP POLICY IF EXISTS "fh_members_insert_tasks" ON public.project_tasks;
CREATE POLICY "fh_members_insert_tasks"
  ON public.project_tasks FOR INSERT TO authenticated
  WITH CHECK (public.is_project_member(project_id));

DROP POLICY IF EXISTS "Owner can update project_tasks" ON public.project_tasks;
DROP POLICY IF EXISTS "fh_members_update_tasks" ON public.project_tasks;
CREATE POLICY "fh_members_update_tasks"
  ON public.project_tasks FOR UPDATE TO authenticated
  USING (public.is_project_member(project_id))
  WITH CHECK (public.is_project_member(project_id));

DROP POLICY IF EXISTS "Owner can delete project_tasks" ON public.project_tasks;
CREATE POLICY "Owner can delete project_tasks"
  ON public.project_tasks FOR DELETE TO authenticated
  USING (public.is_project_owner(project_id));

REVOKE ALL ON public.project_tasks FROM anon;

-- ------------------------------------------------------------------------------
-- 4. Okuma RPC'leri (tek sorgu, atanan kişinin profiliyle)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_project_tasks(p_project_id UUID)
RETURNS TABLE (
  id                UUID,
  project_id        UUID,
  sprint_id         UUID,
  number            INT,
  title             TEXT,
  description       TEXT,
  status            TEXT,
  priority          TEXT,
  area              TEXT,
  due_date          DATE,
  "position"        INT,   -- POSITION ayrılmış kelime: tırnak şart
  assignee_id       UUID,
  assignee_username TEXT,
  assignee_name     TEXT,
  assignee_avatar   TEXT,
  created_by        UUID,
  created_at        TIMESTAMPTZ,
  updated_at        TIMESTAMPTZ
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT t.id, t.project_id, t.sprint_id, t.number, t.title, t.description, t.status,
         t.priority, t.area, t.due_date, t.position,
         t.assignee_id, pr.username, coalesce(nullif(trim(pr.full_name), ''), pr.username), pr.avatar_url,
         t.created_by, t.created_at, t.updated_at
    FROM public.project_tasks t
    LEFT JOIN public.profiles pr ON pr.id = t.assignee_id
   WHERE t.project_id = p_project_id
     AND public.is_project_member(p_project_id)
   ORDER BY t.status, t.position, t.number
   LIMIT 1000;
$$;

REVOKE ALL ON FUNCTION public.get_project_tasks(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_project_tasks(UUID) TO authenticated;

-- Panom: bana atanan görevler (arşivsiz projeler). Son tarih yakın olan ve öncelikli üstte.
CREATE OR REPLACE FUNCTION public.get_my_tasks(p_include_done BOOLEAN DEFAULT false)
RETURNS TABLE (
  id            UUID,
  project_id    UUID,
  project_title TEXT,
  number        INT,
  title         TEXT,
  status        TEXT,
  priority      TEXT,
  area          TEXT,
  due_date      DATE,
  updated_at    TIMESTAMPTZ
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT t.id, t.project_id, p.title, t.number, t.title, t.status, t.priority, t.area,
         t.due_date, t.updated_at
    FROM public.project_tasks t
    JOIN public.projects p ON p.id = t.project_id
   WHERE t.assignee_id = (SELECT auth.uid())
     AND p.archived_at IS NULL
     AND (p_include_done OR t.status <> 'Tamamlandı')
     AND EXISTS (SELECT 1 FROM public.project_memberships m
                  WHERE m.project_id = t.project_id AND m.user_id = t.assignee_id)
   ORDER BY t.due_date NULLS LAST,
            CASE t.priority WHEN 'yuksek' THEN 0 WHEN 'orta' THEN 1 ELSE 2 END,
            t.updated_at DESC
   LIMIT 200;
$$;

REVOKE ALL ON FUNCTION public.get_my_tasks(BOOLEAN) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_tasks(BOOLEAN) TO authenticated;
