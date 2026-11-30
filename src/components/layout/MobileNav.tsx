import React from "react";
import { NavLink, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { ThemeToggle } from "@/components/ui";
import { useAuth } from "@/context";
import { cn } from "@/lib/utils";
import { NAV_ITEMS, activeNavId } from "./navigation";

/**
 * Mobil (md altı) tema düğmesi: sayfanın en üstünde, büyük başlıkla aynı hizada sağda.
 * Sabit değildir, sayfayla birlikte kayar (cam üst çubuk yok). Profil alt sekme çubuğunda.
 */
export const MobileTopBar: React.FC = () => (
  <div className="app-topbar absolute right-4 z-nav md:hidden">
    <ThemeToggle variant="button" className="tap glass-control h-10 w-10 rounded-full" />
  </div>
);

/** Mobil alt sekme çubuğu: yüzen liquid glass, 4 ana sayfa, 56px dokunma alanı, ev çubuğu payı */
export const MobileTabBar: React.FC = () => {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const active = activeNavId(pathname, user?.username);

  return (
    <nav aria-label="Ana menü" className="glass-panel glass-liquid pb-safe fixed inset-x-3 bottom-3 z-nav rounded-panel md:hidden">
      <ul className="relative z-10 grid grid-cols-4 gap-1 p-1.5">
        {NAV_ITEMS.map(({ id, label, path, icon: Icon }) => {
          const isActive = active === id;
          return (
            <li key={id}>
              <NavLink
                to={path}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "tap relative flex h-14 flex-col items-center justify-center gap-1 rounded-tile text-caption font-medium transition-colors duration-150",
                  isActive ? "text-primary" : "text-muted-foreground"
                )}
              >
                {isActive && (
                  <motion.span
                    layoutId="tabbar-active"
                    className="glass-lens absolute inset-0 rounded-tile"
                    transition={{ type: "spring", stiffness: 450, damping: 36 }}
                    aria-hidden="true"
                  />
                )}
                <Icon className="relative size-5" aria-hidden="true" />
                <span className="relative">{label}</span>
              </NavLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
};
