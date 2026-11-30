-- ==============================================================================
-- FikirHane: Panom takvimi için sprintler (F-20)
-- Önce: supabase_project_core.sql (sıra: supabase_README.md). Tekrar çalıştırılabilir.
--
-- get_my_sprints(p_from, p_to): üyesi olduğum, arşivlenmemiş projelerin
-- verilen tarih aralığıyla kesişen sprintleri (başlangıç ve bitişi olanlar).
-- Aralık en çok 120 gün; daha uzunu kırpılır.
-- ==============================================================================

DO $$
BEGIN
  IF to_regclass('public.project_memberships') IS NULL OR to_regclass('public.project_sprints') IS NULL THEN
    RAISE EXCEPTION 'Önce supabase_project_detail.sql ve supabase_project_core.sql çalıştırılmalı';
  END IF;
END $$;

DROP FUNCTION IF EXISTS public.get_my_sprints(DATE, DATE);
CREATE FUNCTION public.get_my_sprints(p_from DATE, p_to DATE)
RETURNS TABLE (
  id UUID, project_id UUID, project_title TEXT, name TEXT, goal TEXT, start_date DATE, end_date DATE
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT s.id, s.project_id, p.title, s.name, s.goal, s.start_date, s.end_date
    FROM public.project_sprints s
    JOIN public.projects p ON p.id = s.project_id
    JOIN public.project_memberships m ON m.project_id = p.id AND m.user_id = (SELECT auth.uid())
   WHERE p.archived_at IS NULL
     AND s.start_date IS NOT NULL
     AND s.end_date IS NOT NULL
     AND s.start_date <= least(p_to, p_from + 120)
     AND s.end_date >= p_from
   ORDER BY s.start_date, p.title, s.name
   LIMIT 200;
$$;
REVOKE ALL ON FUNCTION public.get_my_sprints(DATE, DATE) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_sprints(DATE, DATE) TO authenticated;
