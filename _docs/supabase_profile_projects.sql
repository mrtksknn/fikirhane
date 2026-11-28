-- ==============================================================================
-- FikirHane: Profil sayfası projeleri (MVP 1 · Adım 8)
-- Önce: supabase_project_core.sql (sıra: supabase_README.md)
-- Supabase Dashboard -> SQL Editor'da çalıştırın. Tekrar çalıştırılabilir.
--
-- Bir kullanıcının sahibi ya da üyesi olduğu projeler, rolüyle.
--   * Yalnızca herkese açık ve arşivsiz projeler döner — kendi profilinde bile.
--     (Özel projeler Projelerim sayfasında; profil herkese görünen vitrindir.)
--   * Giriş şart; e-posta dönmez.
-- ==============================================================================

DO $$
BEGIN
  IF to_regclass('public.project_memberships') IS NULL THEN
    RAISE EXCEPTION 'Önce supabase_project_core.sql çalıştırılmalı'
      USING HINT = 'Sıra: _docs/supabase_README.md. Bu betik hiçbir değişiklik yapmadı.';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_user_public_projects(p_user_id UUID)
RETURNS TABLE (
  id           UUID,
  title        TEXT,
  description  TEXT,
  tags         TEXT[],
  stage        TEXT,
  role         TEXT,
  member_count INT,
  updated_at   TIMESTAMPTZ
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT p.id, p.title, p.description, p.tags, p.stage, m.role,
         (SELECT count(*)::INT FROM public.project_memberships x WHERE x.project_id = p.id),
         p.updated_at
    FROM public.project_memberships m
    JOIN public.projects p ON p.id = m.project_id
   WHERE m.user_id = p_user_id
     AND p.is_private = false
     AND p.archived_at IS NULL
     AND (SELECT auth.uid()) IS NOT NULL
   ORDER BY (m.role = 'owner') DESC, p.updated_at DESC
   LIMIT 100;
$$;

REVOKE ALL ON FUNCTION public.get_user_public_projects(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_user_public_projects(UUID) TO authenticated;
