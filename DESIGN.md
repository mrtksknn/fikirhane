---
name: FikirHane
description: Fikirlerin ekipleşip projeye dönüştüğü cam atölye.
colors:
  porselen: "hsl(60 7% 95%)"
  gece-murekkebi: "hsl(210 17% 7%)"
  murekkep: "hsl(213 13% 14%)"
  duman: "hsl(213 22% 30%)"
  duman-gece: "hsl(212 32% 71%)"
  duman-sis: "hsl(213 23% 92%)"
  mercan: "hsl(8 81% 65%)"
  mercan-gece: "hsl(8 85% 66%)"
  mercan-koyu: "hsl(8 64% 42%)"
  sis-metin: "hsl(212 9% 37%)"
  cizgi: "hsl(214 6% 90%)"
  basari: "hsl(160 64% 28%)"
  uyari: "hsl(40 85% 30%)"
  hata: "hsl(350 68% 42%)"
typography:
  display:
    fontFamily: "Bricolage Grotesque Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "2.5rem"
    fontWeight: 600
    lineHeight: 1.05
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Bricolage Grotesque Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Bricolage Grotesque Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.35
    letterSpacing: "-0.02em"
  body:
    fontFamily: "Instrument Sans Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Instrument Sans Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.6875rem"
    fontWeight: 600
    lineHeight: 1.45
rounded:
  sm: "6px"
  md: "8px"
  lg: "10px"
  tile: "12px"
  card: "14px"
  panel: "16px"
  sheet: "20px"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.mercan}"
    textColor: "{colors.murekkep}"
    rounded: "{rounded.lg}"
    height: "40px"
    padding: "0 16px"
  button-secondary:
    backgroundColor: "{colors.duman-sis}"
    textColor: "{colors.duman}"
    rounded: "{rounded.lg}"
    height: "40px"
    padding: "0 16px"
  button-ghost:
    textColor: "{colors.sis-metin}"
    rounded: "{rounded.lg}"
    height: "40px"
    padding: "0 16px"
  input:
    textColor: "{colors.murekkep}"
    rounded: "{rounded.lg}"
    height: "40px"
    padding: "8px 12px"
  card:
    rounded: "{rounded.panel}"
    padding: "24px"
  modal:
    rounded: "{rounded.sheet}"
    padding: "28px"
  badge:
    rounded: "{rounded.full}"
    typography: "{typography.label}"
    padding: "2px 10px"
---

# Design System: FikirHane

## Overview

**Creative North Star: "Buzlu Atölye"**

FikirHane bir atölyedir: fikirler masaya konur, ekip etrafında toplanır, iş paylaşılır. Arayüz bu atölyenin sıvı cam bölmeleridir. Arkada çok yavaş süzülen duman, sis grisi ve mercan ışık kümeleri vardır; önde her şey cam panellerin üzerinde, net ve okunur durur. Cam derinlik verir, içeriğin önüne geçmez; hareket minimaldir.

Sistem iki ayrı ışıkla çalışır. Gündüz (light) porselen zemin, soğuk ve aydınlık. Gece (dark) soğuk kömür grisi, kendi ışığıyla tasarlanmış; gündüzün ters çevrilmiş hali değildir. İki temada da sıcak renk tek bir yerde parlar: sayfanın ana eylemi.

Uygulama sayfaları (Panom, Projelerim, Proje Detay) **dengeli** yoğunluktadır: gövde yazısı 14px, kart içi boşluk 16–24px. Bilgi sığar ama cam nefes alır. Giriş sayfası daha ferah ve sahnelidir.

**Key Characteristics:**
- Liquid glass paneller renkli ışık kümeleri üzerinde: bulanık + saydam yüzey, 1px iç üst ışık çizgisi, ince parıltı (sheen); statik görsel yok.
- 60-30-10: porselen/mürekkep zemin, duman marka, mercan tek eylem.
- Bricolage Grotesque başlık, Instrument Sans metin.
- Yumuşak köşeler (10–20px); keskin köşe yok.
- Hareket durumu anlatır, süs değildir; azaltılmış hareket tercihine uyar.

## Colors

Soğuk ve sakin bir zemin, güvenilir bir duman marka rengi ve canlı bir mercan vurgu.

> CSS değişkenleri: `--c-duman`, `--c-mercan` (Tailwind `primary`, `cta`/`accent`).

