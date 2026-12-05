# FikirHane — tasarım yenileme planı (v2: Sıvı Cam, Sakin Hareket)

Kaynaklar: Emil Kowalski (`emil-design-eng`), Impeccable (`quieter`, `distill`, `polish`, `typeset`, `adapt`), Taste Skill (anti-slop kuralları). Hedef: **sakin ama donuk olmayan** arayüz.

## 1. Tanı: şu an neden yüksek sesli?

| Bulgu | Kaynak |
|---|---|
| Ekranın büyük kısmını doygun mavi / camgöbeği / amber aurora yıkıyor; 4 hareketli leke, nokta ızgarası, film greni, imleç hüzmesi | `AuroraBackground`, `.aurora-*` |
| Her yüzeyde 3 katman cam: kavis ışığı, kenar parlaması, renkli kırılma, iç gölge, 22–30px bulanıklık | `.glass-panel`, `.glass-liquid`, `.glass-popover` |
| İmleci izleyen ışık ve kenar çizgisi her panelde | `useGlassSpotlight`, `.glass-panel::before/::after` |
| Ana buton: gradyan + parlama + üzerinden geçen ışık şeridi + 1px yükselme | `.btn-spark` |
| Aynı anda çok sayıda kutu: Panom'da 1 büyük cam + 4 sütun + her görev kartı + 3 ayrı yan kart | `DashboardPage`, `SideSections` |
| Başlıklarda tek kelimeyi renkli vurgulama ("**ekip** birlikte"), "Giriş yap →" gibi ok eklenmiş metinler | `AuthHero`, `LoginForm` |
| Hareket: her sayfa ve başlık bulanıklıktan netleşiyor (blur 10px + 18px kayma), her kart yükselerek geliyor, hover'da yükselme | `App.tsx`, `PageHeader`, `Card`, `Button` |
| Köşeler 14–28px: kartlar "şişman" duruyor | `tokens.css` |

## 2. Üç kaynaktan çıkan kurallar (projeye uyarlanmış)

**Impeccable `quieter` (Operate modu: uygulama arayüzü geri çekilir, iş öne çıkar)**
- Doygunluğu ~%70–85'e indir; renk yalnızca ~%10 vurgu, nötrler işi yapar. Saf gri yok, tonlu nötr var.
- Gradyan, gölge, doku, bulanıklık, parıltı: amaca hizmet etmiyorsa kalkar. Katmanları düzleştir.
- Kenarlık incelir / saydamlaşır. Aşırı yuvarlak köşe küçülür.
- Hareket mesafesi 40px → 10–20px, ease-out-quart, sıçrama/elastik yok.
- Hiyerarşi ağırlık, boyut ve boşlukla kurulur; renk ve kalınlıkla değil.
- **Kaçın:** her şeyi aynı boyut/ağırlığa getirmek, rengi tamamen silmek, kişiliği silmek. "Sessiz = gri" değildir.

**Emil Kowalski**
- Giriş/çıkış eğrisi `cubic-bezier(0.23, 1, 0.32, 1)`; ekran içi hareket `cubic-bezier(0.77, 0, 0.175, 1)`; hover/renk `ease`. UI'da `ease-in` yok.
- Süreler: basma geri bildirimi 100–160ms, tooltip/küçük açılır 125–200ms, menü 150–250ms, modal/çekmece 200–300ms. Çıkış girişten hızlı.
- Yalnızca `transform` ve `opacity` canlandırılır. Düğme `:active` → `scale(0.97)`. Girişler `scale(0.95)`+opacity'den başlar, `scale(0)`'dan asla.
- Günde yüzlerce kez yapılan eylemler (klavye, sık tıklama) animasyonsuz. Hover efektleri `@media (hover: hover) and (pointer: fine)` içinde.
- Açılır menü kendi tetikleyicisinden açılır (transform-origin); modal merkezden. Tooltip: ilkinde gecikme, komşusunda anında.
- `prefers-reduced-motion`: opacity/renk kalır, transform/konum hareketi gider.
- Stagger 30–80ms, etkileşimi asla bloklamaz. Yaylı hareket yalnızca sürükle/bırak gibi kesilebilir jestlerde.

