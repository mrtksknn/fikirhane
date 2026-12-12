import React from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useScrollFade } from "@/hooks/useScrollFade";
import type { WorkFilter } from "../workload";

const ITEMS: { id: WorkFilter; label: string; full: string }[] = [
  { id: "overdue", label: "Gecikmiş", full: "Gecikmiş görevler" },
  { id: "today", label: "Bugün", full: "Bugün teslim" },
  { id: "week", label: "Bu hafta", full: "Bu hafta teslim" },
  { id: "doneWeek", label: "Biten", full: "Bu hafta biten" },
];

export interface FilterChipsProps {
  counts: Record<WorkFilter, number>;
  active: WorkFilter | null;
  onChange: (filter: WorkFilter | null) => void;
  isLoading?: boolean;
  className?: string;
}

/**
 * Başlığın altındaki süzgeç çipleri: dört sayı, her biri süzgeç (tekrar basınca kalkar).
 * Metrik kartı değil; renk yalnızca gerçekten gecikmiş iş varsa görünür.
 * Telefonda satır yana kayar, masaüstünde tek satırda durur.
 */
export const FilterChips: React.FC<FilterChipsProps> = ({ counts, active, onChange, isLoading, className }) => {
  const { ref } = useScrollFade<HTMLDivElement>();
  return (
  <div
    ref={ref}
    role="group"
    aria-label="Görev süzgeçleri"
    className={cn("no-scrollbar scroll-fade-x -mx-4 flex shrink-0 gap-2 overflow-x-auto px-4 py-0.5 md:mx-0 md:px-0", className)}
  >
    {ITEMS.map(({ id, label, full }) => {
      const n = counts[id];
      const on = active === id;
      const alarm = id === "overdue" && n > 0;
      return (
        <button
          key={id}
          type="button"
          aria-pressed={on}
          aria-label={`${full}: ${isLoading ? "yükleniyor" : n}${on ? ", süzgeç açık" : ""}`}
          onClick={() => onChange(on ? null : id)}
          className={cn(
            "tap inline-flex h-9 shrink-0 items-center gap-2 rounded-full px-3.5 text-sm font-medium transition-colors duration-150 md:h-8 md:px-3",
            on ? "glass-lens text-primary" : "glass-control",
            !on && (n > 0 ? "text-foreground" : "text-muted-foreground")
          )}
        >
          {alarm && !on && <span className="pulse-dot size-1.5 rounded-full bg-destructive" aria-hidden="true" />}
          <span>{label}</span>
          <span
            className={cn(
              "tabular-nums",
              on ? "text-primary" : alarm ? "font-semibold text-destructive" : n > 0 ? "font-semibold" : "text-muted-foreground"
            )}
          >
            {isLoading ? "–" : n}
          </span>
          {on && <X className="-mr-1 size-3.5" aria-hidden="true" />}
        </button>
      );
    })}
  </div>
  );
};
