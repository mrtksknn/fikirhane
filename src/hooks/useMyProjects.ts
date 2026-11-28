import { useCallback, useEffect, useState } from "react";
import { teamService } from "@/services";
import type { MyProject } from "@/types";

/** Proje oluşturan / silen / katılan sayfalar bunu yayınlar; menü listesi kendini yeniler */
export const PROJECTS_CHANGED_EVENT = "fikirhane:projects-changed";
export const notifyProjectsChanged = () => window.dispatchEvent(new Event(PROJECTS_CHANGED_EVENT));

export interface MyProjectsState {
  projects: MyProject[];
  isLoading: boolean;
  /** Kurulum eksik ya da ağ hatası: liste gösterilmez, menü yine çalışır */
  failed: boolean;
  refresh: () => void;
}

/**
 * Sahibi ya da üyesi olduğum projeler (tek RPC: get_my_projects).
 * İlk açılışta ve PROJECTS_CHANGED_EVENT'te yüklenir; her sayfa geçişinde değil.
 */
export function useMyProjects(enabled = true): MyProjectsState {
  const [projects, setProjects] = useState<MyProject[]>([]);
  const [isLoading, setIsLoading] = useState(enabled);
  const [failed, setFailed] = useState(false);
  const [version, setVersion] = useState(0);

  const refresh = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    window.addEventListener(PROJECTS_CHANGED_EVENT, refresh);
    return () => window.removeEventListener(PROJECTS_CHANGED_EVENT, refresh);
  }, [refresh]);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    setIsLoading(true);
    teamService
      .getMyProjects()
      .then((rows) => {
        if (cancelled) return;
        setProjects(rows);
        setFailed(false);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [enabled, version]);

  return { projects, isLoading, failed, refresh };
}
