import React, { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { CheckCircle2, Circle, CircleDashed, FolderKanban, Lightbulb, ThumbsUp } from "lucide-react";
import { AvatarStack, Avatar } from "@/components/ui";
import { StageBadge } from "@/components/project";
import { cn } from "@/lib/utils";

const EASE = [0.23, 1, 0.32, 1] as [number, number, number, number];

/** Örnek ekip: yalnızca baş harfler (gerçek kişi değil) */
const TEAM = ["M K", "A Y", "D T", "E S"];

const row = (i: number) => ({
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6, delay: 0.55 + i * 0.08, ease: EASE },
});

/**
 * Giriş sahnesinin imza anı: ürünün kendi parçalarıyla kurulmuş küçük bir proje.
 * Açıldıktan kısa süre sonra bir görev tamamlanır, bir fikir oy alıp kabul edilir:
 * "fikirden projeye, ekiple birlikte" tek bakışta görünür.
 * Hareket azaltılmışsa son hali doğrudan gösterilir.
 */
export const ProductPreview: React.FC<{ className?: string }> = ({ className }) => {
  const reduceMotion = useReducedMotion();
  const [settled, setSettled] = useState(Boolean(reduceMotion));

  useEffect(() => {
    if (reduceMotion) return;
    const timer = window.setTimeout(() => setSettled(true), 1900);
    return () => window.clearTimeout(timer);
  }, [reduceMotion]);

  return (
    <figure className={cn("w-full", className)}>
      <figcaption className="sr-only">
        Örnek proje görünümü: dört kişilik bir ekip, görevleri paylaşıyor ve ekipten gelen bir fikri kabul ediyor.
      </figcaption>

      <div aria-hidden="true" className="glass-panel rounded-panel p-4 sm:p-5">
        {/* Proje başlığı */}
        <motion.div {...row(0)} className="flex items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-tile bg-primary-soft text-primary">
            <FolderKanban className="size-4.5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-base font-semibold tracking-heading text-foreground">Mahalle Takas</p>
            <p className="text-xs text-muted-foreground">4 üye · 12 görev</p>
          </div>
          <div className="flex flex-col items-end gap-1.5">
            <StageBadge stage="aktif" />
            <AvatarStack names={TEAM} max={3} size="sm" />
          </div>
        </motion.div>

        {/* Görevler */}
        <div className="mt-4 space-y-1.5">
          <motion.div {...row(1)} className="flex items-center gap-3 rounded-tile bg-foreground/5 px-3 py-2.5">
            {/* Çıkış animasyonu yok: yeni ikon yerinde büyüyerek belirir (takılı kalan kopya olmaz) */}
            {settled ? (
              <motion.span
                key="done"
                initial={{ scale: 0.4, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 520, damping: 22 }}
                className="inline-flex text-success"
              >
                <CheckCircle2 className="size-4" />
              </motion.span>
            ) : (
              <Circle className="size-4 text-muted-foreground" />
            )}
            <span
              className={cn(
                "flex-1 truncate text-sm transition-colors duration-300",
                settled ? "text-muted-foreground line-through decoration-muted-foreground/50" : "text-foreground"
              )}
            >
              Giriş ekranı tasarımı
            </span>
            <span className="text-xs tabular-nums text-muted-foreground">3 gün</span>
            <Avatar name="M K" size="sm" />
          </motion.div>

          <motion.div {...row(2)} className="flex items-center gap-3 rounded-tile bg-foreground/5 px-3 py-2.5">
            <CircleDashed className="size-4 text-primary" />
            <span className="flex-1 truncate text-sm text-foreground">Harita görünümü</span>
            <span className="rounded-full border border-warning/25 bg-warning/10 px-2 py-0.5 text-caption font-semibold text-warning">
              Yüksek
            </span>
            <Avatar name="A Y" size="sm" />
          </motion.div>
        </div>

        {/* Ekip fikri */}
        <motion.div
          {...row(3)}
          className="mt-3 flex items-center gap-3 rounded-tile border border-hairline px-3 py-2.5"
        >
          <Lightbulb className="size-4 text-accent-strong" />
          <span className="flex-1 truncate text-sm text-foreground">Karanlık mod önerisi</span>
          <span className="inline-flex items-center gap-1 text-xs tabular-nums text-muted-foreground">
            <ThumbsUp className="size-3.5" />
            <motion.span
              key={settled ? 12 : 11}
              initial={settled ? { y: 6, opacity: 0 } : false}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.3, ease: EASE }}
              className="inline-block w-4 text-right"
            >
              {settled ? 12 : 11}
            </motion.span>
          </span>
          {settled && (
            <motion.span
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.4, delay: 0.25, ease: EASE }}
              className="rounded-full border border-success/25 bg-success/10 px-2 py-0.5 text-caption font-semibold text-success"
            >
              Kabul edildi
            </motion.span>
          )}
        </motion.div>
      </div>
    </figure>
  );
};
