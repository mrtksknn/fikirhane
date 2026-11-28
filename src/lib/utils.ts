import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/**
 * tailwind-merge, tailwind.config.ts'teki özel token'ları tanımazsa onları yanlış
 * gruba koyar. Örn. "text-caption" renk sanılır ve aynı öğedeki "text-success"
 * onu siler. Buradaki liste tailwind.config.ts ile AYNI kalmalı.
 */
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [{ text: ["micro", "caption", "meta", "body", "title", "headline", "display", "hero"] }],
      tracking: [{ tracking: ["heading", "display"] }],
      leading: [{ leading: ["display"] }],
      rounded: [{ rounded: ["tile", "card", "panel", "sheet"] }],
      shadow: [{ shadow: ["glass", "glass-lg", "button", "brand-soft", "glow"] }],
      z: [{ z: ["nav", "overlay", "toast"] }],
      "max-w": [{ "max-w": ["desktop", "form", "dialog", "dialog-lg", "measure", "measure-tight"] }],
      "max-h": [{ "max-h": ["dialog"] }],
      "stroke-w": [{ stroke: ["bold"] }],
      transition: [{ transition: ["control"] }],
    },
  },
});

/**
 * Birden fazla sınıf adını (string, nesne, dizi, koşullu ifadeler) clsx ile
 * harmanlayıp tailwind-merge ile çakışan Tailwind utility sınıflarını çözen yardımcı fonksiyon.
 *
 * @example
 * cn("px-4 py-2", isPrimary && "bg-primary text-white", className)
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
