import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { PageContainer } from "@/components/layout";
import { PageHeader, SegmentedControl, Sheet, toast } from "@/components/ui";
import { useAuth } from "@/context";
import { PHONE_QUERY, TABLET_QUERY, useMediaQuery, useMyProjects } from "@/hooks";
import { todayLocalISO } from "@/lib/date";
import { taskCode } from "@/lib/taskCode";
import { SetupRequiredError, projectIdeaService, sprintService, taskService } from "@/services";
import type { ActiveSprint, MyIdea, MyTask, TaskStatus } from "@/types";
import {
  ActiveSprints,
  DashboardCalendar,
  FilterChips,
  DashStack,
  MyIdeasCard,
  MyProjectsCard,
  MyTaskBoard,
  MyTasksSection,
  PendingRequests,
  ProjectRail,
  RequestsBanner,
  TaskDetail,
} from "./sections";
import { DONE, countFilters, isRecentOrOpen, matchesFilter, type WorkFilter } from "./workload";

type View = "today" | "focus" | "board" | "list" | "calendar";
const VIEW_PARAM: Record<View, string> = { today: "bugun", focus: "odak", board: "pano", list: "liste", calendar: "takvim" };
const PARAM_VIEW: Record<string, View> = { bugun: "today", odak: "focus", pano: "board", liste: "list", takvim: "calendar" };

/** Geniş ekran (masaüstü/laptop) mı — pano varsayılanı orada; telefon sonraki adımda */
const isWide = () => typeof window !== "undefined" && window.matchMedia("(min-width: 1024px)").matches;

/** Selamın altındaki tek cümle: bugün ne bekliyor */
function summary(counts: Record<WorkFilter, number>, pending: number): string {
  const parts: string[] = [];
  if (counts.overdue) parts.push(`${counts.overdue} gecikmiş görev`);
  if (counts.today) parts.push(`bugün ${counts.today} görev`);
  if (pending) parts.push(`${pending} katılma isteği`);
  return parts.length
    ? `Seni bekleyenler: ${parts.join(", ")}.`
    : counts.week
      ? `Bu hafta ${counts.week} görevin var; acil bir şey yok.`
      : "Bugün acil bir şey yok. Projelerine göz atabilir ya da yeni bir fikir paylaşabilirsin.";
}

/**
 * Panom — dashboard + iş takibi.
 *   üst: selam + görünüm seçici (masaüstü Pano | Liste | Takvim; tablet Odak | Pano | Takvim;
 *        telefon Bugün | Görevler | Takvim — adreste ?gorunum=)
 *   özet şeridi: gecikmiş / bugün / bu hafta / bu hafta biten (tıklayınca pano ve liste süzülür)
 *   orta: tüm projelerdeki görevlerim (durum panosu, liste ya da takvim)
 *   sağ: aktif sprintler, bekleyen istekler, projelerim, fikirlerim
 * Tablet ve masaüstünde ekrana sığar (.page-fit); uzun içerik kendi kartında kayar.
 */
