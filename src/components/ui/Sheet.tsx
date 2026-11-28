import React, { useId } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useDialog } from "@/hooks";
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
}

const EASE = [0.16, 1, 0.3, 1] as [number, number, number, number];

/**
 * Sağdan açılan cam panel (görev detayı gibi). Arkadaki sayfa hafifçe görünür kalır.
 * Escape ile kapanır, odak içeride döner (useDialog). Mobilde tam genişlik.
 */
export const Sheet: React.FC<SheetProps> = ({ isOpen, onClose, title, meta, children, footer }) => {
  const panelRef = useDialog(isOpen, onClose);
  const headingId = useId();
  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-overlay flex justify-end">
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
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%", transition: { duration: 0.2, ease: [0.4, 0, 1, 1] } }}
            transition={{ duration: 0.4, ease: EASE }}
            className="glass-popover relative z-10 flex h-full w-full max-w-dialog flex-col focus:outline-none sm:m-3 sm:h-auto sm:rounded-sheet"
          >
            <div className="flex items-start justify-between gap-4 border-b border-hairline px-6 pb-4 pt-6">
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
