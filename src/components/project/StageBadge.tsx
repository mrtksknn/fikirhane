import React from "react";
import { cn } from "@/lib/utils";
import { STAGE_LABELS, type ProjectStage } from "@/types";

/** Aşama → ton (durum renkleri kısık; kıvılcım kullanılmaz) */
const TONES: Record<ProjectStage, { badge: string; dot: string; pulse?: boolean }> = {
  planlama: { badge: "bg-primary/10 text-primary border-primary/20", dot: "bg-primary" },
  aktif: { badge: "bg-success/10 text-success border-success/20", dot: "bg-success", pulse: true },
  tamam: { badge: "bg-foreground/5 text-foreground border-foreground/10", dot: "bg-foreground" },
  askida: { badge: "bg-warning/10 text-warning border-warning/20", dot: "bg-warning" },
};

export interface StageBadgeProps {
  stage: ProjectStage;
  size?: "sm" | "md";
  className?: string;
}

/** Proje aşaması rozeti (Projelerim, Keşfet, Proje Detay) */
export const StageBadge: React.FC<StageBadgeProps> = ({ stage, size = "sm", className }) => {
  const tone = TONES[stage];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border font-semibold select-none",
        size === "sm" ? "px-2.5 py-0.5 text-caption" : "px-3 py-1 text-xs",
        tone.badge,
        className
      )}
    >
      <span aria-hidden="true" className={cn("size-1.5 rounded-full", tone.dot, tone.pulse && "pulse-dot")} />
      {STAGE_LABELS[stage]}
    </span>
  );
};
