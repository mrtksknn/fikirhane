-- ==============================================================================
-- FikirHane Proje Detayı: Özet alanları, Üyeler, Yazılım Mimarisi, Sprintler, Görevler
-- Önce supabase_projects.sql ve supabase_storage.sql çalıştırılmış olmalıdır.
-- Supabase Dashboard -> SQL Editor alanında çalıştırabilirsiniz.
--
-- Erişim kuralı (tüm alt tablolar): bir satırı yalnızca bağlı olduğu projenin
-- sahibi (projects.user_id = auth.uid()) okuyabilir, ekleyebilir, güncelleyebilir
-- ve silebilir. Proje silinince tüm alt kayıtlar da silinir (ON DELETE CASCADE).
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 0. Ortak yardımcılar
-- ------------------------------------------------------------------------------

-- Projenin sahibi oturumdaki kullanıcı mı? (RLS politikalarında kullanılır)
CREATE OR REPLACE FUNCTION public.is_project_owner(p_project_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.projects p
    WHERE p.id = p_project_id AND p.user_id = auth.uid()
  );
$$;

-- updated_at alanını güncel tutan genel tetikleyici fonksiyonu
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ------------------------------------------------------------------------------
-- 1. projects tablosuna özet alanları
-- ------------------------------------------------------------------------------
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS success_metric TEXT NOT NULL DEFAULT '';
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS first_goal TEXT NOT NULL DEFAULT '';
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS target_release DATE;
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS repo_url TEXT NOT NULL DEFAULT '';
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS architecture_note TEXT NOT NULL DEFAULT '';

-- ------------------------------------------------------------------------------
-- 2. project_members — projeye katkıda bulunanlar
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.project_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(trim(name)) > 0),
  role TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_project_members_project ON public.project_members(project_id);

-- ------------------------------------------------------------------------------
-- 3. project_components — yazılım mimarisi bileşenleri
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.project_components (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(trim(name)) > 0),
  kind TEXT NOT NULL DEFAULT 'Servis' CHECK (
    kind IN ('İstemci', 'Servis', 'Veri', 'Altyapı', 'Entegrasyon')
  ),
  tech TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  owner_name TEXT NOT NULL DEFAULT '',
  position INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_project_components_project ON public.project_components(project_id, position);

DROP TRIGGER IF EXISTS trigger_project_components_updated_at ON public.project_components;
CREATE TRIGGER trigger_project_components_updated_at
  BEFORE UPDATE ON public.project_components
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ------------------------------------------------------------------------------
-- 4. project_sprints — geliştirme döngüleri
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.project_sprints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(trim(name)) > 0),
  goal TEXT NOT NULL DEFAULT '',
  start_date DATE,
  end_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (end_date IS NULL OR start_date IS NULL OR end_date >= start_date)
);
CREATE INDEX IF NOT EXISTS idx_project_sprints_project ON public.project_sprints(project_id, start_date);

-- ------------------------------------------------------------------------------
-- 5. project_tasks — görev panosu
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.project_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  sprint_id UUID REFERENCES public.project_sprints(id) ON DELETE SET NULL,
  number INT NOT NULL,                      -- proje içi sıra no: "SE-12" → 12
  title TEXT NOT NULL CHECK (char_length(trim(title)) > 0),
  status TEXT NOT NULL DEFAULT 'Yapılacak' CHECK (
    status IN ('Yapılacak', 'Devam ediyor', 'İncelemede', 'Tamamlandı')
  ),
  area TEXT NOT NULL DEFAULT '',            -- Backend, Frontend, Tasarım...
  assignee_name TEXT NOT NULL DEFAULT '',
  position INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (project_id, number)
);
CREATE INDEX IF NOT EXISTS idx_project_tasks_project ON public.project_tasks(project_id, status, position);
CREATE INDEX IF NOT EXISTS idx_project_tasks_sprint ON public.project_tasks(sprint_id);

DROP TRIGGER IF EXISTS trigger_project_tasks_updated_at ON public.project_tasks;
CREATE TRIGGER trigger_project_tasks_updated_at
  BEFORE UPDATE ON public.project_tasks
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ------------------------------------------------------------------------------
-- 6. Row Level Security — dört alt tablo için aynı kural seti
-- ------------------------------------------------------------------------------
DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['project_members', 'project_components', 'project_sprints', 'project_tasks']
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);

    EXECUTE format('DROP POLICY IF EXISTS "Owner can view %1$s" ON public.%1$I', t);
    EXECUTE format(
      'CREATE POLICY "Owner can view %1$s" ON public.%1$I FOR SELECT USING (public.is_project_owner(project_id))', t);

    EXECUTE format('DROP POLICY IF EXISTS "Owner can insert %1$s" ON public.%1$I', t);
    EXECUTE format(
      'CREATE POLICY "Owner can insert %1$s" ON public.%1$I FOR INSERT WITH CHECK (public.is_project_owner(project_id))', t);

    EXECUTE format('DROP POLICY IF EXISTS "Owner can update %1$s" ON public.%1$I', t);
    EXECUTE format(
      'CREATE POLICY "Owner can update %1$s" ON public.%1$I FOR UPDATE USING (public.is_project_owner(project_id)) WITH CHECK (public.is_project_owner(project_id))', t);

    EXECUTE format('DROP POLICY IF EXISTS "Owner can delete %1$s" ON public.%1$I', t);
    EXECUTE format(
      'CREATE POLICY "Owner can delete %1$s" ON public.%1$I FOR DELETE USING (public.is_project_owner(project_id))', t);
  END LOOP;
END $$;

-- Görev bir sprinte bağlanıyorsa, sprint aynı projeye ait olmalı
CREATE OR REPLACE FUNCTION public.check_task_sprint_project()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.sprint_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.project_sprints s
    WHERE s.id = NEW.sprint_id AND s.project_id = NEW.project_id
  ) THEN
    RAISE EXCEPTION 'Sprint bu projeye ait değil';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_project_tasks_sprint_check ON public.project_tasks;
CREATE TRIGGER trigger_project_tasks_sprint_check
  BEFORE INSERT OR UPDATE OF sprint_id ON public.project_tasks
  FOR EACH ROW EXECUTE FUNCTION public.check_task_sprint_project();
