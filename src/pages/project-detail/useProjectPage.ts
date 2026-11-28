import { useCallback, useEffect, useState } from "react";
import { projectPageService, taskService, teamService } from "@/services";
import type { ProjectAccess, ProjectInfo, ProjectSocial, TeamMember } from "@/types";

export interface TaskProgress {
  total: number;
  done: number;
}

export type ProjectPageState =
  | { kind: "loading" }
  | { kind: "missing" }
  | { kind: "error"; message: string }
  | {
      kind: "ready";
      project: ProjectInfo;
      access: ProjectAccess;
      members: TeamMember[];
      social: ProjectSocial | null;
      /** Yalnızca üyeler için (görevler üyelere açık) */
      progress: TaskProgress | null;
    };

/**
 * Proje sayfasının ortak verisi. Paralel 4 istek, sonra (üyeyse) görev sayısı.
 * reload(): ayarlar / ekip değişince yeniden çeker.
 */
export function useProjectPage(projectId: string) {
  const [state, setState] = useState<ProjectPageState>({ kind: "loading" });
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    let cancelled = false;
    // İlk yüklemede iskelet; yeniden yüklemede mevcut içerik kalır
    setState((s) => (s.kind === "ready" ? s : { kind: "loading" }));

    (async () => {
      try {
        const [project, access, members, social] = await Promise.all([
          projectPageService.getProject(projectId),
          teamService.getAccess(projectId),
          teamService.getMembers(projectId),
          projectPageService.getSocial(projectId).catch(() => null),
        ]);
        if (cancelled) return;
        if (!project || !access) {
          setState({ kind: "missing" });
          return;
        }
        let progress: TaskProgress | null = null;
        if (access.my_role) {
          const tasks = await taskService.getProjectTasks(projectId).catch(() => []);
          progress = { total: tasks.length, done: tasks.filter((t) => t.status === "Tamamlandı").length };
        }
        if (!cancelled) setState({ kind: "ready", project, access, members, social, progress });
      } catch (err) {
        if (!cancelled) setState({ kind: "error", message: err instanceof Error ? err.message : "Proje yüklenemedi." });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [projectId, version]);

  /** Sunucuya gitmeden yerel güncelleme (ör. kaydedilen proje bilgisi, beğeni) */
  const patch = useCallback(
    (fn: (s: Extract<ProjectPageState, { kind: "ready" }>) => Extract<ProjectPageState, { kind: "ready" }>) =>
      setState((s) => (s.kind === "ready" ? fn(s) : s)),
    []
  );

  return { state, reload, patch };
}
