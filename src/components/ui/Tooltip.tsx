import React from "react";
import { cn } from "@/lib/utils";

export interface TooltipProps {
  /** Görünen ipucu metni (ekran okuyucu için asıl ad, sarılan öğenin aria-label'ında olmalı) */
  label: React.ReactNode;
  /** İpucunun açılacağı yön */
  side?: "right" | "top";
  className?: string;
  children: React.ReactNode;
}

/**
 * Cam ipucu: üzerine gelince ya da klavyeyle odaklanınca (focus-visible) görünür;
 * fareyle tıklayınca açık kalmaz. Davranış components.css → .tooltip.
 * Süs değil ad taşır; bu yüzden ekran okuyucudan gizlidir (aria-hidden), adı öğenin kendisi söyler.
 */
export const Tooltip: React.FC<TooltipProps> = ({ label, side = "right", className, children }) => (
  <span className={cn("tooltip relative inline-flex", className)} data-side={side}>
    {children}
    <span
      aria-hidden="true"
      className="tooltip-label glass-popover pointer-events-none absolute z-overlay whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-medium text-foreground"
    >
      {label}
    </span>
  </span>
);