### Primary
- **Duman** (light `duman` · dark `duman-gece`): Marka rengi. Aktif menü, seçili sekme, link, odak halkası, ilerleme çubuğu, ikon vurgusu, aurora ışığı. Ekranın yaklaşık %30'u.
- **Duman Sis** (`duman-sis`): Dumanın yumuşak zemini. İkincil buton, seçili satır, bilgi rozeti.

### Secondary
- **Mercan** (light `mercan` · dark `mercan-gece`): Fikrin parladığı an. Sayfa başına tek ana eylem (CTA) ve sayaç rozetleri. Üzerindeki metin her zaman mürekkep.
- **Koyu Mercan** (`mercan-koyu`): Açık zeminde küçük mercan metin ya da ikon gerektiğinde (kontrast için).

### Neutral
- **Porselen** (`porselen`): Light zemin. Hafif sıcak, soğuk gri beyaz.
- **Gece Mürekkebi** (`gece-murekkebi`): Dark zemin. Saf siyah değil, mavi gri tonlu koyu kömür.
- **Mürekkep** (`murekkep`): Light metin; mercan üzerindeki metin.
- **Sis Metin** (`sis-metin`): İkincil metin. Cam üzerinde ≥ 4.5:1.
- **Çizgi** (`cizgi`): Kenarlık ve ayırıcı. Cam üstünde yerine ince "hairline" saydam çizgi kullanılır.
- **Durum** (`basari`, `uyari`, `hata`): Kısık tutulur, orana dahil değildir. Uyarı turuncusu mercandan bilerek ayrıdır.

### Named Rules
**The Tek Mercan Rule.** Mercan bir ekranda yalnızca bir eylemde parlar. İkinci bir "önemli" buton duman ya da cam olur, asla ikinci bir mercan olmaz.

**The İki Işık Rule.** Her renk token'ı light ve dark için ayrı tanımlanır (`src/styles/tokens.css`). Bileşen `dark:` ile renk yamamaz.

## Typography

**Display Font:** Bricolage Grotesque Variable (ui-sans-serif yedekli)
**Body Font:** Instrument Sans Variable (ui-sans-serif yedekli)

**Character:** Bricolage başlıklarda biraz karakterli ve sıcak, optik boyutla küçüldükçe sıkılaşır. Instrument Sans metinde sade ve okunaklı; uzun görev listelerinde yormaz.

### Hierarchy
- **Display** (600, 40px, 1.05, −0.03em): Yalnızca giriş sahnesi ve boş durum başlıkları.
- **Headline** (600, 28–36px, −0.02em): Sayfa başlığı (Panom, Projelerim, proje adı).
- **Title** (600, 18px, −0.02em): Kart başlığı, panel başlığı, modal başlığı.
- **Body** (400, 14px, 1.5): Uygulama içi metin. Okunan uzun paragraf 15px ve en çok 60ch.
- **Meta** (400–500, 13px): Tarih, sahip, sayaç yanındaki ikincil bilgi.
- **Label** (600, 11px): Form etiketi, sütun başlığı, rozet. Büyük harf zorlanmaz.
- **Micro** (600, 10px): Yalnızca sayaç ve mini rozet; cümle yazılmaz.

### Named Rules
**The Başlık Grotesk Rule.** h1–h3 her zaman Bricolage. Gövde, buton ve form her zaman Instrument Sans. Üçüncü yazı tipi eklenmez.

## Layout

