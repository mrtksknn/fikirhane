import React from "react";
import type { AuthUser } from "@/types";
import { AppSidebar } from "./AppSidebar";
import { MobileTabBar, MobileTopBar } from "./MobileNav";

export interface AppShellProps {
  user: AuthUser;
  onLogout: () => void;
  children: React.ReactNode;
}

/**
 * Giriş yapmış kullanıcının kabuğu.
 *   md+  : dar cam menü + içerik, ekranın ortasında yan yana.
 *          Menü sayfa kayarken yerinde kalır (sticky); bunun için kök sarmalayıcıda overflow-x-clip kullanılır, overflow-x-hidden sticky'yi bozar. Ölçüler: components.css → .app-frame / .app-rail
 *   md-  : sağ üstte başlıkla hizalı tema düğmesi (sayfayla kayar), altta sekmeli gezinme
 * Sayfalar kendi boşluğunu PageContainer ile verir.
 */
export const AppShell: React.FC<AppShellProps> = ({ user, onLogout, children }) => (
  <>
    <MobileTopBar />
    <div className="app-frame">
      <AppSidebar user={user} onLogout={onLogout} />
      <main className="app-main flex min-h-screen min-w-0 flex-1 flex-col">{children}</main>
    </div>
    <MobileTabBar />
  </>
);
