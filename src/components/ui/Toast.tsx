import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./Button";

export type ToastType = "success" | "info" | "error";

export interface ToastMessage {
  id: string;
  type: ToastType;
  title?: string;
  message: string;
  duration?: number;
  /** İsteğe bağlı tek eylem (ör. "Geri al"); tıklanınca bildirim kapanır */
  action?: { label: string; onClick: () => void };
}

type ToastListener = (toasts: ToastMessage[]) => void;

class ToastManager {
  private listeners: ToastListener[] = [];
  private toasts: ToastMessage[] = [];

  subscribe(listener: ToastListener) {
    this.listeners.push(listener);
    listener(this.toasts);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notify() {
    this.listeners.forEach((listener) => listener([...this.toasts]));
  }

  show(message: string, type: ToastType = "info", title?: string, duration = 3200, action?: ToastMessage["action"]) {
    const id = `toast-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const newToast: ToastMessage = { id, message, type, title, duration, action };
    this.toasts.push(newToast);
    this.notify();

    if (duration > 0) {
      setTimeout(() => {
        this.dismiss(id);
      }, duration);
    }
  }

  dismiss(id: string) {
    this.toasts = this.toasts.filter((t) => t.id !== id);
    this.notify();
  }

  success(message: string, title?: string, duration?: number) {
    this.show(message, "success", title, duration);
  }

  info(message: string, title?: string, duration?: number) {
    this.show(message, "info", title, duration);
  }

  error(message: string, title?: string, duration?: number) {
    this.show(message, "error", title, duration);
  }

  /** Eylemli bildirim: geri alınabilir işlemler için (varsayılan 5 sn) */
  withAction(message: string, action: NonNullable<ToastMessage["action"]>, type: ToastType = "success", duration = 5000) {
    this.show(message, type, undefined, duration, action);
  }
}

export const toast = new ToastManager();

export const ToastContainer: React.FC = () => {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    return toast.subscribe((updated) => {
      setToasts(updated);
    });
  }, []);

  return (
    <div
      aria-live="polite"
      // Masaüstünde üstte; telefonda uygulamalardaki gibi altta, sekme çubuğunun üstünde
      className="toast-stack fixed left-1/2 -translate-x-1/2 z-toast flex flex-col items-center gap-2 pointer-events-none w-full max-w-md px-4"
    >
      <AnimatePresence mode="popLayout">
        {toasts.map((item) => {
          const isSuccess = item.type === "success";
          const isError = item.type === "error";

          return (
            <motion.div
              key={item.id}
              layout
              initial={{ opacity: 0, y: -24, scale: 0.92, filter: "blur(6px)" }}
              animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)", transitionEnd: { filter: "none" } }}
              exit={{ opacity: 0, y: -16, scale: 0.94, filter: "blur(4px)" }}
              transition={{ type: "spring", stiffness: 450, damping: 32 }}
              className={cn(
                "pointer-events-auto flex items-center gap-3 px-4 py-2.5 rounded-full",
                "glass-popover", // components.css
                "text-xs sm:text-sm font-medium text-foreground select-none"
              )}
            >
              {/* İkon */}
              <div
                className={cn(
                  "size-5 rounded-full flex items-center justify-center shrink-0",
                  isSuccess && "bg-success/15 text-success",
                  isError && "bg-destructive/15 text-destructive",
                  !isSuccess && !isError && "bg-primary/15 text-primary"
                )}
              >
                {isSuccess ? (
                  <CheckCircle2 className="w-3.5 h-3.5 stroke-bold" />
                ) : isError ? (
                  <AlertCircle className="w-3.5 h-3.5 stroke-bold" />
                ) : (
                  <Info className="w-3.5 h-3.5 stroke-bold" />
                )}
              </div>

              {/* Mesaj */}
              <div className="flex flex-col pr-1">
                {item.title && (
                  <span className="font-semibold text-xs text-foreground leading-tight">
                    {item.title}
                  </span>
                )}
                <span className="leading-tight text-foreground/90">{item.message}</span>
              </div>

              {item.action && (
                <button
                  type="button"
                  onClick={() => {
                    item.action!.onClick();
                    toast.dismiss(item.id);
                  }}
                  className="shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold text-primary hover:bg-primary/10"
                >
                  {item.action.label}
                </button>
              )}

              {/* Kapat Butonu */}
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => toast.dismiss(item.id)}
                aria-label="Bildirimi kapat"
                className="-mr-2 ml-0.5 rounded-full"
              >
                <X />
              </Button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};
