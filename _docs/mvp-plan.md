# FikirHane — MVP Planı (taslak)

> Durum: taslak. Onay bekliyor. Kod yok.

## Kararlar (2026-11-22)

- Rol: sadece **sahip** ve **üye**.
- Misafir (giriş yok) içeriyi görmez. Sadece giriş/kayıt sayfası.
- Private proje MVP 1'de var.
- Fikir ≠ proje. Fikir = **proje içi öneri** ("şu özellik olsa?").
  - Üyeler fikri görür, sunar, beğenir, yorum yazar.
  - Kabul / ret sadece sahipte.
  - Ret olursa sahip kısa not yazar (zorunlu). Fikri sunan görür.
- Görev silme sadece sahipte. Üye açar, günceller, silemez.
- Üye olmayan giriş yapmış kullanıcı, public projenin üye listesini görür (sadece ad + rol).

## Kavramlar

- **Proje**: ana yapı. Aşama: `planlama → aktif → tamam` (+ `askıda`). Görünürlük: `public` / `private`.
- **Fikir**: projeye bağlı öneri. Durum: `açık → kabul / ret`. Beğeni + yorum alır.
- **Görev**: projeye bağlı iş. Atanan kişi, durum, son tarih.

## Roller

| Rol | Ne yapar |
|---|---|
| Sahip | Her şey. Üye ekler/çıkarır, isteği kabul/ret eder, fikri kabul/ret eder (ret notu ile), görev siler, projeyi arşivler. |
| Üye | Görev açar/alır/günceller (silemez). Fikir sunar, beğenir, yorum yazar. |
| Ziyaretçi (giriş yapmış, üye değil) | Public projeyi görür. Üye listesini görür (ad + rol). Projeyi beğenir, yorum yazar, katılma isteği atar. Fikirleri ve görevleri **görmez**. |
| Misafir (giriş yok) | Hiçbir şey. Giriş sayfasına yönlenir. |

## Sayfalar

| Sayfa | Durum | İçerik |
|---|---|---|
| Giriş / Kayıt | **Kalır** | E-posta + Google. Kayıtta kullanıcı adı alınır. |
| Panom (Dashboard) | **Yeni** | Bana atanan görevler, yaklaşan tarihler, bekleyen istekler, sunduğum fikirlerin durumu. |
| Keşfet | **Yeniden yap** | Public proje akışı. Beğeni, yorum, filtre (aşama, etiket). Private görünmez. |
| Projelerim | **Yeniden yap** | Sahibi veya üyesi olduğum projeler. Aşamaya göre filtre. |
| Proje Detay | **Yeniden yap** | Sekmeler aşağıda. Üye ve ziyaretçi farklı görür. |
| Profil | **Yeniden yap** | Ad, kullanıcı adı, bio, yetenekler, public projeleri. Başkasının profili de açılır. |
| Fikirlerim | **Kaldır (ayrı sayfa olarak)** | Fikir artık projeye bağlı. "Sunduğum fikirler" Panom'da liste olur. |

### Proje Detay sekmeleri

| Sekme | Kim görür | MVP |
|---|---|---|
| Genel (+ proje yorumları) | Herkes (public ise) | 1 |
| Görevler (kanban) | Üye | 1 |
| Fikirler | Üye | 1 |
| Ekip + istekler | Üye (istekleri sadece sahip yönetir) | 1 |
| Sprint | Üye | 2 |
| Takvim | Üye | 2 |
| Dosyalar | Üye | 3 |

## MVP sırası

### MVP 1 — çekirdek

1. **Profil** (`profiles`: kullanıcı adı, ad, avatar, bio). Her şey buna bağlanır.
2. **Proje**: aşama + görünürlük (public / private).
3. **Gerçek üyelik**: `project_members.user_id` + rol (sahip / üye). Şimdi sadece isim metni var.
4. **Katılma isteği**: ziyaretçi ister → sahip kabul/ret. Sahip kullanıcı adıyla da ekler.
5. **Görevler**: başlık, durum, atanan kişi, son tarih. Üye de yazar (RLS üyeye açılır).
6. **Fikirler**: üye sunar. Üyeler beğenir + yorum yazar. Sahip kabul/ret eder.
7. **Keşfet**: public projeler, proje beğeni + yorum.
8. **Panom**: bana atanan görevler, son tarihi yakın olanlar, bekleyen isteklerim, fikirlerimin durumu.

Bittiğinde: sahip proje açar → biri katılmak ister → sahip kabul eder → görev dağıtılır → üye fikir sunar → ekip beğenir/yorumlar → sahip kabul eder → herkes kendi panosunda işini görür.

#### MVP 1 uygulama adımları

Her adım: Planner → Coder → Reviewer → Tester → Security. Her adım sonu onay.

