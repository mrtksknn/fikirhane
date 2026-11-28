import React from "react";
import { NavLink, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { LogOut } from "lucide-react";
import { Avatar, BrandMark, Button, ThemeToggle, Tooltip } from "@/components/ui";
import { useMyProjects } from "@/hooks";
import { cn } from "@/lib/utils";
import { STAGE_LABELS, type AuthUser, type ProjectStage } from "@/types";
import { NAV_ITEMS, activeNavId } from "./navigation";

const MAX_PROJECTS = 5;

/** Proje kısayolunun rengi aşamayı söyler (ipucunda aşama adı da yazar) */
const STAGE_TILE: Record<ProjectStage, string> = {
  planlama: "text-primary",
  aktif: "text-success",
  tamam: "text-muted-foreground",
  askida: "text-warning",
};

/**
 * Proje baş harfleri: "Beliz - Piece Of…" → "BP", "FikirHane" → "FH", "Takas" → "TA".
 * Harf olmayan parçalar (tire, sayı) atlanır.
 */
const projectInitials = (title: string): string => {
  const words = title.split(/\s+/).filter((w) => /\p{L}/u.test(w));
  if (words.length >= 2) return (words[0][0] + words[1][0]).toLocaleUpperCase("tr");
  const word = words[0] ?? "?";
  const camel = word.slice(1).match(/\p{Lu}/u)?.[0];
  return (word[0] + (camel ?? word[1] ?? "")).toLocaleUpperCase("tr");
};

export interface AppSidebarProps {
  user: AuthUser;
  onLogout: () => void;
}

/**
 * Masaüstü (md+) dar cam menü: yalnızca ikonlar, genişlemez. Ölçüler: components.css → .app-rail
 *   marka · 4 ana gezinme · son 5 projenin baş harfleri · tema · profil · çıkış
 * Adlar üzerine gelince / klavye odağında cam ipucunda görünür; ekran okuyucu adı aria-label'dan okur.
 * Bekleyen katılma istekleri: Projelerim ikonunda toplam, proje karesinde kendi sayısı.
 */
export const AppSidebar: React.FC<AppSidebarProps> = ({ user, onLogout }) => {
  const { pathname } = useLocation();
  const active = activeNavId(pathname, user.username);
  const { projects, failed } = useMyProjects();
  const pending = projects.filter((p) => p.my_role === "owner").reduce((n, p) => n + p.pending_count, 0);
  const shown = projects.slice(0, MAX_PROJECTS);

  return (
    <aside className="app-rail glass-panel glass-liquid rounded-panel" aria-label="Uygulama menüsü">
      {/* Marka */}
      <Tooltip label="Panom" className="relative z-10">
        <NavLink to="/dashboard" className="rounded-xl" aria-label="FikirHane — Panom">
          <BrandMark className="size-10 rounded-xl" />
        </NavLink>
      </Tooltip>

      <span className="relative z-10 my-4 h-px w-8 bg-hairline" aria-hidden="true" />

      {/* Ana gezinme */}
      <nav aria-label="Ana menü" className="relative z-10">
        <ul className="flex flex-col items-center gap-2">
          {NAV_ITEMS.map(({ id, label, path, icon: Icon }) => {
            const isActive = active === id;
            const badge = id === "projects" && pending > 0 ? pending : 0;
            return (
              <li key={id}>
                <Tooltip label={badge ? `${label} · ${badge} bekleyen istek` : label}>
                  <NavLink
                    to={path}
                    aria-label={badge ? `${label}, ${badge} bekleyen katılma isteği` : label}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "relative flex size-11 items-center justify-center rounded-xl transition-colors duration-150",
                      isActive ? "text-primary" : "text-muted-foreground hover:bg-foreground/5 hover:text-foreground"
                    )}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="rail-active"
                        className="glass-lens absolute inset-0 rounded-xl"
                        transition={{ type: "spring", stiffness: 450, damping: 36 }}
                        aria-hidden="true"
                      />
                    )}
                    <Icon className="relative size-5" aria-hidden="true" />
                    {badge > 0 && <CountBadge count={badge} />}
                  </NavLink>
                </Tooltip>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Proje kısayolları: son 5 proje, baş harfli cam kareler */}
      {!failed && shown.length > 0 && (
        <nav aria-label="Projelerim kısayolları" className="app-rail-projects relative z-10 flex flex-col items-center">
          <span className="my-4 h-px w-8 bg-hairline" aria-hidden="true" />
          <ul className="flex flex-col items-center gap-2">
            {shown.map((p) => {
              const isCurrent = pathname === `/projects/${p.id}`;
              const requests = p.my_role === "owner" ? p.pending_count : 0;
              return (
                <li key={p.id}>
                  <Tooltip
                    label={
                      <>
                        {p.title}
                        <span className="text-muted-foreground"> · {STAGE_LABELS[p.stage]}</span>
                        {requests > 0 && <span className="text-accent-strong"> · {requests} istek</span>}
                      </>
                    }
                  >
                    <NavLink
                      to={`/projects/${p.id}`}
                      aria-label={requests ? `${p.title}, ${requests} bekleyen katılma isteği` : p.title}
                      aria-current={isCurrent ? "page" : undefined}
                      className={cn(
                        "relative flex size-10 items-center justify-center rounded-xl font-display text-xs font-semibold tracking-heading transition-transform duration-200 ease-soft-out hover:-translate-y-px",
                        isCurrent ? "glass-lens text-primary" : cn("glass-control", STAGE_TILE[p.stage])
                      )}
                    >
                      {projectInitials(p.title)}
                      {requests > 0 && <CountBadge count={requests} />}
                    </NavLink>
                  </Tooltip>
                </li>
              );
            })}
          </ul>
        </nav>
      )}

      {/* Alt: tema + kullanıcı + çıkış */}
      <div className="relative z-10 mt-auto flex flex-col items-center gap-2 pt-4">
        <Tooltip label="Temayı değiştir">
          <ThemeToggle variant="button" className="glass-control h-11 w-11" />
        </Tooltip>
        <span className="my-1 h-px w-8 bg-hairline" aria-hidden="true" />
        <Tooltip label={user.username ? `${user.fullName} · @${user.username}` : user.fullName}>
          <NavLink to="/profile" className="rounded-full" aria-label={`Profilim: ${user.fullName}`}>
            <Avatar name={user.fullName} size="md" />
          </NavLink>
        </Tooltip>
        <Tooltip label="Çıkış yap">
          <Button variant="ghost" size="icon" onClick={onLogout} aria-label="Çıkış yap" className="h-11 w-11">
            <LogOut />
          </Button>
        </Tooltip>
      </div>
    </aside>
  );
};

/** Köşedeki kıvılcım sayı rozeti (adı aria-label söyler) */
const CountBadge: React.FC<{ count: number }> = ({ count }) => (
  <span
    className="absolute -right-1 -top-1 inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-cta px-1 text-micro font-semibold tabular-nums text-cta-foreground ring-2 ring-background"
    aria-hidden="true"
  >
    {count > 9 ? "9+" : count}
  </span>
);
