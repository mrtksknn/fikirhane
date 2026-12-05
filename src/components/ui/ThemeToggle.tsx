import React from "react";
import { motion } from "framer-motion";
import { Sun, Moon } from "lucide-react";
import { useTheme } from "@/hooks/useTheme";
import { cn } from "@/lib/utils";

export interface ThemeToggleProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "switch" | "button";
}

/**
 * FikirHane Dark/Light Mode Switch Bileşeni
 * - Framer Motion ile pürüzsüz yay (spring) animasyonu
 * - Sistem teması ve manuel geçiş desteği
 * - Erişilebilir (ARIA uyumlu)
 */
export const ThemeToggle: React.FC<ThemeToggleProps> = ({
  className,
  variant = "switch",
  ...props
}) => {
  const { resolvedTheme, toggleTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const handleToggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    toggleTheme({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
  };

  if (variant === "button") {
    return (
      <button
        type="button"
        role="button"
        aria-label={isDark ? "Açık moda geç" : "Koyu moda geç"}
        onClick={handleToggle}
        className={cn(
          "relative flex items-center justify-center h-9 w-9 rounded-xl border border-border/80",
          "bg-card/80 hover:bg-muted text-muted-foreground hover:text-foreground",
          "transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 cursor-pointer shadow-xs",
          className
        )}
        {...props}
      >
        <motion.div
          key={resolvedTheme}
          initial={{ rotate: -90, scale: 0.6, opacity: 0 }}
          animate={{ rotate: 0, scale: 1, opacity: 1 }}
          exit={{ rotate: 90, scale: 0.6, opacity: 0 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          className="flex items-center justify-center"
        >
          {isDark ? (
            <Moon className="h-4.5 w-4.5 text-primary" />
          ) : (
            <Sun className="h-4.5 w-4.5 text-accent-strong" />
          )}
        </motion.div>
      </button>
    );
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? "Açık moda geç" : "Koyu moda geç"}
      title={isDark ? "Açık moda geç" : "Koyu moda geç"}
      onClick={handleToggle}
      className={cn(
        "group relative inline-flex h-8 w-14 shrink-0 cursor-pointer items-center rounded-full",
        "glass-control p-1",
        "transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2",
        "select-none",
        className
      )}
      {...props}
    >
      {/* Arka plan sabit ikon göstergeleri (görsel ipucu) */}
      <div className="flex w-full items-center justify-between px-1 pointer-events-none z-0">
        <Sun
          className={cn(
            "h-3.5 w-3.5 transition-colors duration-200",
            !isDark ? "text-accent-strong opacity-90" : "text-muted-foreground/40"
          )}
        />
        <Moon
          className={cn(
            "h-3.5 w-3.5 transition-colors duration-200",
            isDark ? "text-primary opacity-90" : "text-muted-foreground/40"
          )}
        />
      </div>

      {/* Dinamik kayan ve aktif ikonu taşıyan başlık (knob) */}
      <motion.div
        animate={{
          x: isDark ? 22 : 0,
        }}
        transition={{
          type: "spring",
          stiffness: 450,
          damping: 28,
        }}
        className={cn(
          "absolute left-1 top-1 flex h-6 w-6 items-center justify-center rounded-full z-10",
          "shadow-md transition-colors duration-200",
          isDark
            ? "bg-card text-primary border border-border/60"
            : "bg-card text-accent-strong border border-border"
        )}
      >
        <motion.div
          key={resolvedTheme}
          initial={{ scale: 0.6, rotate: isDark ? -30 : 30 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ duration: 0.2 }}
        >
          {isDark ? (
            <Moon className="h-3.5 w-3.5 fill-primary/20 text-primary" />
          ) : (
            <Sun className="h-3.5 w-3.5 fill-accent/40 text-accent-strong" />
          )}
        </motion.div>
      </motion.div>
    </button>
  );
};
