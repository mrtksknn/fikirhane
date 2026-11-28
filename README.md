# FikirHane

Projelerin paylaşıldığı ve ekiple birlikte yönetildiği platform: proje aç, ekip kur, sprint ve görevlerle işi böl, proje içi fikirleri tartış, Panom'da kendi işini takip et. Türkçe arayüz, liquid glass tasarım, açık/koyu tema.

## Teknoloji

React 19 · Vite · TypeScript · Tailwind CSS 3 · framer-motion · Supabase (Auth, Postgres, RLS, RPC)

## Yerelde çalıştırma

```bash
npm install
cp .env.example .env.local   # Supabase adresini ve anon anahtarını yaz
npm run dev                  # http://localhost:5173
```

`npm run build` önce stil denetimini (`npm run check:styles`), sonra tür denetimini çalıştırır.

## Veritabanı

Supabase SQL betikleri `_docs/` klasöründe. Çalıştırma sırası ve kuralları: [`_docs/supabase_README.md`](_docs/supabase_README.md). Testler `_docs/tests/` altında; her blok `ROLLBACK` ile biter.

## Yayın (Vercel)

- Çatı: Vite, çıktı klasörü `dist` (`vercel.json`).
- Ortam değişkenleri: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.
- Canlı adres, Supabase → Authentication → URL Configuration'da Site URL ve Redirect URLs listesine eklenmelidir.

## Belgeler

- [`PRODUCT.md`](PRODUCT.md) — ürün, kullanıcılar, ilkeler
- [`DESIGN.md`](DESIGN.md) — tasarım sistemi
- [`_docs/mvp-plan.md`](_docs/mvp-plan.md) — MVP planı
- [`_docs/css-rules.md`](_docs/css-rules.md), [`_docs/components-guide.md`](_docs/components-guide.md) — stil ve bileşen kuralları
