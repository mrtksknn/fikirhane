import React, { useId } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useDialog } from "@/hooks";
import { Button } from "./Button";

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
  /** Alt eylem çubuğu (Vazgeç / Kaydet) */
  footer?: React.ReactNode;
  /** Panel genişliği: sm 420 · md 520 · lg 720 */
  size?: "sm" | "md" | "lg";
  className?: string;
}

const EASE = [0.16, 1, 0.3, 1] as [number, number, number, number];
const SIZES = { sm: "max-w-form", md: "max-w-dialog", lg: "max-w-dialog-lg" };

/**
 * FikirHane genel modalı: cam panel, body'ye portal, Escape ile kapanır,
 * odak içeride döner (useDialog). Mobilde alttan açılan sayfa gibi davranır.
 *
 *   <Modal isOpen={open} onClose={close} title="Yeni görev" footer={<…/>}>
 *     <form>…</form>
 *   </Modal>
 */
export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
  className,
}) => {
  const panelRef = useDialog(isOpen, onClose);
  const headingId = useId();

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-overlay flex items-end sm:items-center justify-center p-3 sm:p-4">
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={onClose}
            className="fixed inset-0 bg-overlay backdrop-blur-sm"
          />
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={headingId}
            tabIndex={-1}
            initial={{ opacity: 0, scale: 0.96, y: 24, filter: "blur(6px)" }}
            animate={{ opacity: 1, scale: 1, y: 0, filter: "blur(0px)", transitionEnd: { filter: "none" } }}
            exit={{ opacity: 0, scale: 0.97, y: 12, transition: { duration: 0.18 } }}
            transition={{ duration: 0.45, ease: EASE }}
            className={cn(
              "relative z-10 w-full rounded-sheet glass-popover p-6 sm:p-7 max-h-dialog overflow-y-auto no-scrollbar focus:outline-none",
              SIZES[size],
              className
            )}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <h2 id={headingId} className="font-display text-xl font-semibold tracking-heading text-foreground">
                  {title}
                </h2>
                {description && <p className="text-sm text-muted-foreground">{description}</p>}
              </div>
              <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="Kapat" className="-mr-2 -mt-1">
                <X />
              </Button>
            </div>

            <div className="pt-5">{children}</div>

            {footer && (
              <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 pt-6">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
};
