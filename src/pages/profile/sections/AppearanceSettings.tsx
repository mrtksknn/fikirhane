import React from "react";
import { motion } from "framer-motion";
import { LogOut, Monitor, Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui";
import { useAuth } from "@/context";
import { useTheme } from "@/hooks/useTheme";
import { cn } from "@/lib/utils";
import type { ThemeMode } from "@/types";

const OPTIONS: { id: ThemeMode; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "light", label: "Açık", icon: Sun },
  { id: "dark", label: "Koyu", icon: Moon },
  { id: "system", label: "Sistem", icon: Monitor },
];

/** Yalnızca kendi profilinde: tema tercihi (cihazda hatırlanır) ve oturumu kapatma (telefonda tek çıkış yeri) */
export const AppearanceSettings: React.FC = () => {
  const { theme, setTheme } = useTheme();
  const { logout } = useAuth();
  return (
    <section aria-labelledby="appearance-title" className="glass-panel rounded-panel p-6">
      <div className="relative z-10">
        <h2 id="appearance-title" className="font-display text-lg font-semibold tracking-heading text-foreground">
          Görünüm
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">Sistem seçiliyken cihazının açık/koyu ayarı izlenir.</p>

        <div role="radiogroup" aria-label="Tema" className="glass-control mt-4 grid grid-cols-3 gap-1 rounded-tile p-1">
          {OPTIONS.map(({ id, label, icon: Icon }) => {
            const active = theme === id;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setTheme(id)}
                className={cn(
                  "relative flex flex-col items-center gap-1.5 rounded-lg py-3 text-xs font-semibold transition-colors duration-150",
                  active ? "text-primary" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="profile-theme-active"
                    className="absolute inset-0 rounded-lg border border-hairline bg-card/90 shadow-brand-soft"
                    transition={{ type: "spring", stiffness: 460, damping: 36 }}
                    aria-hidden="true"
                  />
                )}
                <Icon className="relative size-5" aria-hidden="true" />
                <span className="relative">{label}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-6 border-t border-hairline pt-4">
          <Button variant="outline" size="sm" leftIcon={<LogOut />} onClick={() => logout()} className="tap w-full sm:w-auto">
            Çıkış yap
          </Button>
        </div>
      </div>
    </section>
  );
};
