import { useCallback, useEffect, useRef } from "react";

/**
 * Yatay kayan satırların kenarında solma gölgesi: yalnızca o yönde gizli içerik varken görünür.
 * Eleman `scroll-fade-x` sınıfını taşır; durum `data-fade` ("start" | "end" | "both") olarak yazılır
 * (stil: styles/utilities.css). Seçili öğeyi görünür alana kaydırmak için `revealActive` döner.
 */
export function useScrollFade<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);

  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const start = el.scrollLeft > 4;
    const end = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    if (start && end) el.dataset.fade = "both";
    else if (start) el.dataset.fade = "start";
    else if (end) el.dataset.fade = "end";
    else delete el.dataset.fade;
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    update();
    el.addEventListener("scroll", update, { passive: true });
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(update) : null;
    ro?.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      ro?.disconnect();
    };
  }, [update]);

  /** Seçili öğeyi satırın içinde görünür tutar (sayfayı kaydırmaz) */
  const revealActive = useCallback((selector: string) => {
    const el = ref.current;
    const item = el?.querySelector<HTMLElement>(selector);
    if (!el || !item) return;
    const left = item.offsetLeft - 16;
    const right = item.offsetLeft + item.offsetWidth + 16;
    if (left < el.scrollLeft) el.scrollTo({ left, behavior: "smooth" });
    else if (right > el.scrollLeft + el.clientWidth) el.scrollTo({ left: right - el.clientWidth, behavior: "smooth" });
  }, []);

  return { ref, revealActive };
}
