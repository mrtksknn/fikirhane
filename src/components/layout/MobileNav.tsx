import React from "react";
import { NavLink, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { LogOut } from "lucide-react";
import { BrandMark, Button, ThemeToggle } from "@/components/ui";
import { useAuth } from "@/context";
import { cn } from "@/lib/utils";
import { NAV_ITEMS, activeNavId } from "./navigation";

/** Mobil (md altı) üst çubuk: marka, tema, çıkış */
export const MobileTopBar: React.FC<{ onLogout: () => void }> = ({ onLogout }) => (
  <header className="glass-panel glass-liquid fixed inset-x-3 top-3 z-nav flex h-14 items-center justify-between rounded-panel px-3 md:hidden">
    <NavLink to="/dashboard" className="relative z-10 flex items-center gap-2 rounded-lg" aria-label="FikirHane — Panom">
      <BrandMark className="size-8 rounded-lg" />
      <span className="font-display text-base font-semibold tracking-display text-foreground">FikirHane</span>
    </NavLink>
    <div className="relative z-10 flex items-center gap-1.5">
      <ThemeToggle />
      <Button variant="ghost" size="icon" onClick={onLogout} aria-label="Çıkış yap" title="Çıkış yap">
        <LogOut />
      </Button>
    </div>
  </header>
);

/** Mobil alt sekme çubuğu: 4 ana sayfa, 56px dokunma alanı */
export const MobileTabBar: React.FC = () => {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const active = activeNavId(pathname, user?.username);

  return (
    <nav
      aria-label="Ana menü"
      className="glass-panel glass-liquid pb-safe fixed inset-x-3 bottom-3 z-nav rounded-panel md:hidden"
    >
      <ul className="relative z-10 grid grid-cols-4 gap-1 p-1.5">
        {NAV_ITEMS.map(({ id, label, path, icon: Icon }) => {
          const isActive = active === id;
          return (
            <li key={id}>
              <NavLink
                to={path}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "relative flex h-14 flex-col items-center justify-center gap-1 rounded-tile text-caption font-medium transition-colors duration-150",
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
