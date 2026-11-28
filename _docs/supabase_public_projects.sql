-- ==============================================================================
-- UYARI: supabase_project_core.sql çalıştırıldıktan SONRA bu betiği tekrar
-- çalıştırmayın. can_view_project ve get_public_projects'i eski (üyeliksiz)
-- sürüme döndürür. Yanlışlıkla çalıştırırsanız supabase_project_core.sql'i
-- tekrar çalıştırmanız yeterli. Sıra: _docs/supabase_README.md
-- ==============================================================================
-- FikirHane: Herkese açık projeler, destekler ve yorumlar
-- Önce supabase_projects.sql, supabase_storage.sql ve supabase_project_detail.sql
-- çalıştırılmış olmalıdır. Supabase Dashboard -> SQL Editor'da çalıştırın.
-- Betik tekrar çalıştırılabilir (idempotent).
--
-- Erişim kuralları
--   * Herkese açık proje (is_private = false): oturum açmış her kullanıcı
--     projeyi ve alt tablolarını (üyeler, mimari, sprintler, görevler) OKUYABİLİR.
--     Yazma yetkisi değişmez: yalnızca proje sahibi.
--   * Özel proje: yalnızca sahibi görür (mevcut politikalar).
--   * Misafir (anon) hiçbir projeyi göremez.
--   * Destek: kullanıcı başına proje başına bir kez; yalnızca kendi desteğini
--     ekler/geri alır. Güncelleme yok.
--   * Yorum: görebildiği projeye yorum yazabilir; yorumu yazanı ya da proje
--     sahibi silebilir. Düzenleme yok.
--   * profiles tablosu (e-posta içerir) başkalarına AÇILMAZ. Ad ve avatar
--     yalnızca aşağıdaki SECURITY DEFINER fonksiyonlarla, gereken kadar döner.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 0. Yardımcı: oturumdaki kullanıcı bu projeyi görebilir mi?
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.can_view_project(p_project_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.projects p
    WHERE p.id = p_project_id
      AND (p.user_id = auth.uid() OR p.is_private = false)
  );
$$;

