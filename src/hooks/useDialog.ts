import { useEffect, useRef } from "react";

/**
 * Modal davranışlarının tek kaynağı:
 *  - Escape ile kapanır
 *  - Açılınca ilk form alanına (ya da paneline) odaklanır
 *  - Tab, panel içinde döner (odak dışarı kaçmaz)
 *  - Arkadaki sayfa kaymaz
 *  - Kapanınca odak, modalı açan öğeye geri döner
 *
 * Kullanım: const panelRef = useDialog(isOpen, onClose);
 *           <div ref={panelRef} role="dialog" aria-modal="true" tabIndex={-1}>
 */
export function useDialog<T extends HTMLElement = HTMLDivElement>(
  isOpen: boolean,
  onClose: () => void
) {
  const panelRef = useRef<T>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return;
    const opener = document.activeElement as HTMLElement | null;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";

    const focusables = () =>
      Array.from(
        panelRef.current?.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
        ) ?? []
      );

    // Animasyon başladıktan sonra odakla
    const t = window.setTimeout(() => {
      const first = panelRef.current?.querySelector<HTMLElement>("input, textarea, select");
      (first ?? panelRef.current)?.focus();
    }, 60);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (e.key !== "Tab") return;
      const items = focusables();
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      opener?.focus?.();
    };
  }, [isOpen]);

  return panelRef;
}