**Taste Skill (DESIGN_VARIANCE 3 · MOTION_INTENSITY 3 · VISUAL_DENSITY 5)**
- Her bölüm ve kartın kaydırınca belirmesi yasak; sayfa başına **tek** orkestre edilmiş an.
- Tek kart ailesi, en çok **iki kutu derinliği**, tek yarıçap ailesi (marka: "soft").
- Başlıklar bir şeyi adlandırır, butonlar fiil + nesne ("Görev ekle"). Kopya klişesi, uydurma rakam yok.
- Dokunma hedefi 44px (küçük ekran), form hataları kendi alanının altında, odak halkası her zaman görünür.
- Mor/lavanta yok, rastgele yanıp sönme yok, tilt/parallax yok.

## 3. Yön (v2): "Sıvı Cam, Sakin Hareket"

> Güncelleme: ilk yön ("Sakin Atölye", mat kâğıt) video incelemesinde fazla sade bulundu. Karar: **liquid glassmorphism geri gelir**, ama kural koyucu sakinlik hareketten ve doygunluktan gelir. Mat yüzey fikri yalnızca **okunurluk** için korunur: içerik yoğun alanlarda (görev kartı, form alanı) cam daha opak.

Atölye sahnesi kalıyor. Yüzeyler **saydam + bulanık + ince iç ışık kenarlı** sıvı cam; arkalarında üç yumuşak ışık kümesi (kobalt, kıvılcım, camgöbeği) cama renk ve derinlik verir. Kişilik: (1) Bricolage Grotesque başlıkları, (2) cam + renkli zemin, (3) **tek kıvılcım**: ekran başına tek amber eylem.

### Cam kuralları
- Yüzey: `blur 22px · saturate 170%`, light %55 beyaz / dark %50 koyu kobalt; üstte 160° ince parıltı (sheen), 1px iç üst ışık çizgisi, 1px dış çizgi, tek yumuşak gölge.
- Gezinme rayı daha yoğun (blur 28px); popover/modal %78–80 opak, büyük gölge.
- Form alanları %60 opak: yazı her zaman okunur. Seçili gezinme öğesi: cam "lens" (kobalt tonlu parıltı).
- Zemin: 3 ışık kümesi, **yalnızca transform** ile 48–64 sn'lik çok yavaş süzülme; reduced-motion'da durur. Izgara, gren, imleç hüzmesi yok.
- Okunurluk: metin/yüzey ≥ 4.5:1 (zemin en açık/en koyu noktasında test edilir).

### Renk (60-30-10 korunur)
Kobalt `226 62% 50%` (dark `227 82% 76%`), kıvılcım `38 94% 55%` (düz amber, parıltısız), metin `226 38% 13%`; zemin `222 40% 95%` → `226 36% 92%` (dark `228 36% 8%` → `230 40% 5.5%`). Işık kümeleri: kobalt .38, amber .30, camgöbeği .26 (dark .42 / .16 / .22).

### Tipografi
Yazı tipleri aynı. Sayfa başlığı 36px (mobil 28), ağırlık 600, `-0.02em`. Sayıcılar `tabular-nums`. Etiketler büyük harf değil; başlıkta tek kelime vurgusu yok; "→" yok.

### Şekil
Yarıçap: kontrol 10 · öğe 12 · kart 14 · panel 16 · sheet 20.

### Minimal hareket sistemi
- Eğri: `cubic-bezier(0.23,1,0.32,1)`. Süreler: basma 120ms · hover/renk 150ms · menü/modal 200–220ms · sayfa 220ms.
- Yalnızca `transform` + `opacity` (+renk). Bulanıklık animasyonu yok, zıplama yok.
- Sayfa geçişi: opacity + 8px kayma. Başlık/açıklama/eylem 50ms arayla (sayfanın tek koreografisi). Kartlar tek tek belirmez.
- Butonlar: basınca `scale(0.97)`, hover'da renk (kalkma yok). Seçili gezinme lensi 220ms kayar.
- **Yükleme:** açılışta cam kart + marka işareti ("Oturum doğrulanıyor"); sayfalarda aynı şekli taşıyan cam iskelet (hafif parıltı süpürmesi, 1.8 sn); butonda dönen gösterge + "Kaydediliyor…"; iskelet → içerik 320ms opaklık geçişi.
- Toast üstten 12px, modal 8px + 0.97 ölçekten gelir; çıkışlar girişten hızlı (120ms).
- Sonsuz animasyon yalnızca: ışık kümesi süzülmesi, iskelet parıltısı, canlı nokta; reduced-motion'da hepsi durur, renk/opaklık geçişleri kalır.

## 4. Sistem katmanı (tek yerden, tüm sayfalar devralır)

`.glass-*` sınıf adları kodda yüzlerce yerde; sınıf adı değişmeden **uygulaması** değişir.