export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const { projects, isLoading: projectsLoading } = useMyProjects();
  const [params, setParams] = useSearchParams();
  const [tasks, setTasks] = useState<MyTask[] | null>(null);
  const [tasksFailed, setTasksFailed] = useState(false);
  const [ideas, setIdeas] = useState<MyIdea[]>([]);
  const [ideasLoading, setIdeasLoading] = useState(true);
  const [sprints, setSprints] = useState<ActiveSprint[]>([]);
  const [sprintsLoading, setSprintsLoading] = useState(true);
  const [sprintsMissing, setSprintsMissing] = useState(false);
  const [filter, setFilter] = useState<WorkFilter | null>(null);

  // Tablet (dokunmatik, 768px+): Odak | Pano | Takvim — Odak = liste + özet yarı yarıya, görev sağdan panelde
  const isTablet = useMediaQuery(TABLET_QUERY);
  // Telefon: Bugün | Görevler | Takvim — Bugün = önem sırasıyla tek akış, görev alttan panelde
  const isPhone = useMediaQuery(PHONE_QUERY);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const asked = PARAM_VIEW[params.get("gorunum") ?? ""];
  const view: View = isTablet
    ? asked === "board" || asked === "calendar" ? asked : "focus"
    : isPhone
      ? asked === "list" || asked === "calendar" ? asked : "today"
      : asked && asked !== "focus" && asked !== "today" ? asked : isWide() ? "board" : "list";
  const setView = (next: View) => setParams({ gorunum: VIEW_PARAM[next] }, { replace: true });

  useEffect(() => {
    let cancelled = false;
    taskService
      .getMyTasks(true)
      .then((rows) => !cancelled && setTasks(rows))
      .catch(() => !cancelled && (setTasks([]), setTasksFailed(true)));
    projectIdeaService
      .getMyIdeas()
      .then((rows) => !cancelled && setIdeas(rows))
      .catch(() => undefined)
      .finally(() => !cancelled && setIdeasLoading(false));
    sprintService
      .listActive(todayLocalISO())
      .then((rows) => !cancelled && setSprints(rows))
      .catch((err) => !cancelled && err instanceof SetupRequiredError && setSprintsMissing(true))
      .finally(() => !cancelled && setSprintsLoading(false));
    return () => {
      cancelled = true;
    };
  }, []);

  const all = useMemo(() => tasks ?? [], [tasks]);
  const counts = useMemo(() => countFilters(all), [all]);
  const filtered = useMemo(() => (filter ? all.filter((t) => matchesFilter(t, filter)) : all), [all, filter]);
  const openTasks = filtered.filter((t) => t.status !== DONE);
  const boardTasks = filtered.filter((t) => isRecentOrOpen(t));
  const myOpenByProject = useMemo(() => {
    const m = new Map<string, number>();
    all.filter((t) => t.status !== DONE).forEach((t) => m.set(t.project_id, (m.get(t.project_id) ?? 0) + 1));
    return m;
  }, [all]);

  const pending = projects.filter((p) => p.my_role === "owner").reduce((n, p) => n + p.pending_count, 0);
  const firstName = (user?.fullName ?? "").split(" ")[0];

  /** Durum değişimi (pano ve liste): iyimser, hata olursa geri al; "Tamamlandı"da Geri al bildirimi */
  const move = async (task: MyTask, status: TaskStatus) => {
    const before = task.status;
    const stamp = new Date().toISOString();
    setTasks((list) => (list ?? []).map((t) => (t.id === task.id ? { ...t, status, updated_at: stamp } : t)));
    try {
      await taskService.updateTask(task.project_id, task.id, { status });
      if (status === DONE) {
        toast.withAction(`"${task.title}" tamamlandı.`, { label: "Geri al", onClick: () => move({ ...task, status }, before) });
      }
    } catch (err) {
      setTasks((list) => (list ?? []).map((t) => (t.id === task.id ? task : t)));
      toast.error(err instanceof Error ? err.message : "Görev güncellenemedi.");
    }
  };

  const loading = tasks === null;
  const selected = all.find((t) => t.id === selectedId) ?? null;


  const markDone = (id: string) =>
    setTasks((l) => (l ?? []).map((x) => (x.id === id ? { ...x, status: DONE, updated_at: new Date().toISOString() } : x)));
  const list = (selectable: boolean, extra?: Partial<React.ComponentProps<typeof MyTasksSection>>) => (
    <MyTasksSection
      {...extra}
      tasks={openTasks}
      isLoading={loading}
      failed={tasksFailed}
      onCompleted={markDone}
      onRestored={(task) => setTasks((l) => (l ?? []).map((x) => (x.id === task.id ? task : x)))}
      onSelect={selectable ? (t) => setSelectedId(t.id) : undefined}
      selectedId={selectable ? selectedId : undefined}
    />
  );
  const dashboardCards = (
    <>
      <PendingRequests projects={projects} />
      <DashStack>
        <ActiveSprints sprints={sprints} isLoading={sprintsLoading} setupMissing={sprintsMissing} />
        <MyProjectsCard projects={projects} isLoading={projectsLoading} myOpen={myOpenByProject} />
        <MyIdeasCard ideas={ideas} isLoading={ideasLoading} />
      </DashStack>
    </>
  );
  const tabletFocus = isTablet && view === "focus";
  const taskSheet = (
    <Sheet
      isOpen={!!selected}
      onClose={() => setSelectedId(null)}
      side={isPhone ? "bottom" : "right"}
      title={selected?.title ?? ""}
      meta={selected ? `${taskCode(selected.project_title, selected)} · ${selected.project_title}` : undefined}
    >
      {selected && <TaskDetail task={selected} onMove={move} inSheet />}
    </Sheet>
  );
  /** Süzgeç: telefonda Bugün akışındayken süzülmüş görev listesine geçer */
  const applyFilter = (next: WorkFilter | null) => {
    setFilter(next);
    if (isPhone && next && view === "today") setView("list");
  };

  return (
    <PageContainer className="page-fit">
      <PageHeader
        title={firstName ? `Merhaba, ${firstName}` : "Panom"}
        description={loading || projectsLoading ? "Panon hazırlanıyor…" : summary(counts, pending)}
        className="mb-4"
      />

      {/* Süzgeç çipleri ve görünüm seçici aynı satırda (dar ekranda alt alta) */}
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        <FilterChips counts={counts} active={filter} onChange={applyFilter} isLoading={loading} />
        <SegmentedControl<View>
          label="Görünüm"
          value={view}
          onChange={setView}
          options={
            isPhone
              ? [
                  { value: "today", label: "Bugün" },
                  { value: "list", label: "Görevler" },
                  { value: "calendar", label: "Takvim" },
                ]
              : isTablet
              ? [
                  { value: "focus", label: "Odak" },
                  { value: "board", label: "Pano" },
                  { value: "calendar", label: "Takvim" },
                ]
              : [
                  { value: "board", label: "Pano" },
                  { value: "list", label: "Liste" },
                  { value: "calendar", label: "Takvim" },
                ]
          }
        />
      </div>

      {isPhone ? (
        /* Telefon: Bugün = sıradaki 5 görev, yana kayan sprintler, istekler, projeler, fikirler.
           Görevler = tam liste. Göreve dokununca ayrıntı alttan panelde. */
        <div className="mt-4 space-y-4">
          {view === "calendar" ? (
            <section aria-label="Takvim" className="glass-panel rounded-panel p-4">
              <div className="relative z-10">
                <DashboardCalendar tasks={tasks} />
              </div>
            </section>
          ) : view === "list" ? (
            list(true)
          ) : (
            <>
              <RequestsBanner projects={projects} />
              {list(true, { limit: 5, title: "Sıradaki", onShowAll: () => setView("list") })}
              <ActiveSprints sprints={sprints} isLoading={sprintsLoading} setupMissing={sprintsMissing} rail />
              <ProjectRail projects={projects} isLoading={projectsLoading} myOpen={myOpenByProject} />
              <MyIdeasCard ideas={ideas} isLoading={ideasLoading} />
            </>
          )}
          {taskSheet}
        </div>
      ) : tabletFocus ? (
        /* Tablet Odak (dikey ve yatay): solda görev listesi yarı genişlik; sağda üstte aktif sprintler tam,
           altında projelerim ve fikirlerim yan yana. Görev seçilince sağdan panel açılır. */
        <div className="fit-fill mt-4 grid grid-cols-2 grid-rows-1 gap-4">
          <div className="min-h-0">{list(true)}</div>
          <div className="fit-scroll -m-3 min-h-0 space-y-4 p-3">
            <PendingRequests projects={projects} />
            <ActiveSprints sprints={sprints} isLoading={sprintsLoading} setupMissing={sprintsMissing} />
            <div className="grid grid-cols-1 items-start gap-4 landscape:grid-cols-2">
              <MyProjectsCard projects={projects} isLoading={projectsLoading} myOpen={myOpenByProject} />
              <MyIdeasCard ideas={ideas} isLoading={ideasLoading} />
            </div>
          </div>
          {taskSheet}
        </div>
      ) : (
      <div className="fit-fill mt-4 grid grid-cols-1 items-start gap-4 md:grid-cols-5 md:grid-rows-1 md:items-stretch lg:grid-cols-4">
        {/* İş alanı */}
        <div className="md:col-span-3 md:min-h-0">
          {view === "board" ? (
            <MyTaskBoard tasks={boardTasks} isLoading={loading} onMove={move} />
          ) : view === "calendar" ? (
            <section aria-label="Takvim" className="glass-panel flex h-full flex-col rounded-panel p-5">
              <div className="fit-scroll relative z-10 -mr-3 pr-3 md:flex-1">
                <DashboardCalendar tasks={tasks} />
              </div>
            </section>
          ) : (
            list(false)
          )}
        </div>

        {/* Dashboard */}
        <div className="fit-scroll space-y-4 md:col-span-2 md:-m-3 md:p-3 lg:col-span-1">{dashboardCards}</div>
      </div>
      )}
    </PageContainer>
  );
};
