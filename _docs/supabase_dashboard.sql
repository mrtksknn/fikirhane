-- ==============================================================================
-- FikirHane: Panom — aktif sprint ilerlemesi (F-48)
-- Önce: supabase_calendar.sql (sıra: supabase_README.md). Tekrar çalıştırılabilir.
--
-- get_my_active_sprints(p_today): üyesi olduğum, arşivlenmemiş projelerde bugünü
-- kapsayan sprintler; görev sayıları (toplam, biten) ve bana atanan açık görev sayısı.
-- p_today istemcinin yerel tarihidir (sunucu UTC'de; gece yarısı kaymasın diye).
-- ==============================================================================

DO $$
BEGIN
  IF to_regclass('public.project_memberships') IS NULL OR to_regclass('public.project_sprints') IS NULL THEN
    RAISE EXCEPTION 'Önce supabase_project_detail.sql ve supabase_project_core.sql çalıştırılmalı';
  END IF;
END $$;

DROP FUNCTION IF EXISTS public.get_my_active_sprints(DATE);
CREATE FUNCTION public.get_my_active_sprints(p_today DATE)
RETURNS TABLE (
  id UUID, project_id UUID, project_title TEXT, name TEXT, goal TEXT,
  start_date DATE, end_date DATE, task_total BIGINT, task_done BIGINT, my_open BIGINT
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT s.id, s.project_id, p.title, s.name, s.goal, s.start_date, s.end_date,
         count(t.id),
         count(t.id) FILTER (WHERE t.status = 'Tamamlandı'),
         count(t.id) FILTER (WHERE t.status <> 'Tamamlandı' AND t.assignee_id = (SELECT auth.uid()))
    FROM public.project_sprints s
    JOIN public.projects p ON p.id = s.project_id
    JOIN public.project_memberships m ON m.project_id = p.id AND m.user_id = (SELECT auth.uid())
    LEFT JOIN public.project_tasks t ON t.sprint_id = s.id
   WHERE p.archived_at IS NULL
     AND s.start_date IS NOT NULL AND s.end_date IS NOT NULL
     AND p_today BETWEEN s.start_date - 3 AND s.end_date   -- 3 gün içinde başlayacaklar da görünür
   GROUP BY s.id, p.title
   ORDER BY s.end_date, p.title, s.name
   LIMIT 20;
$$;
REVOKE ALL ON FUNCTION public.get_my_active_sprints(DATE) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_active_sprints(DATE) TO authenticated;