- **Kabuk:** Masaüstünde dar cam menü (72px, yalnız ikon, genişlemez) ve içerik **ekranın ortasında yan yana** durur (`.app-frame` 1260px = menü 72 + aralık 12 + içerik 1176). Menü sayfa kayarken yerinde kalır (sticky). Mobilde sağ üstte tema düğmesi, altta cam sekme çubuğu. Aurora tüm ekranın arkasında sabittir.
- **Ekrana sığan sayfa:** Uygulama sayfaları masaüstünde (lg+) mümkün olduğunca kaymaz: `PageContainer` `.page-fit` alır, ana alan `.fit-fill` ile kalan yüksekliği doldurur, uzun listeler kendi kartında `.fit-scroll` ile kayar. Yan kartlar en yeni 3 öğeyi gösterir; fazlası varsa sağ üstte "Tümü" (sayfa ya da panel). İçeride kayan alanlarda çubuk ince ve oksuzdur (Chrome'da `.fit-scroll` standart `scrollbar-color`'ı kapatıp `::-webkit-scrollbar`'ı kullanır). Mobil ve tablette doğal sayfa kaydırması sürer. İlk uygulayan: Panom.
- **Panom (dashboard + iş takibi, masaüstü/laptop) — "İş masası":** Üstte selam + tek cümle özet, sağda görünüm seçici (Pano | Liste | Takvim, `?gorunum=`). Altında **süzgeç çipleri** (`sections/FilterChips`: Gecikmiş · Bugün · Bu hafta · Biten; `.glass-control` çip, seçili `.glass-lens` + ✕). Ayrı cam panel değildir; renk yalnızca gecikmiş iş varsa (kırmızı sayı + nabız noktası). Ortada 3/4 iş alanı: durum panosu **tek cam yüzey**, 4 sütun ince çizgiyle ayrılır (`divide-hairline`), sütunlar kendi içinde kayar; kart = başlık, altında "kod · proje" ve tarih; sürükle-bırak + üzerine gelince tarihin yerinde "sonraki duruma taşı" oku; Bitti sütunu son 7 gün, soluk metin (üstü çizili değil). Sağda 1/4: katılma istekleri (varsa, en üstte) → aktif sprintler → projelerim → fikirlerim.
- **İçerik genişliği:** en çok 1176px (`max-w-desktop`), yatay boşluk 16px (mobil) / 24px (masaüstü).
- **Ritim:** 4px tabanlı. Kart içi 16–24px, kartlar arası 16px, bölümler arası 32px.
- **Kırılımlar:** Tailwind varsayılanları (sm 640, md 768, lg 1024, xl 1280). Dar menü md ve üstünde görünür.
- **Formlar:** Tek sütun, en çok 420px (`max-w-form`). Modal 520px, geniş modal 720px.
- Yatay kaydırma yoktur; uzun sekme ve çip satırları gizli kaydırma çubuğuyla kayar.

## Elevation & Depth

Derinlik üç katmandan gelir: **ışık kümeleri** (en arka, çok yavaş hareket), **cam** (bulanıklık + saydam yüzey + üst kenarda ışık çizgisi) ve **gölge** (yumuşak, soğuk gri tonlu). Düz gri gölge kullanılmaz.

### Shadow Vocabulary
- **Cam** (`shadow-glass`): Kart, panel, kenar çubuğu. Dinlenme hali.
- **Yüzen cam** (`shadow-glass-lg`): Modal, açılır menü, bildirim; kart üzerine gelince.
- **Buton** (`shadow-button`): Nötr, ofsetli; renkli parlama yok.
- **Marka ışığı** (`shadow-brand-soft`): Seçili sekme / segment altındaki duman ışık.
- **Mercan ışığı** (`.btn-spark`): Yalnızca ana eylem; üzerine gelince ışık şeridi geçer.

### Named Rules
**The Cam Okunur Rule.** Cam her zaman yeterince opaktır: metin cam üzerinde de 4.5:1 kontrastı tutar. Bulanıklık okunurluğu kurtarmak için artırılmaz; yüzey opaklığı artırılır.

**The Liquid Glass Rule.** Cam: `blur 14px + saturate 170%`, saydam yüzey (`--glass-surface`), 160° ince parıltı (`--glass-sheen`), iç üst ışık çizgisi (`--glass-rim`) ve tek yumuşak gölge. Gezinme rayı daha yoğun cam alır (`.glass-liquid`, blur 20px); içerik kartları sade `.glass-panel`'de kalır; form alanları %60 opaklıkla okunur kalır. Seçili gezinme öğesi duman tonlu cam lenstir (`.glass-lens`), seçili segment yükselmiş yüzeydir (`.glass-droplet`). İç içe en fazla iki cam katmanı. Azaltılmış saydamlık tercihinde yüzen cam opak yüzeye döner.

**The Minimal Motion Rule.** Tek eğri `cubic-bezier(0.23,1,0.32,1)`; basma 120ms, hover/renk 150ms, menü/modal 200–220ms, sayfa 220ms. Yalnızca `transform` + `opacity` (+renk); blur animasyonu, zıplama ve imleç ışığı yoktur. Sayfa geçişi: opaklık + 8px kayma; başlık/açıklama/eylem 50ms arayla girer, kartlar tek tek belirmez. Hover yalnızca imleçli cihazlarda (`hoverOnlyWhenSupported`); butonlar basınca `scale(0.97)`. Yükleme: açılış kartı, içeriğin şeklini taşıyan cam iskelet (parıltı süpürmesi), butonda dönen gösterge.

## Shapes

Her şey yumuşak köşelidir; boyut büyüdükçe köşe büyür. Kontrol (buton, alan) 10px, liste öğesi 12px, kart 14px, cam panel 16px, modal 20px. Rozet, avatar ve segment tam yuvarlaktır. Cam yüzeylerde 1px saydam kenarlık ve üst kenarda daha parlak bir ışık çizgisi bulunur.

## Components

### Buttons
- **Shape:** Yumuşak köşe (10px), yükseklik 32 / 40 / 44px.
- **Primary:** Mercan gradyanı, mürekkep metin, iç ışık ve üzerine gelince geçen ışık şeridi. Ekranda tek.
- **Secondary:** Duman sis zemin, duman metin, ince duman kenarlık.
- **Outline:** Cam kontrol (saydam zemin + iç ışık).
- **Ghost:** Zeminsiz, sis metin; üzerine gelince hafif mürekkep zemin. Araç çubuğu ve ikon butonları.
- **Hover / Focus:** 1px yukarı kalkma, 200ms `ease-soft-out`. Odak halkası 2px duman, 2px boşluklu.

### Chips / Badges
- **Style:** Tam yuvarlak, 11px yarı kalın etiket, %10 durum rengi zemin + %20 kenarlık + durum rengi metin. Canlı durumda nabız atan nokta.

### Cards / Containers
- **Corner Style:** 16px (panel), 14px (iç kart).
- **Background:** Cam yüzey (`.glass-panel`) ya da düz kart (`bg-card`).
- **Shadow Strategy:** Dinlenmede cam gölgesi, üzerine gelince yüzen cam.
- **Internal Padding:** 16–24px.

### Inputs / Fields
- **Style:** Cam alan (`.glass-field`): saydam zemin, ince mürekkep kenarlık, iç ışık. 40px, 10px köşe.
- **Focus:** Zemin opaklaşır, kenarlık duman olur, 4px yumuşak duman halka.
- **Error / Disabled:** Hata metni alanın hemen altında, hata renginde. Pasif alan %50 opak.

### Navigation
- **Dar menü:** `.glass-liquid` cam şerit (ölçüler `components.css` → `.app-frame` / `.app-rail`); marka, 4 ana ikon (44px), son 5 projenin baş harfli cam kareleri (renk aşamayı söyler, açık proje `.glass-lens`; kısa ekranda gizlenir), altta tema, profil ve çıkış. Ad, üzerine gelince ya da klavye odağında cam ipucunda (`ui/Tooltip`) görünür; ekran okuyucu adı `aria-label`'dan okur. Aktif öğe `.glass-lens` damlası, `layoutId` ile kayar. Bekleyen katılma istekleri Projelerim ikonunda mercan rozet.
- **Mobil (uygulama hissi, uyumlu liquid glass):** Sayfa başlığı büyük başlıktır; üstte sabit ya da kaydırınca beliren cam çubuk yoktur. Tek öğe tema düğmesidir: büyük başlıkla aynı hizada sağda durur, sayfayla birlikte kayar (`.app-topbar`). Profil avatarı üstte yoktur, profil alt sekme çubuğundadır; çıkış Profil → Görünüm'de. Başlıkla açılmayan sayfalar (profil kartı) düğmenin altından başlar (`.page-top-clear`). Altta yüzen cam sekme çubuğu (4 öğe, 56px, `.glass-lens` seçili). Güvenli alanlar `env(safe-area-inset-*)` ile (`.page-top`, `.app-main`, `.guest-header`). Dokunmatikte basınca hafif küçülme (`.tap`). Bildirimler telefonda altta, sekme çubuğunun üstünde (`.toast-stack`); geri alınabilir işlemlerde "Geri al" eylemi.
- **Telefon Panom (768px altı; `PHONE_QUERY`):** "Bugün | Görevler | Takvim", varsayılan Bugün. Bugün tek akış, önem sırasıyla: süzgeç çipleri (yana kayar; dokununca süzülmüş Görevler'e geçer), **katılma istekleri tek satır cam uyarı** (`RequestsBanner`; mercan sayı rozeti — ekrandaki tek mercan; tek projede Ekip sekmesine, çok projede alttan panelde liste), "Sıradaki" en acil 5 görev + "Tümü N" (başlık iki satıra kadar, meta yalnız kod · proje), Aktif sprintler yana kayan cam kartlar, **Projelerim yana kayan kompakt cam karolar** (`ProjectRail`: ad, büyük yüzde, "sende N"), Fikirlerim son 3. Göreve dokununca ayrıntı alttan panelde (`Sheet side="bottom"`, tutamak ya da başlıktan aşağı çekince kapanır, içerik kendi içinde kayar).
- **Panom yan kartları (`DashCard`):** Başlıkta ikon yok; başlık + sayı + "Tümü". Satırlar tek kalıp (`rowClass`). İlerleme çubuğu (`Meter`) yalnızca sprintlerde; projelerde "%56" yazı. Renkli nokta Panom'da tek anlam taşır: **yüksek öncelik** (`PriorityDot`, uyarı rengi). Durum ve aşama yazıyla gösterilir.
- **Görev ayrıntısı (`TaskDetail`):** Rozet yığını yok; tek meta satırı "Son tarih · ● Yüksek öncelik · alan · sprint", gecikmişse "Gecikti · tarih" kırmızı.
- **Liste satırında kaydırma:** Dokunmatikte satırı sağa kaydırınca yeşil eylem belirir (`ui/SwipeAction`, eşik 88px); fare ve klavye için satırdaki düğme kalır.
- **Tablet (dokunmatik + 768px üstü; `TABLET_QUERY`, genişlik tek başına yetmez çünkü yatay iPad laptop genişliğindedir):** Dar menü kalır. Panom'da "Odak | Pano | Takvim"; Odak (dikey ve yatay aynı): solda görev listesi yarı genişlik; sağda üstte Aktif sprintler tam genişlik, altında Projelerim ve Fikirlerim (katılma istekleri varsa sprintlerin üstünde): yatayda yan yana yarı yarıya, dikeyde alt alta (`landscape:grid-cols-2`). Göreve dokununca ayrıntı sağdan `Sheet` ile açılır. Yan kart satırları dar kartta da okunsun diye alt alta (ad, sonra ilerleme ya da durum). Durum değişimi büyük dokunma düğmeleriyle (`role=radio`, 48px), sürükleme gerekmez. Ekrana sığan sayfalar tablette de kaymaz.
- **Ana ekrana ekleme (PWA):** `public/manifest.webmanifest`, simgeler `public/icons/`; tam ekran (standalone), açılış Panom.

### Işık kümeleri (signature)
Koddan üretilen dört bulanık ışık kümesi (duman, sis grisi, mercan, çelik mavisi): `--aurora-1..3`. Yalnızca `transform` ile 48–64 saniyede çok yavaş süzülür; ızgara, gren ve imleç hüzmesi yok. Hareket azaltılmışsa durur.

## Do's and Don'ts

### Do:
- **Do** her rengi `tokens.css` değişkeninden ve Tailwind token sınıfından al (`text-primary`, `bg-cta`).
- **Do** ekranda tek mercan eylem bırak; diğer eylemler duman, cam ya da ghost olsun.
- **Do** cam yüzeyde metin kontrastını 4.5:1'in üstünde tut; gerekirse yüzey opaklığını artır.
- **Do** yalnızca `transform` ve `opacity` canlandır; süreler 150–300ms, ana eğri `ease-soft-out`.
- **Do** uygulama sayfalarında gövdeyi 14px tut (dengeli yoğunluk).

### Don't:
- **Don't** keyfi Tailwind değeri yazma (`text-[11px]`, `rounded-[24px]`); ölçekte yoksa önce token ekle.
- **Don't** ham renk yazma (`#hex`, `hsl()`); bileşende `dark:` ile renk yamama.
- **Don't** ikinci bir mercan buton ya da mercan vurgu ekle.
- **Don't** statik arka plan görseli, stok fotoğraf ya da uydurma kullanıcı görseli kullan.
- **Don't** saf siyah (#000) ya da düz gri gölge kullan; gece zemini mavi gri tonlu koyu kömürdür.
- **Don't** `src/styles` dışında CSS dosyası ya da satır içi stil yaz (yalnızca CSS değişkeni taşıyan `style` serbest).