REVOKE ALL ON FUNCTION public.can_view_project(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_view_project(UUID) TO authenticated;

-- Keşfet listesi için: yalnızca herkese açık projeler, en yeniler önce
CREATE INDEX IF NOT EXISTS idx_projects_public_created
  ON public.projects(created_at DESC)
  WHERE is_private = false;

-- ------------------------------------------------------------------------------
-- 1. projects: herkese açık projeleri okuma
--    (mevcut "Users can view own projects" politikasıyla VEYA'lanır)
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Authenticated can view public projects" ON public.projects;
CREATE POLICY "Authenticated can view public projects"
  ON public.projects
  FOR SELECT
  TO authenticated
  USING (is_private = false);

-- ------------------------------------------------------------------------------
-- 2. Detay alt tabloları: herkese açık projelerde salt okuma
--    INSERT / UPDATE / DELETE politikaları değişmez (yalnızca sahip).
-- ------------------------------------------------------------------------------
DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['project_members', 'project_components', 'project_sprints', 'project_tasks']
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS "Viewers can read public %1$s" ON public.%1$I', t);
    EXECUTE format(
      'CREATE POLICY "Viewers can read public %1$s" ON public.%1$I FOR SELECT TO authenticated USING (public.can_view_project(project_id))', t);
  END LOOP;
END $$;

-- ------------------------------------------------------------------------------
-- 3. project_supports — destekler
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.project_supports (
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (project_id, user_id)
);
-- "Desteklediklerim" sorguları için (PK zaten project_id ile başlıyor)
CREATE INDEX IF NOT EXISTS idx_project_supports_user ON public.project_supports(user_id);

ALTER TABLE public.project_supports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Viewers can read supports" ON public.project_supports;
CREATE POLICY "Viewers can read supports"
  ON public.project_supports
  FOR SELECT
  TO authenticated
  USING (public.can_view_project(project_id));

DROP POLICY IF EXISTS "Users can support visible projects" ON public.project_supports;
CREATE POLICY "Users can support visible projects"
  ON public.project_supports
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid() AND public.can_view_project(project_id));

DROP POLICY IF EXISTS "Users can remove own support" ON public.project_supports;
CREATE POLICY "Users can remove own support"
  ON public.project_supports
  FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- ------------------------------------------------------------------------------
-- 4. project_comments — yorumlar
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.project_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  -- Yazıldığı andaki ad / avatar (tetikleyici doldurur; istemci değeri yok sayılır)
  author_name TEXT NOT NULL DEFAULT '',
  author_avatar TEXT,
  body TEXT NOT NULL CHECK (char_length(trim(body)) BETWEEN 1 AND 2000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_project_comments_project ON public.project_comments(project_id, created_at);

-- Yazar bilgisini sunucu belirler: user_id oturumdaki kullanıcıdır, ad profilden gelir
CREATE OR REPLACE FUNCTION public.handle_project_comment_author()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_name TEXT;
  v_avatar TEXT;
BEGIN
  NEW.user_id := auth.uid();
  NEW.body := trim(NEW.body);
  NEW.created_at := now();

  SELECT NULLIF(trim(pr.full_name), ''), pr.avatar_url
    INTO v_name, v_avatar
    FROM public.profiles pr
   WHERE pr.id = NEW.user_id;

  NEW.author_name := COALESCE(v_name, 'FikirHane kullanıcısı');
  NEW.author_avatar := v_avatar;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_project_comments_author ON public.project_comments;
CREATE TRIGGER trigger_project_comments_author
  BEFORE INSERT ON public.project_comments
  FOR EACH ROW EXECUTE FUNCTION public.handle_project_comment_author();

ALTER TABLE public.project_comments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Viewers can read comments" ON public.project_comments;
CREATE POLICY "Viewers can read comments"
  ON public.project_comments
  FOR SELECT
  TO authenticated
  USING (public.can_view_project(project_id));

DROP POLICY IF EXISTS "Users can comment on visible projects" ON public.project_comments;
CREATE POLICY "Users can comment on visible projects"
  ON public.project_comments
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid() AND public.can_view_project(project_id));

DROP POLICY IF EXISTS "Author or project owner can delete comments" ON public.project_comments;
CREATE POLICY "Author or project owner can delete comments"
  ON public.project_comments
  FOR DELETE
  TO authenticated
  USING (user_id = auth.uid() OR public.is_project_owner(project_id));

-- ------------------------------------------------------------------------------
-- 5. Keşfet listesi: tek sorguda proje + sahip adı + sayaçlar
--    (N+1 yok: sayılar alt sorgularla tek turda gelir)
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
  has_supported BOOLEAN
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    p.id, p.user_id, p.title, p.description, p.tags, p.status, p.created_at, p.updated_at,
    COALESCE(NULLIF(trim(pr.full_name), ''), 'FikirHane kullanıcısı') AS owner_name,
    pr.avatar_url AS owner_avatar,
    (SELECT count(*) FROM public.project_supports s WHERE s.project_id = p.id) AS support_count,
    (SELECT count(*) FROM public.project_comments c WHERE c.project_id = p.id) AS comment_count,
    tc.total AS task_total,
    tc.done AS task_done,
    EXISTS (
      SELECT 1 FROM public.project_supports s WHERE s.project_id = p.id AND s.user_id = auth.uid()
    ) AS has_supported
  FROM public.projects p
  LEFT JOIN public.profiles pr ON pr.id = p.user_id
  -- Görev sayıları tek taramada (idx_project_tasks_project(project_id, status, …))
  CROSS JOIN LATERAL (
    SELECT count(*) AS total, count(*) FILTER (WHERE t.status = 'Tamamlandı') AS done
    FROM public.project_tasks t
    WHERE t.project_id = p.id
  ) tc
  WHERE p.is_private = false
    AND auth.uid() IS NOT NULL
  ORDER BY p.created_at DESC
  LIMIT LEAST(GREATEST(COALESCE(p_limit, 60), 1), 100)
  OFFSET GREATEST(COALESCE(p_offset, 0), 0);
$$;

REVOKE ALL ON FUNCTION public.get_public_projects(INT, INT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_public_projects(INT, INT) TO authenticated;

-- ------------------------------------------------------------------------------
-- 6. Detay sayfası: proje sahibinin adı ve destek durumu (tek çağrı)
--    Yalnızca görülebilen projeler için döner; e-posta asla dönmez.
-- ------------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.get_project_social(UUID);
CREATE OR REPLACE FUNCTION public.get_project_social(p_project_id UUID)
RETURNS TABLE (
  owner_name TEXT,
  owner_avatar TEXT,
  support_count BIGINT,
  has_supported BOOLEAN
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    COALESCE(NULLIF(trim(pr.full_name), ''), 'FikirHane kullanıcısı'),
    pr.avatar_url,
    (SELECT count(*) FROM public.project_supports s WHERE s.project_id = p.id),
    EXISTS (SELECT 1 FROM public.project_supports s WHERE s.project_id = p.id AND s.user_id = auth.uid())
  FROM public.projects p
  LEFT JOIN public.profiles pr ON pr.id = p.user_id
  WHERE p.id = p_project_id
    AND public.can_view_project(p.id);
$$;

REVOKE ALL ON FUNCTION public.get_project_social(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_project_social(UUID) TO authenticated;
