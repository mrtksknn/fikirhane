import React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export interface BrandMarkProps {
  className?: string;
  /** Kıvılcımın üzerine gelindiğinde parlaması */
  animated?: boolean;
}

/**
 * FikirHane işareti: kobalt cam kare içinde, köşesinden kıvılcım saçan
 * bir fikir (ampul değil — dört kollu kıvılcım). public/favicon.svg ile aynı çizim.
 */
export const BrandMark: React.FC<BrandMarkProps> = ({ className, animated = true }) => (
  <span
    className={cn(
      "brand-surface relative inline-flex size-8 shrink-0 items-center justify-center rounded-sm text-primary-foreground",
      className
    )}
    aria-hidden="true"
  >
    <svg viewBox="0 0 32 32" className="size-3/4" fill="none">
      {/* "F" harfinin gövdesi: fikir hanesinin kapısı */}
      <path
        d="M10 25V9.5A2.5 2.5 0 0 1 12.5 7H20"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path d="M10 16.5h7" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      {/* Kıvılcım */}
      <motion.path
        d="M24 10.5c.35 1.9 1.1 2.65 3 3-1.9.35-2.65 1.1-3 3-.35-1.9-1.1-2.65-3-3 1.9-.35 2.65-1.1 3-3Z"
        className="fill-accent"
        initial={animated ? { scale: 0, rotate: -45 } : false}
        animate={animated ? { scale: [0, 1.25, 1], rotate: 0 } : undefined}
        transition={{ duration: 0.8, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
      />
    </svg>
  </span>
);
