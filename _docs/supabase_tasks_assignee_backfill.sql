-- ==============================================================================
-- İSTEĞE BAĞLI · Eski görevlerin atanan kişisini yeni alana taşır (Adım 11)
-- Önce: supabase_tasks.sql
--
-- Eski panoda atanan kişi yalnızca bir isim metniydi (assignee_name). Yeni pano
-- gerçek üyeye bağlı assignee_id'yi okur; bu yüzden eski görevler "Atanmadı" görünür.
-- Bu betik, isim metni projenin bir ÜYESİNİN adıyla (büyük/küçük harf ve boşluk
-- farkı gözetmeden) birebir eşleşen görevlerde assignee_id'yi doldurur.
-- Eşleşmeyenler (ör. üye olmayan biri) değişmez; onları panodan elle atayabilirsin.
--
-- 1) Önce yalnızca ÖNİZLEME sorgusunu çalıştır, sonucu kontrol et.
-- 2) Uygunsa GÜNCELLEME bloğunu çalıştır. Tekrar çalıştırmak zararsızdır.
-- ==============================================================================

-- 1) ÖNİZLEME: hangi görev kime atanacak?
SELECT p.title AS proje, t.number, t.title AS gorev, t.assignee_name AS eski_ad,
       pr.username AS atanacak
  FROM public.project_tasks t
  JOIN public.projects p ON p.id = t.project_id
  JOIN public.project_memberships m ON m.project_id = t.project_id
  JOIN public.profiles pr ON pr.id = m.user_id
 WHERE t.assignee_id IS NULL
   AND trim(t.assignee_name) <> ''
   AND lower(trim(pr.full_name)) = lower(trim(t.assignee_name))
 ORDER BY p.title, t.number;

-- Eşleşmeyen eski adlar (bilgi için)
SELECT p.title AS proje, t.assignee_name AS eslesmeyen_ad, count(*) AS gorev_sayisi
  FROM public.project_tasks t
  JOIN public.projects p ON p.id = t.project_id
 WHERE t.assignee_id IS NULL AND trim(t.assignee_name) <> ''
   AND NOT EXISTS (
     SELECT 1 FROM public.project_memberships m JOIN public.profiles pr ON pr.id = m.user_id
      WHERE m.project_id = t.project_id AND lower(trim(pr.full_name)) = lower(trim(t.assignee_name)))
 GROUP BY p.title, t.assignee_name;

-- 2) GÜNCELLEME (önizlemeyi onayladıktan sonra)
-- UPDATE public.project_tasks t
--    SET assignee_id = m.user_id
--   FROM public.project_memberships m
--   JOIN public.profiles pr ON pr.id = m.user_id
--  WHERE m.project_id = t.project_id
--    AND t.assignee_id IS NULL
--    AND trim(t.assignee_name) <> ''
--    AND lower(trim(pr.full_name)) = lower(trim(t.assignee_name));
