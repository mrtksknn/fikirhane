import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export interface TabItem<T extends string> {
  id: T;
  label: string;
  count?: number;
}

export interface TabBarProps<T extends string> {
  label: string;
  tabs: TabItem<T>[];
  active: T;
  onChange: (id: T) => void;
  /** Sekme panellerinin id öneki: panel id = `${idPrefix}-panel-${tab}` */
  idPrefix: string;
  className?: string;
}

export const tabIds = (idPrefix: string, id: string) => ({
  tab: `${idPrefix}-tab-${id}`,
  panel: `${idPrefix}-panel-${id}`,
});

/**
 * Sayfa sekmeleri (alt çizgili). ARIA tablist; ok tuşlarıyla gezilir.
 * Panel tarafında: <div role="tabpanel" id={tabIds(p, id).panel} aria-labelledby={tabIds(p, id).tab}>
 */
export function TabBar<T extends string>({ label, tabs, active, onChange, idPrefix, className }: TabBarProps<T>) {
  const move = (dir: 1 | -1) => {
    const i = tabs.findIndex((t) => t.id === active);
    const next = tabs[(i + dir + tabs.length) % tabs.length];
    onChange(next.id);
    document.getElementById(tabIds(idPrefix, next.id).tab)?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label={label}
      className={cn("no-scrollbar flex gap-1 overflow-x-auto border-b border-hairline", className)}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") move(1);
        if (e.key === "ArrowLeft") move(-1);
      }}
    >
      {tabs.map((t) => {
        const selected = t.id === active;
        const ids = tabIds(idPrefix, t.id);
        return (
          <button
            key={t.id}
            id={ids.tab}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={ids.panel}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(t.id)}
            className={cn(
              "relative inline-flex h-11 shrink-0 items-center gap-1.5 rounded-t-lg px-3 text-sm font-medium transition-colors duration-150",
              selected ? "text-primary" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {t.label}
            {t.count !== undefined && (
              <span
                className={cn(
                  "rounded-full px-1.5 text-caption tabular-nums",
                  selected ? "bg-primary/10 text-primary" : "bg-foreground/5 text-muted-foreground"
                )}
              >
                {t.count}
              </span>
            )}
            {selected && (
              <motion.span
                layoutId={`${idPrefix}-underline`}
                aria-hidden="true"
                className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-primary"
                transition={{ type: "spring", stiffness: 500, damping: 40 }}
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
