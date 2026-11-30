import React, { useEffect, useState } from "react";
import { animate, motion, useMotionValue, useTransform, type PanInfo } from "framer-motion";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SwipeActionProps {
  /** Satır yeterince sağa kaydırılıp bırakılınca çalışır */
  onAction: () => void;
  /** Arkada beliren eylem adı (ör. "Tamamla") */
  label: string;
  disabled?: boolean;
  className?: string;
  children: React.ReactNode;
}

const THRESHOLD = 88;

/** Dokunmatik (kaba işaretçi) cihaz mı — kaydırma yalnızca orada açılır, fareyle sürüklenmez */
const useCoarsePointer = () => {
  const [coarse, setCoarse] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(pointer: coarse)");
    const update = () => setCoarse(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return coarse;
};

/**
 * Uygulamalardaki gibi "sağa kaydır → eylem" satırı (telefon ve tablet).
 * Arkadaki yeşil alan kaydırdıkça belirir; eşik geçilmeden bırakılırsa yerine yaylanır.
 * Dikey kaydırmayla çakışmaz (yön kilidi). Klavye ve fare kullanıcıları satırdaki düğmeyi kullanır.
 */
export const SwipeAction: React.FC<SwipeActionProps> = ({ onAction, label, disabled, className, children }) => {
  const coarse = useCoarsePointer();
  const x = useMotionValue(0);
  const reveal = useTransform(x, [0, THRESHOLD], [0, 1]);
  const iconScale = useTransform(x, [THRESHOLD * 0.6, THRESHOLD], [0.7, 1]);
  const enabled = coarse && !disabled;

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x >= THRESHOLD) {
      animate(x, THRESHOLD + 24, { duration: 0.12 }).then(() => {
        onAction();
        animate(x, 0, { type: "spring", stiffness: 500, damping: 40 });
      });
    } else {
      animate(x, 0, { type: "spring", stiffness: 500, damping: 40 });
    }
  };

  return (
    <div className={cn("relative overflow-hidden rounded-lg", className)}>
      {enabled && (
        <motion.div
          className="swipe-reveal absolute inset-0 flex items-center gap-2 rounded-lg pl-4 text-sm font-semibold text-success-foreground"
          style={{ opacity: reveal }} // style-ok: framer-motion hareket değeri (kaydırma miktarına bağlı)
          aria-hidden="true"
        >
          <motion.span style={{ scale: iconScale }} className="inline-flex"> {/* style-ok: framer-motion hareket değeri */}
            <Check className="size-5" />
          </motion.span>
          {label}
        </motion.div>
      )}
      <motion.div
        drag={enabled ? "x" : false}
        dragDirectionLock
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={{ left: 0, right: 0.9 }}
        dragMomentum={false}
        onDragEnd={onDragEnd}
        style={{ x }} // style-ok: framer-motion sürükleme konumu
        className="relative"
      >
        {children}
      </motion.div>
    </div>
  );
};