1. `tokens.css` — cam yüzey, rim, sheen, ışık kümesi değişkenleri (light + dark)
2. `components.css` — `.glass-panel/.liquid/.popover/.field/.control/.lens/.droplet`, `.float-surface`, `.aurora` (3 küme)
3. `utilities.css` — reduced-motion kuralları
4. `tailwind.config.ts` — yarıçap ölçeği, `well` rengi
5. `AuroraBackground.tsx`, `App.tsx` (sayfa geçişi, yükleme kartı), `Card.tsx` (cam kart)
6. `Button`, `PageHeader`, `Toast`, `Modal`, `AppSidebar`, `MobileNav`, giriş sayfası — hareket değerleri

## 5. Sayfa sayfa yerleşim

| Sayfa | Değişiklik |
|---|---|
| **Panom** | Başlık küçülür; süzgeç çipleri düz. Pano: 4 sütun tek cam yüzey içinde ince çizgiyle ayrılır, görev kartları okunaklı iç yüzey (büyük iç içe cam yok). Sağ yan: 3 ayrı kart yerine **tek panel**, bölümler ince çizgiyle ayrılır; Fikirlerim kesilmeden sığar. Katılma istekleri en üstte, yalnızca sayı rozeti amber. |
| **Keşfet** | Kart ızgarası aynı, kart tek kenarlık + sakin gölge; aşama etiketi tonlu nötr (renk yalnızca durumu söyler); ilerleme çubuğu ince kobalt, bitince yeşil. Süzgeç çubuğu düz. |
| **Projelerim** | Aynı kart ailesi; sahip/üye ve bekleyen istek bilgisi tek satırda. |
| **Proje detayı** | Başlık alanı düz; sekmeler alt çizgili; pano sütunları Panom ile aynı kuyu + kart; yan panel çizgi bölmeli. |
| **Profil** | Profil kartı sol, projeler sağ; kart ailesi tek (cam). |
| **Giriş / Kayıt** | Sol: başlık (tek renkli, vurgusuz) + açıklama + ürün önizlemesi; sağ: cam form kartı. "Giriş yap →" okları kalkar. Arka plan statik ambient. |
| **Kabuk** | Masaüstü rayı yoğun cam (blur 28px); mobil üst tema düğmesi düz; mobil alt sekme çubuğu **tek** yüzen cam yüzey. |

## 6. Responsive

- ≥1024: ray + 1176px içerik; Panom sığar sayfa (`page-fit`) kalır.
- 768–1023 (tablet): Odak/Pano/Takvim düzeni kalır; sütunlar kuyu ile aynı dil.
- <768 (telefon): tek sütun, alt sekme çubuğu, dokunma hedefi ≥44px, güvenli alanlar korunur; basınca `scale(0.97)`.
- Hover yalnızca `hover: hover`; dokunmatikte `:active`.

## 7. Uygulama sırası

1. Palet + yüzeyler + hareket (tokens, components, base, tailwind)
2. Kabuk: ray, mobil çubuklar, ambient, sayfa geçişi
3. Panom (pano, yan panel), Keşfet, Projelerim
4. Proje detayı + görev panosu, Profil
5. Giriş / Kayıt
6. Cilalama: kontrast taraması, `npm run check:styles`, `tsc -b`, reduced-motion, 390 / 768 / 1440 görüntüleri, açık + koyu

## 8. Kabul ölçütleri

- Metin kontrastı ≥ 4.5:1 her iki temada; odak halkası görünür; klavye erişimi bozulmadı.
- `npm run check:styles` ve `tsc -b` temiz.
- Cam yüzeylerde blur ≤ 28px ve iç içe en fazla 2 cam katmanı; sonsuz animasyon yalnızca ışık kümesi, iskelet ve canlı nokta (reduced-motion'da durur).
- Her ekranda tek kıvılcım eylem.
- Yatay taşma yok (390px).

## 9. Not: marka taahhüdü

`PRODUCT.md` / `DESIGN.md` "glassmorphism, premium, zengin animasyon" diyordu. v2 cam kimliğini korur; "zengin animasyon" yerine **minimal, işlevsel hareket** yazılır. İki belge buna göre güncellenir.

## 10. Uygulama durumu
- Tamam: sistem katmanı (cam, zemin, hareket, yükleme), kabuk, giriş, UI bileşenleri.
- Sıradaki: sayfa yerleşim düzeltmeleri (Panom sağ panel, Keşfet/Projeler kart ailesi, proje detay, profil), kontrast taraması, tablet görüntüleri.
