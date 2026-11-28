import { Compass, FolderKanban, LayoutDashboard, UserRound, type LucideIcon } from "lucide-react";

/**
 * Ana gezinme — tek kaynak. Masaüstü menüsü ve mobil sekme çubuğu buradan okur.
 * Sıra: kullanıcının en sık işi önce (Panom), sonra keşif, sonra kendi projeleri.
 */
export interface NavItem {
  id: "dashboard" | "explore" | "projects" | "profile";
  label: string;
  path: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItem[] = [
  { id: "dashboard", label: "Panom", path: "/dashboard", icon: LayoutDashboard },
  { id: "explore", label: "Keşfet", path: "/explore", icon: Compass },
  { id: "projects", label: "Projelerim", path: "/projects", icon: FolderKanban },
  { id: "profile", label: "Profil", path: "/profile", icon: UserRound },
];

/**
 * /projects/abc → projects ; /u/<benim adım> → profile ; bilinmeyen yol → null
 * (Başkasının profilinde "Profil" seçili görünmez.)
 */
export const activeNavId = (pathname: string, myUsername?: string): NavItem["id"] | null => {
  if (myUsername && pathname.replace(/\/$/, "") === `/u/${myUsername}`) return "profile";
  return NAV_ITEMS.find((item) => pathname === item.path || pathname.startsWith(`${item.path}/`))?.id ?? null;
};
