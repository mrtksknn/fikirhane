-- ==============================================================================
-- FikirHane: MVP 1 temizliği (Adım 15) — GERİ ALINAMAZ
-- Önce: supabase_tasks.sql (sıra: supabase_README.md). Tek işlemde çalışır;
-- hata olursa hiçbir şey değişmez.
--
-- Siler: project_components, project_members (eski isim-metni), projects.architecture_note,
--        projects.status, project_tasks.assignee_name.
-- Korur:  projects.files ve storage (MVP 3'te Dosyalar için).
-- assignee_name silinmeden önce, proje üyesinin adıyla eşleşen atamalar assignee_id'ye taşınır.
-- ==============================================================================
BEGIN;

-- 1. Eşleşen eski atamaları taşı (supabase_tasks_assignee_backfill.sql ile aynı kural)
UPDATE public.project_tasks t
   SET assignee_id = m.user_id
  FROM public.project_memberships m
  JOIN public.profiles pr ON pr.id = m.user_id
 WHERE m.project_id = t.project_id
   AND t.assignee_id IS NULL
   AND trim(t.assignee_name) <> ''
   AND lower(trim(pr.full_name)) = lower(trim(t.assignee_name));

-- 2. Görev tetikleyicisi: assignee_name olmadan
CREATE OR REPLACE FUNCTION public.fh_tasks_before_write()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_uid UUID := (SELECT auth.uid());
  v_is_owner BOOLEAN;
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM 1 FROM public.projects WHERE id = NEW.project_id FOR UPDATE;
    SELECT coalesce(max(t.number), 0) + 1 INTO NEW.number FROM public.project_tasks t WHERE t.project_id = NEW.project_id;
    NEW.created_by := coalesce(v_uid, NEW.created_by);
    NEW.created_at := now();
  ELSE
    NEW.id := OLD.id; NEW.project_id := OLD.project_id; NEW.number := OLD.number;
    NEW.created_by := OLD.created_by; NEW.created_at := OLD.created_at;
  END IF;
  NEW.title := trim(NEW.title);
  NEW.description := trim(coalesce(NEW.description, ''));
  NEW.area := trim(coalesce(NEW.area, ''));
  IF v_uid IS NOT NULL AND (TG_OP = 'INSERT' OR NEW.assignee_id IS DISTINCT FROM OLD.assignee_id) THEN
    v_is_owner := EXISTS (SELECT 1 FROM public.projects p WHERE p.id = NEW.project_id AND p.user_id = v_uid);
    IF NOT v_is_owner AND NOT (
      NEW.assignee_id IS NULL AND (TG_OP = 'INSERT' OR OLD.assignee_id = v_uid) OR NEW.assignee_id = v_uid
    ) THEN
      RAISE EXCEPTION 'Görevi yalnızca kendinize atayabilirsiniz' USING ERRCODE = 'P0011';
    END IF;
  END IF;
  IF NEW.assignee_id IS NOT NULL AND (TG_OP = 'INSERT' OR NEW.assignee_id IS DISTINCT FROM OLD.assignee_id)
     AND NOT EXISTS (SELECT 1 FROM public.project_memberships m WHERE m.project_id = NEW.project_id AND m.user_id = NEW.assignee_id) THEN
    RAISE EXCEPTION 'Görev yalnızca proje üyesine atanabilir' USING ERRCODE = 'P0010';
  END IF;
  RETURN NEW;
END;
$$;
ALTER TABLE public.project_tasks DROP COLUMN IF EXISTS assignee_name;

-- 3. Proje tetikleyicisi: status eşlemesi olmadan
CREATE OR REPLACE FUNCTION public.fh_projects_before_write()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    NEW.user_id := OLD.user_id;
    NEW.created_at := OLD.created_at;
  END IF;
  NEW.title := trim(NEW.title);
  RETURN NEW;
END;
$$;

-- 4. Keşfet: status sütunu olmadan
DROP FUNCTION IF EXISTS public.get_public_projects(INT, INT);
CREATE FUNCTION public.get_public_projects(p_limit INT DEFAULT 60, p_offset INT DEFAULT 0)
RETURNS TABLE (
  id UUID, user_id UUID, title TEXT, description TEXT, tags TEXT[],
  created_at TIMESTAMPTZ, updated_at TIMESTAMPTZ, owner_name TEXT, owner_avatar TEXT,
  support_count BIGINT, comment_count BIGINT, task_total BIGINT, task_done BIGINT,
  has_supported BOOLEAN, stage TEXT, member_count BIGINT, owner_username TEXT
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT p.id, p.user_id, p.title, p.description, p.tags, p.created_at, p.updated_at,
         coalesce(nullif(trim(pr.full_name), ''), 'FikirHane kullanıcısı'), pr.avatar_url,
         (SELECT count(*) FROM public.project_supports s WHERE s.project_id = p.id),
         (SELECT count(*) FROM public.project_comments c WHERE c.project_id = p.id),
         tc.total, tc.done,
         EXISTS (SELECT 1 FROM public.project_supports s WHERE s.project_id = p.id AND s.user_id = (SELECT auth.uid())),
         p.stage,
         (SELECT count(*) FROM public.project_memberships m WHERE m.project_id = p.id),
         pr.username
    FROM public.projects p
    LEFT JOIN public.profiles pr ON pr.id = p.user_id
    CROSS JOIN LATERAL (
      SELECT count(*) AS total, count(*) FILTER (WHERE t.status = 'Tamamlandı') AS done
        FROM public.project_tasks t WHERE t.project_id = p.id
    ) tc
   WHERE p.is_private = false AND p.archived_at IS NULL AND (SELECT auth.uid()) IS NOT NULL
   ORDER BY p.created_at DESC
   LIMIT least(greatest(coalesce(p_limit, 60), 1), 100)
  OFFSET greatest(coalesce(p_offset, 0), 0);
$$;
REVOKE ALL ON FUNCTION public.get_public_projects(INT, INT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_public_projects(INT, INT) TO authenticated;

ALTER TABLE public.projects DROP COLUMN IF EXISTS status;

-- 5. Mimari ve eski üyeler
DROP TABLE IF EXISTS public.project_components CASCADE;
DROP TABLE IF EXISTS public.project_members CASCADE;
ALTER TABLE public.projects DROP COLUMN IF EXISTS architecture_note;

COMMIT;
