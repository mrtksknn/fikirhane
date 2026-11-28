# FikirHane — CSS ve Stil Kuralları

> Bu kurallar zorunludur. `npm run check:styles` mekanik kısmını denetler; `npm run build` denetim geçmeden çalışmaz.
> Görsel dil (renk, cam, tipografi kararları): [DESIGN.md](../DESIGN.md).

## 1. Tek kaynak

```
src/styles/
  index.css        TEK giriş. main.tsx yalnızca bunu yükler.
  tokens.css       Değişkenler: renk, cam, aurora, radius, z-index (:root + .dark)
  base.css         Tailwind preflight + etiket varsayılanları (html, body, h1-3, odak, seçim)
  components.css   Tailwind components + çok parçalı cam sınıfları (.glass-*, .btn-spark ...)
  utilities.css    Tailwind utilities + .no-scrollbar + prefers-reduced-motion
tailwind.config.ts Token'ların Tailwind adları (renk, yazı, radius, genişlik, z, gölge)
```

- `src/styles` dışında `.css`, CSS modülü, `<style>`, styled-components **yok** (R1, R2, R6).
- Sıra sabittir: tokens → base → components → utilities. Sonraki öncekini ezer; Tailwind yardımcıları her zaman cam sınıflarını ezer.

## 2. Nereye ne yazılır

| İhtiyaç | Yer |
|---|---|
| Yeni renk / saydamlık / gölge değeri | `tokens.css` (light **ve** dark) → `tailwind.config.ts` |
| Yeni boyut, radius, genişlik | `tailwind.config.ts` → anlamlı adla |
| Sözde öğe, maske, keyframe, çok katmanlı arka plan gereken görünüm | `components.css` sınıfı |
| Etiket varsayılanı | `base.css` |
| Geri kalan her şey | JSX içinde token'lı Tailwind sınıfı |

`components.css`'e sınıf eklemek istisnadır: Tailwind ile **yazılamayan** şeyler içindir. Tekrar eden Tailwind sınıf kümesi CSS sınıfı yapılmaz, **React bileşeni** yapılır.

## 3. Tailwind kuralları

- **R3 — Keyfi değer yok.** `text-[11px]`, `rounded-[24px]`, `w-[300px]`, `bg-foreground/[0.06]` yasak.
  - Ölçekte olan değeri kullan (`w-72`, `bg-foreground/5`).
  - Yoksa `tailwind.config.ts`'e **anlamlı adla** ekle, sonra kullan.
  - Keyfi seçici varyantı serbest: `[&_svg]:size-4`.
- **R5 — Ham renk yok.** `#hex`, `rgb()`, `hsl()`, `oklch()` bileşende yazılmaz. Her renk token'dan: `text-primary`, `bg-cta`, `border-hairline`.
- Saydamlık token renginden: `bg-primary/10`. Yeni saydam yüzey birden çok yerde lazımsa `tokens.css`'e değişken olur.
- Sınıf sırası: yerleşim → kutu → tipografi → renk → durum → odak → geçiş. Birleştirme her zaman `cn()` ile.
- Koşullu sınıf `cn(..., koşul && "sınıf")`. Dinamik sınıf adı (`` `text-${x}` ``) yasak: Tailwind siler.

## 4. Satır içi stil (R4)

Yalnızca çalışma anında hesaplanan değer için ve yalnızca **CSS değişkeni** olarak:

```tsx
<div className="h-full rounded-full bg-success w-fill" style={{ "--fill": `${percent}%` } as React.CSSProperties} />
```

Değişkeni okuyan kural `components.css`'te yazılır. `style={{ width: ... }}` yasak. Hareket (framer-motion `animate`) serbesttir: bu stil değil, durum animasyonudur.

## 5. Token ölçekleri

| Grup | Ad → değer |
|---|---|
| Yazı | `micro` 10 · `caption` 11 · `xs` 12 · `meta` 13 · `sm` 14 · `body` 15 · `base` 16 · `lg` 18 · `xl` 20 · `2xl` 24 · `title` 28 · `3xl` 30 · `headline` 36 · `display` 40 |
| Harf aralığı | `tracking-heading` −0.02em · `tracking-display` −0.03em |
| Radius | `sm` 10 · `md` 12 · `lg` 14 (kontrol) · `tile` 18 · `card` 20 · `panel` 24 · `sheet` 28 · `full` |
| Genişlik | `max-w-desktop` 1176 · `form` 420 · `dialog` 520 · `dialog-lg` 720 · `measure` 60ch · `measure-tight` 46ch |
| Katman | `z-nav` 40 · `z-overlay` 90 · `z-toast` 100 |
| Gölge | `shadow-glass` · `shadow-glass-lg` · `shadow-button` · `shadow-brand-soft` |
| Hareket | `ease-soft-out` (ana) · `ease-spring` · `transition-control` |

Ekleme kuralı: yeni değer en az iki yerde kullanılacaksa ve mevcut adımlardan biri ±2px içinde değilse eklenir. Yakınsa mevcut adım kullanılır.

## 6. Tema

- Her renk değişkeni `:root` ve `.dark` içinde **ikisinde birden** tanımlanır.
- Bileşen `dark:` varyantı yazmaz; fark token'da çözülür. İstisna: yalnızca karanlıkta değişen yapısal durum (ör. `.dark .brand-surface`), o da `components.css`'te.

## 7. Bileşenler

```
src/components/
  ui/        Genel ilkel parçalar (Button, Input, Modal, Avatar, Skeleton ...). Alan bilgisi yok.
  layout/    Uygulama kabuğu (gezinme, sayfa çerçevesi, aurora).
  project/   Birden çok sayfada kullanılan proje bileşenleri.
src/pages/<sayfa>/components/   Yalnızca o sayfaya ait parçalar.
```

- İki sayfa aynı parçayı kullanıyorsa `src/components/*`'a taşınır. Sayfa başka sayfanın klasöründen **import etmez**.
- Ortak parçalar her zaman barrel'dan alınır: `import { Button } from "@/components/ui"`.
- Bileşen kuralları (props, forwardRef, a11y): [components-guide.md](components-guide.md).

## 8. Erişilebilirlik ve hareket

- Odak halkası kaldırılmaz (`:focus-visible` base.css'te). Özel odak gerekiyorsa daha görünür olur, daha az değil.
- Metin kontrastı cam üzerinde de ≥ 4.5:1.
- Sadece `transform` ve `opacity` canlandırılır; `width/height/top/left` canlandırılmaz.
- `prefers-reduced-motion` utilities.css'te global olarak uygulanır; yeni sonsuz animasyon oraya eklenir.

## 9. Eski kod

`scripts/style-legacy.json` henüz taşınmamış dosyaları listeler. Denetim bu dosyalarda uyarır ama durdurmaz.

- Listeye **yeni dosya eklenmez**.
- Bir sayfa yeniden yazılırken ilgili dosyalar listeden çıkarılır ve kurallara uyar.
- Temizlenen dosya listede kalırsa denetim hata verir.

## 10. Bilinçli istisna

Satır sonuna `// style-ok: <neden>` yazılır. Neden zorunludur. Örnek: üçüncü taraf marka logosunun kendi renkleri (Google "G").
