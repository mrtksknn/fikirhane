import React, { useId } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useDragControls } from "framer-motion";
import { X } from "lucide-react";
import { useDialog } from "@/hooks";
import { cn } from "@/lib/utils";
import { Button } from "./Button";

export interface SheetProps {
  isOpen: boolean;
  onClose: () => void;
  title: React.ReactNode;
  /** Başlığın üstünde küçük bağlam (ör. görev kodu) — başlık değildir, düz metin */
  meta?: React.ReactNode;
  children: React.ReactNode;
  /** Alt sabit eylem çubuğu */
  footer?: React.ReactNode;
  /** "bottom": telefonda alttan açılır, tutamaktan aşağı çekince kapanır */
  side?: "right" | "bottom";
}

const EASE = [0.16, 1, 0.3, 1] as [number, number, number, number];

/**
 * Sağdan açılan cam panel (görev detayı gibi). Arkadaki sayfa hafifçe görünür kalır.
 * Escape ile kapanır, odak içeride döner (useDialog). Mobilde tam genişlik.
 * side="bottom": alttan açılan panel (telefon); aşağı sürükleyince ya da arkaya dokununca kapanır.
 */
export const Sheet: React.FC<SheetProps> = ({ isOpen, onClose, title, meta, children, footer, side = "right" }) => {
  const bottom = side === "bottom";
  // Yalnız tutamak ve başlıktan sürüklenir; içerik kendi içinde rahatça kayar
  const drag = useDragControls();
  const startDrag = bottom ? (e: React.PointerEvent) => drag.start(e) : undefined;
  const panelRef = useDialog(isOpen, onClose);
  const headingId = useId();
  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div className={cn("fixed inset-0 z-overlay flex", bottom ? "items-end" : "justify-end")}>
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-overlay"
          />
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={headingId}
            tabIndex={-1}
            initial={bottom ? { y: "100%" } : { x: "100%" }}
            animate={bottom ? { y: 0 } : { x: 0 }}
            exit={{ ...(bottom ? { y: "100%" } : { x: "100%" }), transition: { duration: 0.2, ease: [0.4, 0, 1, 1] } }}
            transition={{ duration: 0.4, ease: EASE }}
            drag={bottom ? "y" : false}
            dragControls={drag}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, info) => {
              if (bottom && (info.offset.y > 100 || info.velocity.y > 600)) onClose();
            }}
            className={cn(
              "glass-popover relative z-10 flex w-full flex-col focus:outline-none",
              bottom ? "sheet-bottom max-h-dialog rounded-t-sheet" : "h-full max-w-dialog sm:m-3 sm:h-auto sm:rounded-sheet"
            )}
          >
            {bottom && (
              <span onPointerDown={startDrag} className="touch-none pb-1 pt-2.5" aria-hidden="true">
                <span className="mx-auto block h-1 w-10 rounded-full bg-foreground/25" />
              </span>
            )}
            <div
              onPointerDown={startDrag}
              className={cn(bottom && "touch-none", "flex items-start justify-between gap-4 border-b border-hairline px-6 pb-4", bottom ? "pt-2" : "pt-6")}
            >
              <div className="min-w-0 space-y-1">
                {meta && <p className="text-xs font-medium text-muted-foreground">{meta}</p>}
                <h2 id={headingId} className="font-display text-xl font-semibold tracking-heading text-foreground">
                  {title}
                </h2>
              </div>
              <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="Kapat" className="-mr-2">
                <X />
              </Button>
            </div>
            <div className="no-scrollbar flex-1 overflow-y-auto px-6 py-5">{children}</div>
            {footer && <div className="flex items-center justify-between gap-2 border-t border-hairline px-6 py-4">{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
};
