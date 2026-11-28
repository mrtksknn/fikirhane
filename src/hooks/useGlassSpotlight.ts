import { useEffect } from "react";

/**
 * Tüm `.glass-panel` yüzeylerinde imleci takip eden ışığı yönetir.
 *
 * Tek bir pointermove dinleyicisi: imlecin altındaki en yakın cam paneli
 * bulur, `--mx / --my` değişkenlerini yazar ve `data-lit` ile ışığı yakar.
 * Işığın çizimi components.css → `.glass-panel::before / ::after` içindedir.
 * Dokunmatik cihazlarda ve hareket azaltma tercihinde çalışmaz.
 */
export function useGlassSpotlight() {
  useEffect(() => {
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!finePointer || reduceMotion) return;

    let lit: HTMLElement | null = null;
    let frame = 0;
    let lastEvent: PointerEvent | null = null;

    const update = () => {
      frame = 0;
      const e = lastEvent;
      if (!e) return;
      const target = e.target instanceof Element ? e.target : null;
      const panel = target?.closest<HTMLElement>(".glass-panel") ?? null;

      if (panel !== lit) {
        lit?.removeAttribute("data-lit");
        lit = panel;
        lit?.setAttribute("data-lit", "");
      }
      if (panel) {
        const r = panel.getBoundingClientRect();
        panel.style.setProperty("--mx", `${e.clientX - r.left}px`);
        panel.style.setProperty("--my", `${e.clientY - r.top}px`);
      }
    };

    const onMove = (e: PointerEvent) => {
      lastEvent = e;
      if (!frame) frame = requestAnimationFrame(update);
    };
    const onLeave = () => {
      lit?.removeAttribute("data-lit");
      lit = null;
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      cancelAnimationFrame(frame);
      onLeave();
    };
  }, []);
}
