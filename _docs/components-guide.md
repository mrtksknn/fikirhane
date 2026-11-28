# FikirHane Tekrar Kullanılabilir (Reusable) Bileşen Geliştirme Kılavuzu

> Stil kuralları (token, CSS dosyaları, keyfi değer yasağı, klasör yapısı): [css-rules.md](css-rules.md). Görsel dil: [DESIGN.md](../DESIGN.md).

Bu kılavuz, **FikirHane** projesinde yeni bir UI bileşeni oluştururken uyulması zorunlu olan TypeScript kurallarını, isimlendirme standartlarını, mimari kalıpları ve erişilebilirlik yönergelerini içerir.

---

## 1. Dosya ve İsimlendirme Kuralları

| Öge | Kural | Örnek |
| :--- | :--- | :--- |
| **Bileşen Dosyası** | PascalCase | `Button.tsx`, `Card.tsx`, `Modal.tsx` |
| **Bileşen Fonksiyonu** | PascalCase (Dosya adı ile birebir aynı) | `export const Button = (...)` |
| **Props Interface Adı** | `[BileşenAdı]Props` | `interface ButtonProps`, `interface CardProps` |
| **Varyant / Tip Adları** | `[BileşenAdı]Variant`, `[BileşenAdı]Size` | `type ButtonVariant = "primary" \| "outline"` |
| **Yardımcı Fonksiyonlar**| camelCase | `getButtonVariants()`, `formatLabel()` |
| **Klasör Konumu** | Atomik ve genel UI için `src/components/ui/` | `src/components/ui/Input.tsx` |

---

## 2. TypeScript Kuralları ve Tip Güvenliği

### A. Native HTML Özelliklerini Miras Alma
Tüm UI bileşenleri, kullanıldıkları HTML etiketinin standart niteliklerini miras almalıdır. Framer Motion kullanılan bileşenlerde `HTMLMotionProps<"tag">` tercih edilmelidir:

```tsx
import { HTMLMotionProps } from "framer-motion";

export interface ButtonProps extends Omit<HTMLMotionProps<"button">, "children"> {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "destructive";
  size?: "sm" | "md" | "lg" | "icon";
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  children?: React.ReactNode;
}
```

### B. `any` Kullanımının Yasaklanması
`any` kesinlikle kabul edilmez. Bilinmeyen veri tiplerinde `unknown`, tip dönüşümlerinde `type guard`'lar, esnek yapılarda `generics` kullanılmalıdır.

### C. Ref İletimi (forwardRef)
DOM'a doğrudan erişim gereken (focus yönetimi, animasyon kütüphaneleri, form kütüphaneleri) tüm bileşenler `React.forwardRef` ile sarılmalı ve `displayName` atanmalıdır:

```tsx
export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = "text", ...props }, ref) => {
    return <input ref={ref} type={type} className={cn("...", className)} {...props} />;
  }
);
Input.displayName = "Input";
```

---

## 3. Dinamik Sınıf Yönetimi (`cn` Fonksiyonu)

Tüm bileşenler dışarıdan `className` prop'u kabul etmeli ve `src/lib/utils.ts` içindeki `cn()` fonksiyonuyla birleştirilmelidir. `tailwind-merge` sayesinde dışarıdan gelen sınıflar varsayılan stilleri güvenle ezebilir.

### Sınıf Sıralama Standardı:
1. **Yerleşim (Layout):** `inline-flex`, `flex`, `grid`, `relative`
2. **Kutu Modeli (Box Model):** `items-center`, `justify-center`, `p-4`, `m-2`, `w-full`
3. **Tipografi:** `text-sm`, `font-medium`, `text-center`
4. **Görsel & Renk:** `bg-primary`, `text-primary-foreground`, `rounded-lg`, `border`
5. **Durum & Etkileşim:** `hover:bg-primary-hover`, `active:scale-95`, `disabled:opacity-50`
6. **Odak & Erişilebilirlik:** `focus-visible:outline-none`, `focus-visible:ring-2`
7. **Geçişler:** `transition-colors`, `duration-200`

---

## 4. Bileşik Bileşen (Compound Component) Deseni

Birbirine bağımlı çok parçalı bileşenler (örneğin `Card`, `Modal`, `Tabs`) tek bir monolitik dosya içinde alt parçalara bölünerek sunulur:

```tsx
// Kullanım Ergonomisi:
<Card>
  <CardHeader>
    <CardTitle>Hesap Bilgileri</CardTitle>
    <CardDescription>Profil detaylarınızı buradan güncelleyin.</CardDescription>
  </CardHeader>
  <CardContent>
    <Input placeholder="E-posta" />
  </CardContent>
  <CardFooter>
    <Button variant="primary">Kaydet</Button>
  </CardFooter>
</Card>
```

**Avantajları:**
- Prop şişmesini (prop drilling / prop bloat) önler.
- Kullanıcıya maksimum yerleşim esnekliği sunar.
- Kod okunabilirliğini ve bakım kolaylığını maksimize eder.

---

## 5. Erişilebilirlik (a11y) Standartları

1. **Görünür Odak Halkası (Focus Ring):** Etkileşimli tüm elemanlarda klavye kullanıcıları için focus ring mutlaka bulunmalıdır:
   ```css
   focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2
   ```
2. **Yüklenme Durumu (Loading State):** `isLoading` true olduğunda `aria-busy="true"` eklenmeli ve tıklama eylemi engellenmelidir (`disabled={disabled || isLoading}`).
3. **İkon Erişilebilirliği:** Yalnızca ikon içeren butonlarda mutlaka `aria-label` tanımlanmalıdır.

---

## 6. Yeni Bileşen Doğrulama Kontrol Listesi (Checklist)

Yeni bir bileşen yazdığınızda aşağıdaki maddeleri kontrol edin:
- [ ] Bileşen `src/components/ui/` altında PascalCase adıyla oluşturuldu mu?
- [ ] `className` prop'u alıp `cn()` fonksiyonu ile harmanlandı mı?
- [ ] Props interface'i standart HTML özelliklerini genişletiyor mu?
- [ ] Hover ve Tap durumları için Framer Motion mikro etkileşimi eklendi mi?
- [ ] Dark Mode ve Light Mode için renk değişkenleri doğru uygulandı mı?
- [ ] Gereksiz `any` tipi kullanılmadı mı?
- [ ] `displayName` tanımlandı mı?
