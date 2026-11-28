-- ==============================================================================
-- FikirHane Projeler Tablosu ve RLS Politikaları
-- Bu SQL betiğini Supabase SQL Editor üzerinden çalıştırabilirsiniz.
-- ==============================================================================

-- 1. Projects Tablosunun Oluşturulması
CREATE TABLE IF NOT EXISTS public.projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  tags TEXT[] NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'Fikir' CHECK (
    status IN ('Fikir', 'Planlama', 'Geliştiriliyor', 'Canlı', 'Donduruldu', 'İptal edildi')
  ),
  is_private BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Performans İndeksleri
CREATE INDEX IF NOT EXISTS idx_projects_user_id ON public.projects(user_id);
CREATE INDEX IF NOT EXISTS idx_projects_created_at ON public.projects(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_projects_status ON public.projects(status);

-- 3. Row Level Security (RLS) Etkinleştirme
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;

-- 4. RLS Güvenlik Politikaları (Kullanıcılar yalnızca kendi projelerine erişebilir)

-- Okuma (SELECT) Politikası
DROP POLICY IF EXISTS "Users can view own projects" ON public.projects;
CREATE POLICY "Users can view own projects"
  ON public.projects
  FOR SELECT
  USING (auth.uid() = user_id);

-- Ekleme (INSERT) Politikası
DROP POLICY IF EXISTS "Users can insert own projects" ON public.projects;
CREATE POLICY "Users can insert own projects"
  ON public.projects
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Güncelleme (UPDATE) Politikası
DROP POLICY IF EXISTS "Users can update own projects" ON public.projects;
CREATE POLICY "Users can update own projects"
  ON public.projects
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Silme (DELETE) Politikası
DROP POLICY IF EXISTS "Users can delete own projects" ON public.projects;
CREATE POLICY "Users can delete own projects"
  ON public.projects
  FOR DELETE
  USING (auth.uid() = user_id);

-- 5. Otomatik updated_at Güncelleme Tetikleyicisi
CREATE OR REPLACE FUNCTION public.handle_projects_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_projects_updated_at ON public.projects;
CREATE TRIGGER trigger_projects_updated_at
  BEFORE UPDATE ON public.projects
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_projects_updated_at();
