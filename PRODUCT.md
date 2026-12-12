# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Giriş yapmış kullanıcılar (misafir yalnızca giriş/kayıt sayfalarını görür). Projesini paylaşır, ekip kurar, sprint ve görevlerle süreci yönetir; başkalarının herkese açık projelerini keşfeder, beğenir, yorum yapar ve katılma isteği gönderir. Roller: proje sahibi ve üye.

## Product Purpose

FikirHane, projelerin paylaşıldığı ve ekiple birlikte yönetildiği bir platformdur. Ekip, proje içinde fikir (özellik önerisi) sunar; fikirlere yorum ve beğeni yapılır, kabul/ret proje sahibindedir (ret notu zorunlu). Başarı: kişinin Panom'da kendisini bekleyen işi tek bakışta görmesi ve bir projeye katılma yolunun kısa olması.

## Operating Context

- Sayfalar: Giriş / Kayıt, Panom (bana atanan görevler, bekleyen istekler, fikirlerim, projelerim), Keşfet (herkese açık projeler), Projelerim, Proje detayı (Genel, Görevler/sprint, Fikirler, Ekip, Ayarlar), Profil (/u/:kullanıcıadı).
- Projeler herkese açık ya da özel olabilir; arşivlenebilir.
- Supabase ile kimlik doğrulama (e-posta/şifre, Google OAuth) ve veri.
- Türkçe arayüz.

## Capabilities and Constraints

- Stack: React 19, Vite, Tailwind 3, framer-motion, lucide-react, Supabase.
- Dark ve light mod zorunlu; varsayılan sistem tercihi, kullanıcı seçimi hatırlanır.
- Tüm renkler `src/styles/tokens.css` token'larından gelir; bileşenlerde ham renk yazılmaz. Stil kuralları `npm run check:styles` ile build'de denetlenir.
- Ortak bileşenler `src/components/{ui,layout,project}` altında; sayfalar buradan çeker.

## Brand Commitments

- Ad: FikirHane.
- Görsel dil: liquid glassmorphism, modern, premium; hareket minimal ve işlevsel (kısa geçişler, yükleme iskeletleri).
- Renk: 60-30-10 kuralı. "Duman & Mercan": 60 porselen / gece mürekkebi, 30 duman (kurşuni mavi-gri), 10 mercan (sayfa başına tek ana eylem ve rozetler). Mor ve lavanta tonları kullanılmaz.
- Arka plan: koddan üretilen, çok yavaş süzülen üç ışık kümesi (statik görsel yok).

## Evidence on Hand

- Topluluk sayısı gibi doğrulanmamış rakamlar arayüzde kullanılmaz.
- Gerçek kullanıcı fotoğrafı, referans veya logo dosyası yok; uydurulmamalı.

## Product Principles

1. İçerik önce gelir: arayüz projenin ve işin önüne geçmez, onu taşır.
2. Tek ana eylem: her ekranda mercan rengi yalnızca bir yerde parlar.
3. Hareket anlam taşır: animasyon durumu ve hiyerarşiyi anlatır, hareket azaltma tercihine uyar.
4. Her iki temada eşit kalite: dark mod light modun kopyası değil, kendi ışığıyla tasarlanır.

## Accessibility & Inclusion

- Metin kontrastı ≥ 4.5:1 (cam üzerinde de), görünür odak halkası, klavye ile erişim, `prefers-reduced-motion` desteği.
