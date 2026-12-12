import React from "react";
import { cn } from "@/lib/utils";

export interface ListNoteProps {
  /** Ne gösterildiğinin özeti: "2 proje · Aktif" */
  summary: string;
  /** Sonraki adım düğmeleri */
  children?: React.ReactNode;
  className?: string;
}

/**
 * Kısa listelerin altına gelen not: kaç öğe ve hangi süzgeçle gösterildiği, yanında bir sonraki adım.
 * Az öğede sayfanın alt yarısı boş kalmasın diye vardır; büyük boş durum kartı değildir.
 */
export const ListNote: React.FC<ListNoteProps> = ({ summary, children, className }) => (
  <div
    className={cn(
      "flex flex-col gap-3 rounded-card border border-dashed border-hairline px-5 py-4 sm:flex-row sm:items-center sm:justify-between",
      className
    )}
  >
    <p className="text-sm text-muted-foreground">{summary}</p>
    {children && <div className="flex flex-wrap gap-2">{children}</div>}
  </div>
);
