import React, { useEffect, useRef } from "react";

/**
 * FikirHane canlı arka planı — tamamen koddan üretilir, görsel dosyası yok.
 *
 * Katmanlar (alttan üste):
 *   1. Taban gradyanı      --aurora-base
 *   2. Dört ışık küresi    --aurora-1..4 (kobalt, camgöbeği, kıvılcım, gök);
 *                          yalnızca transform ile yavaşça süzülür
 *   3. İmleç hüzmesi       hassas işaretçide imleci gecikmeli takip eder
 *   4. Nokta ızgarası      cam katmanlarına derinlik zemini
 *   5. Vinyet + film greni banding'i önler, malzeme hissi verir
 *
 * Renkler tokens.css'ten gelir; light/dark geçişinde kendiliğinden değişir.
 * prefers-reduced-motion: küreler durur, imleç hüzmesi gizlenir.
 */
export const AuroraBackground: React.FC = () => {
  const cursorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = cursorRef.current;
    if (!el) return;

    const finePointer = window.matchMedia("(pointer: fine)").matches;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!finePointer || reduceMotion) {
      el.style.display = "none";
      return;
    }

    let targetX = window.innerWidth * 0.5;
    let targetY = window.innerHeight * 0.3;
    let x = targetX;
    let y = targetY;
    let frame = 0;

    const tick = () => {
      // Yaylı gecikme: hüzme imleci yumuşakça yakalar
      x += (targetX - x) * 0.06;
      y += (targetY - y) * 0.06;
      el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      if (Math.abs(targetX - x) > 0.5 || Math.abs(targetY - y) > 0.5) {
        frame = requestAnimationFrame(tick);
      } else {
        frame = 0;
      }
    };

    const onMove = (e: PointerEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
      if (!frame) frame = requestAnimationFrame(tick);
    };

    el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div className="aurora" aria-hidden="true">
      <div className="aurora-blob aurora-blob--4" />
      <div className="aurora-blob aurora-blob--1" />
      <div className="aurora-blob aurora-blob--2" />
      <div className="aurora-blob aurora-blob--3" />
      <div ref={cursorRef} className="aurora-cursor" />
      <div className="aurora-grid" />
      <div className="aurora-vignette" />
      <div className="aurora-grain" />
    </div>
  );
};
