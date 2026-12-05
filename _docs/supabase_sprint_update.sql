-- FikirHane — Sprint güncelleme (15)
-- Sprint adı, hedefi ve tarihlerini yalnızca proje sahibi değiştirebilir. Tekrar çalıştırılabilir.

DROP POLICY IF EXISTS "Owner can update project_sprints" ON public.project_sprints;
DROP POLICY IF EXISTS "fh_owner_update_sprints" ON public.project_sprints;
CREATE POLICY "fh_owner_update_sprints"
  ON public.project_sprints FOR UPDATE TO authenticated
  USING (public.is_project_owner(project_id))
  WITH CHECK (public.is_project_owner(project_id));
