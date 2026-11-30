import React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export interface PageHeaderProps {
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

const EASE = [0.16, 1, 0.3, 1] as [number, number, number, number];

/**
 * Sayfa başlığı: başlık bulanıklıktan netleşir, açıklama ve eylem kısa
 * gecikmeyle takip eder. Tüm iç sayfalarda aynı giriş dili.
 */
export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  description,
  action,
  className,
}) => {
  return (
    <div
      className={cn(
        "flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6",
        className
      )}
    >
      {/* Mobilde sağ üstteki tema düğmesine yer: başlık onun altına girmez */}
      <div className="space-y-2 max-w-2xl pr-12 md:pr-0">
        <motion.h1
          initial={{ opacity: 0, y: 12, filter: "blur(8px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)", transitionEnd: { filter: "none" } }}
          transition={{ duration: 0.6, ease: EASE }}
          className="font-display text-3xl sm:text-headline md:text-display font-semibold tracking-display text-foreground leading-display"
        >
          {title}
        </motion.h1>
        {description && (
          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.08, ease: EASE }}
            className="text-sm sm:text-body text-muted-foreground leading-relaxed max-w-measure"
          >
            {description}
          </motion.p>
        )}
      </div>

      {action && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.14, ease: EASE }}
          className="self-start md:self-auto shrink-0 flex items-center"
        >
          {action}
        </motion.div>
      )}
    </div>
  );
};
