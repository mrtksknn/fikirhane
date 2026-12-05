# Supabase betikleri — çalıştırma sırası

Supabase Dashboard → SQL Editor. Her betik tekrar çalıştırılabilir (idempotent). Sıra önemlidir.

| # | Dosya | Ne kurar |
|---|---|---|
| 1 | `supabase_projects.sql` | `projects` tablosu, sahip RLS |
| 2 | `supabase_storage.sql` | Proje dosyaları (storage) |
| 3 | `supabase_project_detail.sql` | Sprint, görev, eski üye/mimari tabloları, `is_project_owner` |
| 4 | `supabase_public_projects.sql` | Destek (beğeni), yorum, Keşfet |
| 5 | `supabase_profiles.sql` | Kullanıcı adı, bio, yetenek, profil RPC'leri |
| 6 | `supabase_project_core.sql` | Aşama, arşiv, gerçek üyelik, katılma isteği |
| 7 | `supabase_tasks.sql` | Görev ataması, öncelik, son tarih; görevler yalnızca üyelere |
| 8 | `supabase_ideas.sql` | Proje içi fikirler, beğeni, yorum, kabul/ret |
| 9 | `supabase_profile_projects.sql` | Profil sayfasında kişinin public projeleri |
| 10 | `supabase_cleanup_mvp1.sql` | MVP 1 temizliği (geri alınamaz). Bundan sonra 1–8 TEKRAR ÇALIŞTIRILMAZ |
| 11 | `supabase_explore_search.sql` | Keşfet: sunucuda arama, aşama süzgeci, sıralama ve sayfalama |
| 12 | `supabase_task_counter.sql` | Görev numarası sayacı (silinen numara tekrar verilmez). 7 ve 10 tekrar çalışırsa bunu da yeniden çalıştırın |
| 13 | `supabase_calendar.sql` | Panom takvimi: üyesi olduğum projelerin sprintleri |
| 14 | `supabase_dashboard.sql` | Panom: aktif sprint ilerlemesi (görev sayıları, bana düşen açık iş) |
| 15 | `supabase_sprint_update.sql` | Sprint güncelleme: ad, hedef ve tarihleri yalnızca sahip değiştirir |

Kurallar

- Bir betik eksik önkoşul görürse hata verir ve hangi dosyanın eksik olduğunu yazar.
- **3 ve 4 numarayı 6–7'den sonra tekrar çalıştırmayın**: eski (sahip-only ya da ziyaretçiye açık görev) politikalarını geri getirir. Olursa 6 ve 7'yi sırayla tekrar çalıştırın.
- Test betikleri `tests/` klasöründe; her blok `ROLLBACK` ile biter, veri değişmez.

Hangi betiklerin çalıştığını görmek için:

```sql
SELECT
  to_regclass('public.projects')              IS NOT NULL AS "1_projects",
  EXISTS (SELECT 1 FROM storage.buckets WHERE id = 'project-files') AS "2_storage",
  to_regclass('public.project_tasks')         IS NOT NULL AS "3_detail",
  to_regclass('public.project_supports')      IS NOT NULL AS "4_public",
  EXISTS (SELECT 1 FROM information_schema.columns
           WHERE table_schema = 'public' AND table_name = 'profiles'
             AND column_name = 'username')               AS "5_profiles",
  to_regclass('public.project_memberships')   IS NOT NULL AS "6_core",
  EXISTS (SELECT 1 FROM information_schema.columns
           WHERE table_schema = 'public' AND table_name = 'project_tasks'
             AND column_name = 'assignee_id')            AS "7_tasks",
  to_regclass('public.project_ideas')         IS NOT NULL AS "8_ideas";
```
