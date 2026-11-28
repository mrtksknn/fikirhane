import React from "react";
import { cn } from "@/lib/utils";

export interface DividerProps {
  /** Ortadaki kısa etiket ("veya"); yoksa düz çizgi */
  label?: string;
  className?: string;
}

/** Cam yüzeyde ince ayırıcı. Etiket ekran okuyucuya okunur, çizgiler okunmaz. */
export const Divider: React.FC<DividerProps> = ({ label, className }) =>
  label ? (
    <div className={cn("flex items-center gap-3 text-xs text-muted-foreground", className)}>
      <span aria-hidden="true" className="h-px flex-1 bg-hairline" />
      <span>{label}</span>
      <span aria-hidden="true" className="h-px flex-1 bg-hairline" />
    </div>
  ) : (
    <hr className={cn("border-0 h-px bg-hairline", className)} />
  );
