import type { Config } from "tailwindcss";

const config: Config = {
  // hover: yalnızca gerçek imleçli cihazlarda (dokunmatikte yapışmaz)
  future: { hoverOnlyWhenSupported: true },
  darkMode: ["class"],
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    /*
     * TOKEN ÖLÇEKLERİ — kod içinde keyfi değer ([..]) yazılmaz; ihtiyaç varsa
     * önce buraya anlamlı adla eklenir (_docs/css-rules.md). Denetim: npm run check:styles
     */
    extend: {
      // Yazı ölçeği: Tailwind varsayılanları (xs 12 · sm 14 · base 16 · lg 18 · xl 20 · 2xl 24)
      // + aradaki arayüz boyları. Uygulama gövdesi "dengeli" yoğunlukta sm (14px).
      fontSize: {
        micro: ["0.625rem", { lineHeight: "0.875rem" }], //   10px  sayaç, mini rozet
        caption: ["0.6875rem", { lineHeight: "1rem" }], //    11px  etiket, üst başlık
        meta: ["0.8125rem", { lineHeight: "1.25rem" }], //    13px  ikincil bilgi
        body: ["0.9375rem", { lineHeight: "1.5rem" }], //     15px  okunan metin
        title: ["1.75rem", { lineHeight: "2.125rem" }], //    28px  sayfa başlığı
        headline: ["2.25rem", { lineHeight: "2.5rem" }], //   36px  büyük başlık
        display: ["2.5rem", { lineHeight: "1.05" }], //       40px  büyük başlık
        hero: ["3.25rem", { lineHeight: "1.04" }], //         52px  yalnızca giriş sahnesi
      },
      letterSpacing: {
        heading: "-0.02em", // başlıklar
        display: "-0.03em", // büyük başlıklar
      },
      lineHeight: {
        display: "1.05",
      },
      maxWidth: {
        desktop: "1176px", // uygulama içerik genişliği
        form: "26.25rem", // 420px  giriş / tek sütun form
        dialog: "32.5rem", // 520px  modal
        "dialog-lg": "45rem", // 720px  geniş modal
        measure: "60ch", // okunan paragraf
        "measure-tight": "46ch", // kısa açıklama
      },
      maxHeight: {
        dialog: "92vh", // modal: ekrandan taşmaz, içi kayar
      },
      spacing: {
        "4.5": "1.125rem", // 18px  ikon kutusu
      },
      zIndex: {
        nav: "var(--z-nav)",
        overlay: "var(--z-overlay)",
        toast: "var(--z-toast)",
      },
      strokeWidth: {
        bold: "2.5",
      },
      transitionProperty: {
        control: "background-color, border-color, color, box-shadow, opacity, transform, filter",
      },
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        well: "hsl(var(--well))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
          hover: "hsl(var(--primary-hover))",
          soft: "hsl(var(--primary-soft))",
        },
        success: {
          DEFAULT: "hsl(var(--success))",
          foreground: "hsl(var(--success-foreground))",
        },
        warning: {
          DEFAULT: "hsl(var(--warning))",
          foreground: "hsl(var(--warning-foreground))",
        },
        // Cam yüzeylerdeki ince ayırıcı (tokens.css → --glass-hairline)
        hairline: "var(--glass-hairline)",
        // Modal arkası karartma (tokens.css → --overlay)
        overlay: "var(--overlay)",
        // İskelet zemini (tokens.css → --skeleton-base)
        skeleton: "var(--skeleton-base)",
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
          hover: "hsl(var(--secondary-hover))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
          strong: "hsl(var(--accent-strong))",
          hover: "hsl(var(--accent-hover))",
        },
        // 10% — sayfa başına tek ana eylem (tokens.css → --cta)
        cta: {
          DEFAULT: "hsl(var(--cta))",
          foreground: "hsl(var(--cta-foreground))",
          hover: "hsl(var(--cta-hover))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        surface: {
          50: "hsl(var(--surface-50))",
          100: "hsl(var(--surface-100))",
          200: "hsl(var(--surface-200))",
          300: "hsl(var(--surface-300))",
          800: "hsl(var(--surface-800))",
          900: "hsl(var(--surface-900))",
        },
      },
      borderRadius: {
        sm: "calc(var(--radius) - 4px)", // 6px
        md: "calc(var(--radius) - 2px)", // 8px
        lg: "var(--radius)", //            10px  kontrol
        tile: "var(--radius-tile)", //     12px
        card: "var(--radius-card)", //     14px
        panel: "var(--radius-panel)", //   16px
        sheet: "var(--radius-sheet)", //   20px
      },
      fontFamily: {
        sans: ["var(--font-sans)"],
        display: ["var(--font-display)"],
      },
      boxShadow: {
        "glass": "var(--glass-shadow)",
        "glass-lg": "var(--glass-shadow-lg)",
        // Ana (primary) buton için ofsetli, yumuşak derinlik
        // Eski sayfalar hâlâ kullanıyor (my-ideas); yeni bileşenlerde kullanmayın
        "glow": "0 0 20px -5px hsl(var(--primary) / 0.4)",
        // Nötr, ofsetli derinlik — renkli parlama yok
        "button": "0 1px 2px 0 hsl(var(--foreground) / 0.12), 0 4px 12px -4px hsl(var(--foreground) / 0.18)",
        // Seçili kobalt öğe (sekme, segment) altındaki yumuşak ışık
        "brand-soft": "0 1px 2px hsl(var(--foreground) / 0.06), 0 6px 16px -8px hsl(var(--primary) / 0.45)",
      },
      transitionTimingFunction: {
        "spring": "cubic-bezier(0.175, 0.885, 0.32, 1.275)",
        "soft-out": "cubic-bezier(0.16, 1, 0.3, 1)",
      },
    },
  },
  plugins: [],
};

export default config;
