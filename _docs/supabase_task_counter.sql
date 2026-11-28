-- ==============================================================================
-- FikirHane: görev numarası sayacı (F-18)
-- Önce: supabase_cleanup_mvp1.sql (sıra: supabase_README.md). Tekrar çalıştırılabilir.
--
-- Sorun: numara "en büyük + 1" idi; son görev silinince numarası yeniden veriliyordu.
-- Çözüm: proje başına sayaç. Numara hiçbir zaman geri kullanılmaz.
-- Sayaç tablosuna kullanıcılar erişemez (RLS açık, politika yok); yalnızca tetikleyici yazar.
-- ==============================================================================

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns
              WHERE table_schema = 'public' AND table_name = 'project_tasks' AND column_name = 'assignee_name') THEN
    RAISE EXCEPTION 'Önce supabase_cleanup_mvp1.sql çalıştırılmalı';
  END IF;
END $$;

BEGIN;

CREATE TABLE IF NOT EXISTS public.project_task_counters (
  project_id  UUID PRIMARY KEY REFERENCES public.projects(id) ON DELETE CASCADE,
  last_number INT NOT NULL DEFAULT 0 CHECK (last_number >= 0)
);
ALTER TABLE public.project_task_counters ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.project_task_counters FROM PUBLIC, anon, authenticated;

-- Başlangıç: her projede bugünkü en büyük numara (sayaç geriye gitmez)
INSERT INTO public.project_task_counters (project_id, last_number)
SELECT t.project_id, max(t.number) FROM public.project_tasks t GROUP BY t.project_id
ON CONFLICT (project_id) DO UPDATE
  SET last_number = greatest(public.project_task_counters.last_number, EXCLUDED.last_number);

-- Görev tetikleyicisi: numara sayaçtan (satır kilidiyle, eşzamanlı eklemede çakışmaz)
CREATE OR REPLACE FUNCTION public.fh_tasks_before_write()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_uid UUID := (SELECT auth.uid());
  v_is_owner BOOLEAN;
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.project_task_counters AS c (project_id, last_number)
    VALUES (NEW.project_id, 1)
    ON CONFLICT (project_id) DO UPDATE SET last_number = c.last_number + 1
    RETURNING c.last_number INTO NEW.number;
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

COMMIT;