| # | Adım | Tür |
|---|---|---|
| 1 | `profiles`: username, bio, yetenek, RLS, arama RPC'leri | DB + servis ✓ |
| 2 | Tasarım temeli: DESIGN.md, CSS kuralları, ortak bileşenler tek klasörde | Tasarım ✓ |
| 3 | Proje çekirdeği: aşama, görünürlük, gerçek üyelik, katılma isteği | DB + servis ✓ |
| 4 | Görevler: atanan kişi, son tarih, silme sadece sahip | DB + servis ✓ |
| 5 | Fikirler: öneri, beğeni, yorum, kabul/ret + not | DB + servis ✓ |
| 6 | Sayfa: Giriş / Kayıt (username alanı) | Sayfa ✓ |
| 7 | Uygulama kabuğu: header, gezinme (Panom, Keşfet, Projelerim, Profil) | Sayfa ✓ |
| 8 | Sayfa: Profil (`/u/:username` + düzenleme) | Sayfa ✓ |
| 9 | Sayfa: Projelerim + proje oluşturma | Sayfa ✓ |
| 10 | Proje Detay: Genel + Ekip/istekler | Sayfa ✓ |
| 11 | Proje Detay: Görevler (kanban) | Sayfa ✓ |
| 12 | Proje Detay: Fikirler | Sayfa ✓ |
| 13 | Sayfa: Keşfet | Sayfa ✓ |
| 14 | Sayfa: Panom | Sayfa ✓ |
| 15 | Temizlik: kaldırılacak kod ve tablolar | ✓ |

### MVP 2 — süreç

- Sprint (var olan yeniden kullanılır, görevlere bağlanır).
- Takvim görünümü (Panom + Proje). Görev son tarihleri, sprint aralıkları.
- Kabul edilen fikri tek tıkla göreve çevir.
- Takip: üye olmadan public projeyi takip et. Panoda güncellemeler.
- Bildirim (uygulama içi): istek geldi, görev atandı, fikrin kabul edildi, yorum geldi.

### MVP 3 — büyüme

- Etkinlik akışı (kim ne yaptı).
- Dosyalar (var olan storage geri açılır).
- Etiket / yetenek ile eşleşme ("bu projeye yetenek lazım").
- Raporlama, moderasyon, şikayet.
- Basit metrikler (ilerleme, hız).

## Yeni / değişen tablolar (MVP 1)

| Tablo | Not |
|---|---|
| `profiles` | Yeni. `auth.users` ile 1-1. |
| `projects` | `visibility`, `stage` alanları. |
| `project_members` | Yeniden: `user_id`, `role`. Proje başına kullanıcı tekil. |
| `project_join_requests` | Yeni. `status`: bekliyor / kabul / ret. |
| `project_tasks` | `assignee_id` (user), `due_date`. |
| `project_ideas` | Yeni. `author_id`, `status`, `decision_note` (ret ise zorunlu, en çok 500), `decided_by`, `decided_at`. |
| `idea_comments`, `idea_likes` | Yeni. Beğeni (idea, user) tekil. |
| `project_comments`, `project_supports` | Kalır. Support adı "beğeni" olur. |

RLS özeti:
- Private proje + fikir + görev: sadece üye okur.
- Fikir durumu (kabul/ret): sadece sahip yazar. Ayrı kolon kontrolü veya RPC.
- Yorum/beğeni silme: yazan kişi veya sahip.
- Görev silme: sadece sahip. Üye sadece insert/update.
- Public projede `project_members` herkese (giriş yapmış) okunur; sadece ad + rol döner (view veya RPC, e-posta asla).

## Kaldırılacaklar

| Ne | Neden |
|---|---|
| Mimari bölümü (`ArchitectureFlow`, `ArchitectureSection`, `ArchitectureSummary`, `ComponentModal`, `project_components`) | Sadece yazılım projesine uyar. Niş. Gerekirse "fikir" olarak sunulur. |
| Fikirlerim sayfası + `ideaService` localStorage + `INITIAL_MY_IDEAS` sahte veri | Fikir artık Supabase'de, projeye bağlı. Sahte veri gerçek değil. |
| İsim-metni üyeler (`project_members.name`) | Gerçek kullanıcıya bağlı değil. İzin veremez, görev atanamaz. |
| Projeler sayfasındaki kilometre taşı bölümü | Sprint + görev aynı işi yapar. |
| "1.200+ üretici" sayısı (giriş sayfası) | Kaynağı yok. |
| Dosyalar sekmesi | Silinmez, **gizlenir**. MVP 3'te döner. |

## Kalanlar (yeniden kullanılır)

- Auth, tema, aurora, glass bileşenleri, header/footer.
- `project_comments`, `project_supports`.
- `project_tasks`, `project_sprints` (atanan kişi `user_id` olur).
- Fikirlerim'in tablo/filtre/detay bileşenleri → proje içi Fikirler sekmesine taşınır.
- Skeleton, toast, modal altyapısı.

## Sınır önerileri

- Proje başına en çok 20 üye.
- Yorum en çok 1000 karakter. Fikir başlığı 120, açıklama 2000.
- Bir kişi aynı projeye tek bekleyen istek atar.
- Reddedilen istek: 7 gün tekrar istek yok.
- Sahip projeden ayrılamaz (MVP 1'de devir yok).
- Proje silme yerine arşiv. Kalıcı silme sadece sahip.
- Karar verilen fikir düzenlenemez, sadece yorum alır.
- Tüm izinler RLS ile. Arayüz gizlemesi güvenlik sayılmaz.

## Açık sorular

Yok. Plan onaya hazır.
