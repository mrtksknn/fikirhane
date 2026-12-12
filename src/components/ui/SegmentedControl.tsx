import { useEffect, useId } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { useScrollFade } from "@/hooks/useScrollFade";

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
  /** Sağda küçük sayaç (ör. proje sayısı) */
  count?: number;
}

export interface SegmentedControlProps<T extends string> {
  label: string;
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  size?: "sm" | "md";
  className?: string;
}

/**
 * Tek seçimli segment (filtre sekmeleri). Radyo grubu olarak okunur; ok tuşlarıyla gezilir.
 * Seçili arka plan duman ışığıyla bir seçenekten diğerine kayar.
 */
export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
  size = "md",
  className,
}: SegmentedControlProps<T>) {
  const layoutId = useId();
  const { ref, revealActive } = useScrollFade<HTMLDivElement>();
  useEffect(() => revealActive('[aria-checked="true"]'), [value, revealActive]);

  const move = (dir: 1 | -1) => {
    const i = options.findIndex((o) => o.value === value);
    const next = options[(i + dir + options.length) % options.length];
    onChange(next.value);
  };

  return (
    <div
      ref={ref}
      role="radiogroup"
      aria-label={label}
      className={cn("glass-control no-scrollbar scroll-fade-x inline-flex max-w-full gap-0.5 overflow-x-auto rounded-full p-1", className)}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") move(1);
        if (e.key === "ArrowLeft") move(-1);
      }}
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(o.value)}
            className={cn(
              "relative inline-flex shrink-0 items-center gap-1.5 rounded-full font-medium transition-colors duration-150",
              size === "sm" ? "h-7 px-3 text-xs" : "h-8 px-3.5 text-meta",
              active ? "text-primary" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                aria-hidden="true"
                className="glass-droplet absolute inset-0 rounded-full"
                transition={{ type: "spring", stiffness: 450, damping: 36 }}
              />
            )}
            <span className="relative">{o.label}</span>
            {o.count !== undefined && (
              <span className={cn("relative tabular-nums", active ? "text-primary/70" : "text-muted-foreground/70")}>
                {o.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
