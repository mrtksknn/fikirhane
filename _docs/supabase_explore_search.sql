-- ==============================================================================
-- FikirHane: Keşfet arama / süzgeç / sıralama sunucuda (F-17)
-- Önce: supabase_cleanup_mvp1.sql (sıra: supabase_README.md). Tekrar çalıştırılabilir.
--
-- search_public_projects        → sayfalı liste (arama + aşama + sıralama)
-- get_public_project_stage_counts → aşama sekmelerindeki sayılar (aynı arama ile)
-- Arama alanları: proje adı, etiketler, sahibin adı ve kullanıcı adı.
-- Türkçe harfler sadeleştirilerek karşılaştırılır (ı/İ/i, ş/s, ğ/g, ü/u, ö/o, ç/c).
-- ==============================================================================

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns
                  WHERE table_schema = 'public' AND table_name = 'projects' AND column_name = 'stage') THEN
    RAISE EXCEPTION 'Önce supabase_project_core.sql çalıştırılmalı (projects.stage yok)';
  END IF;
  IF to_regclass('public.project_supports') IS NULL OR to_regclass('public.project_comments') IS NULL THEN
    RAISE EXCEPTION 'Önce supabase_public_projects.sql çalıştırılmalı';
  END IF;
END $$;

-- Arama için metni sadeleştir: küçük harf + Türkçe harfleri Latin karşılığına
CREATE OR REPLACE FUNCTION public.fh_search_norm(p TEXT)
RETURNS TEXT LANGUAGE sql IMMUTABLE PARALLEL SAFE SET search_path = '' AS $$
  SELECT lower(translate(coalesce(p, ''), 'İIıŞşĞğÜüÖöÇç', 'iiissgguuoocc'));
$$;

-- Kullanıcı metnini LIKE desenine çevir (%, _ ve \ düz karakter sayılır). Boş → NULL.
CREATE OR REPLACE FUNCTION public.fh_search_pattern(p TEXT)
RETURNS TEXT LANGUAGE sql IMMUTABLE PARALLEL SAFE SET search_path = '' AS $$
  SELECT CASE WHEN q = '' THEN NULL
              ELSE '%' || replace(replace(replace(q, '\', '\\'), '%', '\%'), '_', '\_') || '%' END
    FROM (SELECT public.fh_search_norm(left(trim(coalesce(p, '')), 100)) AS q) s;
$$;

-- Aramaya uyan, herkese açık, arşivlenmemiş projeler (aşama süzgeci yok).
-- Yalnızca aşağıdaki SECURITY DEFINER fonksiyonlarından çağrılır; doğrudan çağrılamaz.
CREATE OR REPLACE FUNCTION public.fh_public_projects_matching(p_pattern TEXT)
RETURNS SETOF public.projects LANGUAGE sql STABLE SET search_path = '' AS $$
  SELECT p.*
    FROM public.projects p
    LEFT JOIN public.profiles pr ON pr.id = p.user_id
   WHERE p.is_private = false
     AND p.archived_at IS NULL
     AND (
       p_pattern IS NULL
       OR public.fh_search_norm(p.title) LIKE p_pattern ESCAPE '\'
       OR public.fh_search_norm(pr.full_name) LIKE p_pattern ESCAPE '\'
       OR public.fh_search_norm(pr.username) LIKE p_pattern ESCAPE '\'
       OR EXISTS (SELECT 1 FROM unnest(p.tags) tg WHERE public.fh_search_norm(tg) LIKE p_pattern ESCAPE '\')
     );
$$;
REVOKE ALL ON FUNCTION public.fh_public_projects_matching(TEXT) FROM PUBLIC, anon, authenticated;

DROP FUNCTION IF EXISTS public.search_public_projects(TEXT, TEXT, TEXT, INT, INT);
CREATE FUNCTION public.search_public_projects(
  p_query  TEXT DEFAULT '',
  p_stage  TEXT DEFAULT NULL,
  p_sort   TEXT DEFAULT 'newest',
  p_limit  INT  DEFAULT 30,
  p_offset INT  DEFAULT 0
)
RETURNS TABLE (
  id UUID, user_id UUID, title TEXT, description TEXT, tags TEXT[],
  created_at TIMESTAMPTZ, updated_at TIMESTAMPTZ, owner_name TEXT, owner_avatar TEXT,
  support_count BIGINT, comment_count BIGINT, task_total BIGINT, task_done BIGINT,
  has_supported BOOLEAN, stage TEXT, member_count BIGINT, owner_username TEXT
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  WITH base AS (
    SELECT p.*
      FROM public.fh_public_projects_matching(public.fh_search_pattern(p_query)) p
     WHERE (SELECT auth.uid()) IS NOT NULL
       AND (p_stage IS NULL OR p_stage NOT IN ('planlama', 'aktif', 'tamam', 'askida') OR p.stage = p_stage)
  ),
  listed AS (
    SELECT b.id, b.user_id, b.title, b.description, b.tags, b.created_at, b.updated_at,
           coalesce(nullif(trim(pr.full_name), ''), 'FikirHane kullanıcısı') AS owner_name,
           pr.avatar_url AS owner_avatar,
           (SELECT count(*) FROM public.project_supports s WHERE s.project_id = b.id) AS support_count,
           (SELECT count(*) FROM public.project_comments c WHERE c.project_id = b.id) AS comment_count,
           tc.total AS task_total, tc.done AS task_done,
           EXISTS (SELECT 1 FROM public.project_supports s WHERE s.project_id = b.id AND s.user_id = (SELECT auth.uid())) AS has_supported,
           b.stage,
           (SELECT count(*) FROM public.project_memberships m WHERE m.project_id = b.id) AS member_count,
           pr.username AS owner_username
      FROM base b
      LEFT JOIN public.profiles pr ON pr.id = b.user_id
      CROSS JOIN LATERAL (
        SELECT count(*) AS total, count(*) FILTER (WHERE t.status = 'Tamamlandı') AS done
          FROM public.project_tasks t WHERE t.project_id = b.id
      ) tc
  )
  SELECT r.* FROM listed r
   ORDER BY
     CASE WHEN p_sort = 'liked'     THEN r.support_count END DESC NULLS LAST,
     CASE WHEN p_sort = 'discussed' THEN r.comment_count END DESC NULLS LAST,
     r.created_at DESC,
     r.id DESC                                    -- sayfalar arası kararlı sıra
   LIMIT least(greatest(coalesce(p_limit, 30), 1), 100)
  OFFSET greatest(coalesce(p_offset, 0), 0);
$$;
REVOKE ALL ON FUNCTION public.search_public_projects(TEXT, TEXT, TEXT, INT, INT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.search_public_projects(TEXT, TEXT, TEXT, INT, INT) TO authenticated;

DROP FUNCTION IF EXISTS public.get_public_project_stage_counts(TEXT);
CREATE FUNCTION public.get_public_project_stage_counts(p_query TEXT DEFAULT '')
RETURNS TABLE (stage TEXT, total BIGINT)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT p.stage, count(*)
    FROM public.fh_public_projects_matching(public.fh_search_pattern(p_query)) p
   WHERE (SELECT auth.uid()) IS NOT NULL
   GROUP BY p.stage;
$$;
REVOKE ALL ON FUNCTION public.get_public_project_stage_counts(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_public_project_stage_counts(TEXT) TO authenticated;
