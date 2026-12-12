import React, { createContext, useContext } from "react";
import { Link } from "react-router-dom";
import { Skeleton } from "@/components/ui";
import { cn } from "@/lib/utils";

/** Yan kartlarda gösterilen en çok öğe; fazlası "Tümü" ile açılır */
export const SIDE_LIMIT = 2;

/* --------------------------------------------------------------------------
   Ortak parçalar: Panom'un bütün yan kartları aynı iskeleti kullanır
   -------------------------------------------------------------------------- */

/**
 * Panom yan kartı: başlık (+ isteğe bağlı sayı) ve sağda "Tümü".
 * Başlıkta ikon yok; başlığın kendisi yeter.
 */
/** Tek panelde yığılan kartlar: cam yüzey dıştaki DashStack'ten gelir, aralarında ince çizgi olur */
const StackedContext = createContext(false);

export const DashStack: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className }) => (
  <StackedContext.Provider value>
    <div className={cn("glass-panel divide-y divide-hairline rounded-panel", className)}>
      <div className="relative z-10 divide-y divide-hairline">{children}</div>
    </div>
  </StackedContext.Provider>
);

export const DashCard: React.FC<{
  id: string;
  title: string;
  count?: number;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}> = ({ id, title, count, action, children, className }) => {
  const stacked = useContext(StackedContext);
  return (
  <section aria-labelledby={id} className={cn(stacked ? "p-4 md:p-5" : "glass-panel rounded-panel p-4 md:p-5", className)}>
    <div className="relative z-10">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id={id} className="flex items-baseline gap-2 font-display text-base font-semibold tracking-heading text-foreground">
          {title}
          {count !== undefined && <span className="font-sans text-meta font-normal tabular-nums text-muted-foreground">{count}</span>}
        </h2>
        {action}
      </div>
      <div className="mt-2">{children}</div>
    </div>
  </section>
  );
};

/** Kart başlığının sağındaki "Tümü" — bağlantı ya da panel açan düğme */
export const AllLink: React.FC<{ to?: string; onClick?: () => void; label: string }> = ({ to, onClick, label }) => {
  const cls = "tap -my-1 rounded-md py-1 text-meta font-medium text-primary hover:underline";
  return to ? (
    <Link to={to} className={cls} aria-label={label}>
      Tümü
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={cls} aria-label={label}>
      Tümü
    </button>
  );
};

/** İlerleme çubuğu — Panom'da yalnızca sprintlerde kullanılır */
export const Meter: React.FC<{ value: number; label: string; className?: string }> = ({ value, label, className }) => (
  <span
    className={cn("block h-1 overflow-hidden rounded-full bg-foreground/10", className)}
    role="progressbar"
    aria-label={label}
    aria-valuenow={value}
    aria-valuemin={0}
    aria-valuemax={100}
  >
    <span
      className={cn("w-fill block h-full rounded-full", value === 100 ? "bg-success" : "bg-primary")}
      style={{ "--fill": `${value}%` } as React.CSSProperties}
    />
  </span>
);

/** Satır: tüm yan kart öğeleri aynı boşluk ve üzerine gelme dilinde */
export const rowClass = "-mx-2 block rounded-tile px-2 py-2 transition-colors duration-150 hover:bg-foreground/5";

export const SideLoading = () => (
  <div className="space-y-3 py-1" aria-hidden="true">
    <Skeleton className="h-4 w-3/4" />
    <Skeleton className="h-4 w-1/2" />
    <Skeleton className="h-4 w-2/3" />
  </div>
);


/** Telefon bölüm başlığı (kartsız akışta): başlık + sağda "Tümü" */
export const FlowHeading: React.FC<{ id: string; title: string; action?: React.ReactNode }> = ({ id, title, action }) => (
  <div className="flex items-baseline justify-between gap-2">
    <h2 id={id} className="font-display text-base font-semibold tracking-heading text-foreground">
      {title}
    </h2>
    {action}
  </div>
);
