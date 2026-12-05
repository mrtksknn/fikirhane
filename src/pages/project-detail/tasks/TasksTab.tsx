import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Flag, ListChecks, Pencil, Plus, SearchX, SlidersHorizontal, Trash2, UserRound } from "lucide-react";
import { TaskCalendar, type CalendarSpan, type CalendarTaskItem } from "@/components/project";
import { Alert, Button, ConfirmDialog, DropdownSelect, EmptyState, SearchInput, SegmentedControl, Skeleton, toast } from "@/components/ui";
import { formatRange, monthStartISO, todayLocalISO } from "@/lib/date";
import { taskCode } from "@/lib/taskCode";
import { cn } from "@/lib/utils";
import { sprintService, taskService } from "@/services";
import { PRIORITY_LABELS, TASK_PRIORITIES, type ProjectSprint, type TaskStatus, type TeamMember, type TeamTask } from "@/types";
import { SprintDialog } from "./SprintDialog";
import { TaskBoard } from "./TaskBoard";
import { TaskSheet, type TaskSheetProps } from "./TaskSheet";

const ALL = "all";
const BACKLOG = "backlog";
type View = "board" | "calendar";

/** Bugünü kapsayan sprint, yoksa en yakın gelecek, yoksa "tümü" */
const pickDefaultSprint = (sprints: ProjectSprint[]): string => {
  const today = todayLocalISO();
  const active = sprints.find((s) => s.start_date && s.end_date && s.start_date <= today && today <= s.end_date);
  if (active) return active.id;
  const next = sprints.find((s) => s.start_date && s.start_date > today);
  return next?.id ?? ALL;
};

export interface TasksTabProps {
  projectId: string;
  projectTitle: string;
  members: TeamMember[];
  myUserId: string;
  isOwner: boolean;
  /** Görev sayısı değişince sayfa sayaçları güncellensin */
  onTasksChanged: () => void;
}

/**
 * Görevler: sprint seçimi, süzgeçler, kanban ya da takvim (?gorunum=takvim), görev paneli.
 * ?gorev=<id> ile gelinirse o görevin paneli açılır (Panom takviminden).
 */
export const TasksTab: React.FC<TasksTabProps> = ({ projectId, projectTitle, members, myUserId, isOwner, onTasksChanged }) => {
  const [tasks, setTasks] = useState<TeamTask[]>([]);
  const [sprints, setSprints] = useState<ProjectSprint[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState<string | null>(null);

  const [sprint, setSprint] = useState<string>(ALL);
  const [mine, setMine] = useState(false);
  const [priority, setPriority] = useState<string>(ALL);
  const [area, setArea] = useState<string>(ALL);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const activeFilters = (mine ? 1 : 0) + (priority !== ALL ? 1 : 0) + (area !== ALL ? 1 : 0);
  const [query, setQuery] = useState("");

  const [sheet, setSheet] = useState<TaskSheetProps["open"]>(null);
  const [params, setParams] = useSearchParams();
  const view: View = params.get("gorunum") === "takvim" ? "calendar" : "board";
  const [month, setMonth] = useState(() => monthStartISO(todayLocalISO()));
  const [sprintDialog, setSprintDialog] = useState(false);
  const [deleteSprint, setDeleteSprint] = useState(false);
  const [editSprint, setEditSprint] = useState(false);

  const load = useCallback(async (initial = false) => {
    try {
      const [t, s] = await Promise.all([taskService.getProjectTasks(projectId), sprintService.list(projectId)]);
      setTasks(t);
      setSprints(s);
      if (initial) setSprint(pickDefaultSprint(s));
      setFailed(null);
    } catch (err) {
      setFailed(err instanceof Error ? err.message : "Görevler yüklenemedi.");
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    load(true);
  }, [load]);

  // Adresteki ?gorev=<id>: görev yüklenince panelini aç, parametreyi temizle
  const openId = params.get("gorev");
  useEffect(() => {
    if (!openId || loading) return;
    const task = tasks.find((t) => t.id === openId);
    if (task) {
      setSheet({ task, status: task.status, sprintId: task.sprint_id });
      if (task.due_date) setMonth(monthStartISO(task.due_date));
    }
    setParams(
      (p) => {
        p.delete("gorev");
        return p;
      },
      { replace: true }
    );
  }, [openId, loading, tasks, setParams]);

  const setView = (next: View) =>
    setParams(
      (p) => {
        if (next === "calendar") p.set("gorunum", "takvim");
        else p.delete("gorunum");
        return p;
      },
      { replace: true }
    );

  const areas = useMemo(() => Array.from(new Set(tasks.map((t) => t.area).filter(Boolean))).sort((a, b) => a.localeCompare(b, "tr")), [tasks]);

  const visible = useMemo(() => {
    const q = query.trim().toLocaleLowerCase("tr");
    return tasks.filter(
      (t) =>
        (sprint === ALL || (sprint === BACKLOG ? !t.sprint_id : t.sprint_id === sprint)) &&
        (!mine || t.assignee_id === myUserId) &&
        (priority === ALL || t.priority === priority) &&
        (area === ALL || t.area === area) &&
        (!q || t.title.toLocaleLowerCase("tr").includes(q) || taskCode(projectTitle, t).toLocaleLowerCase("tr").includes(q))
    );
  }, [tasks, sprint, mine, priority, area, query, myUserId, projectTitle]);

  const currentSprint = sprints.find((s) => s.id === sprint);
  const sprintTasks = tasks.filter((t) => (sprint === ALL ? true : sprint === BACKLOG ? !t.sprint_id : t.sprint_id === sprint));
  const doneCount = sprintTasks.filter((t) => t.status === "Tamamlandı").length;
  const filtersActive = mine || priority !== ALL || area !== ALL || query.trim() !== "";

  /** Sürükle-bırak / menü: iyimser taşı, hata olursa geri al */
  const move = async (task: TeamTask, status: TaskStatus) => {
    const position = Math.max(-1, ...tasks.filter((t) => t.status === status).map((t) => t.position)) + 1;
    const before = tasks;
    setTasks((list) => list.map((t) => (t.id === task.id ? { ...t, status, position } : t)));
    try {
      await taskService.moveTask(projectId, task.id, status, position);
      if (status === "Tamamlandı" || task.status === "Tamamlandı") onTasksChanged();
    } catch (err) {
      setTasks(before);
      toast.error(err instanceof Error ? err.message : "Görev taşınamadı.");
    }
  };

  const openNew = (status: TaskStatus = "Yapılacak") =>
    setSheet({ task: null, status, sprintId: sprint !== ALL && sprint !== BACKLOG ? sprint : null });

  const calendarItems: CalendarTaskItem[] = visible
    .filter((t) => t.due_date)
    .map((t) => ({
      id: t.id,
      code: taskCode(projectTitle, t),
      title: t.title,
      date: t.due_date!,
      done: t.status === "Tamamlandı",
      priority: t.priority,
      meta: t.assignee_name ? `${t.status} · ${t.assignee_name}` : t.status,
    }));
  const calendarSpans: CalendarSpan[] = sprints
    .filter((s) => s.start_date && s.end_date && (sprint === ALL || sprint === BACKLOG || s.id === sprint))
    .map((s) => ({ id: s.id, label: s.name, start: s.start_date!, end: s.end_date! }));
  const undated = visible.filter((t) => !t.due_date).length;

  const sprintOptions = [
    { id: ALL, label: "Tüm görevler" },
    ...sprints.map((s) => ({ id: s.id, label: s.name })),
    { id: BACKLOG, label: "Sprintsiz görevler" },
  ];

  if (loading) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Görevler yükleniyor">
        <Skeleton className="h-10 w-1/2" />
        <div className="grid gap-4 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-48" />
          ))}
        </div>
      </div>
    );
  }

  if (failed) {
    return (
      <Alert tone="error">
        {failed}{" "}
        <button type="button" onClick={() => load()} className="font-semibold underline">
          Tekrar dene
        </button>
      </Alert>
    );
  }

  return (
    <div className="space-y-5">
      {/* Sprint çubuğu: üst satır seçici + eylemler, alt satır ilerleme */}
      <div className="space-y-2">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <div className="min-w-0 flex-1 sm:flex-none">
            <DropdownSelect options={sprintOptions} value={sprint} onChange={setSprint} icon={<Flag className="size-4" />} size="md" />
          </div>
          {isOwner && currentSprint && (
            <>
              <Button variant="ghost" size="icon-sm" aria-label={`${currentSprint.name} sprintini düzenle`} title="Sprinti düzenle" onClick={() => setEditSprint(true)}>
                <Pencil />
              </Button>
              <Button variant="ghost" size="icon-sm" aria-label={`${currentSprint.name} sprintini sil`} title="Sprinti sil" onClick={() => setDeleteSprint(true)}>
                <Trash2 />
              </Button>
            </>
          )}
          <div className="flex items-center gap-2 sm:ml-auto">
            {isOwner && (
              <>
                <Button variant="outline" size="icon-sm" aria-label="Yeni sprint" title="Yeni sprint" onClick={() => setSprintDialog(true)} className="sm:hidden">
                  <Plus />
                </Button>
                <Button variant="outline" size="sm" leftIcon={<Plus />} onClick={() => setSprintDialog(true)} className="hidden sm:inline-flex">
                  Sprint
                </Button>
              </>
            )}
            <Button variant="primary" size="sm" leftIcon={<Plus />} onClick={() => openNew()} className="hidden sm:inline-flex">
              Görev ekle
            </Button>
          </div>
        </div>
        <div className="flex items-center gap-3 text-meta text-muted-foreground">
          <span className="shrink-0">
            <span className="font-semibold tabular-nums text-foreground">{doneCount}/{sprintTasks.length}</span> tamamlandı
          </span>
          <span className="h-1 min-w-8 flex-1 overflow-hidden rounded-full bg-foreground/10" aria-hidden="true">
            <span
              className="block h-full rounded-full bg-primary"
              style={{ width: `${sprintTasks.length ? Math.round((doneCount / sprintTasks.length) * 100) : 0}%` }}
            />
          </span>
          {currentSprint && (currentSprint.start_date || currentSprint.end_date) && (
            <span className="shrink-0 tabular-nums">{formatRange(currentSprint.start_date, currentSprint.end_date)}</span>
          )}
        </div>
      </div>
      {/* Telefon: ana eylem başparmağın altında, sekme çubuğunun üstünde yüzer */}
      <Button
        variant="primary"
        leftIcon={<Plus />}
        onClick={() => openNew()}
        className={cn("fixed bottom-28 right-4 z-30 h-12 rounded-full px-5 shadow-glass-lg sm:hidden", view === "calendar" && "hidden")}
      >
        Görev ekle
      </Button>
      {currentSprint?.goal && <p className="-mt-2 line-clamp-2 text-sm text-muted-foreground">Hedef: {currentSprint.goal}</p>}

      {/* Süzgeçler */}
      <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <SegmentedControl<View>
            label="Görünüm"
            size="sm"
            value={view}
            onChange={setView}
            options={[
              { value: "board", label: "Pano" },
              { value: "calendar", label: "Takvim" },
            ]}
          />
          {/* Telefonda süzgeçler tek düğmenin arkasında; masaüstünde hep açık */}
          <button
            type="button"
            aria-expanded={filtersOpen}
            onClick={() => setFiltersOpen((o) => !o)}
            className="glass-control inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-meta font-medium text-foreground md:hidden"
          >
            <SlidersHorizontal className="size-3.5" aria-hidden="true" />
            Süzgeç
            {activeFilters > 0 && (
              <span className="rounded-full bg-primary px-1.5 text-caption font-semibold tabular-nums text-primary-foreground">{activeFilters}</span>
            )}
          </button>
          <div className={cn("w-full flex-wrap items-center gap-2 md:flex md:w-auto", filtersOpen ? "flex" : "hidden")}>
          <button
            type="button"
            aria-pressed={mine}
            onClick={() => setMine((m) => !m)}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-meta font-medium transition-colors duration-150",
              mine ? "border-primary/30 bg-primary-soft text-primary" : "glass-control text-muted-foreground hover:text-foreground"
            )}
          >
            <UserRound className="size-3.5" aria-hidden="true" />
            Bana atananlar
          </button>
          <DropdownSelect
            options={[{ id: ALL, label: "Tüm öncelikler" }, ...TASK_PRIORITIES.map((p) => ({ id: p, label: PRIORITY_LABELS[p] }))]}
            value={priority}
            onChange={setPriority}
          />
          {areas.length > 0 && (
            <DropdownSelect options={[{ id: ALL, label: "Tüm alanlar" }, ...areas.map((a) => ({ id: a, label: a }))]} value={area} onChange={setArea} />
          )}
          </div>
        </div>
        <SearchInput value={query} onChange={setQuery} placeholder="Görev ya da kod ara" aria-label="Görevlerde ara" size="md" className={cn("lg:max-w-xs", view === "calendar" && "hidden md:flex")} />
      </div>

      {tasks.length === 0 ? (
        <EmptyState
          icon={ListChecks}
          title="Henüz görev yok"
          description="İlk görevi ekle; ekip arkadaşların kendine alıp ilerletebilir."
          action={
            <Button variant="primary" leftIcon={<Plus />} onClick={() => openNew()}>
              Görev ekle
            </Button>
          }
        />
      ) : visible.length === 0 && filtersActive ? (
        <EmptyState
          icon={SearchX}
          title="Bu süzgeçlere uyan görev yok"
          action={
            <Button
              variant="outline"
              onClick={() => {
                setMine(false);
                setPriority(ALL);
                setArea(ALL);
                setQuery("");
              }}
            >
              Süzgeçleri temizle
            </Button>
          }
        />
      ) : view === "calendar" ? (
        <TaskCalendar
          month={month}
          onMonthChange={setMonth}
          items={calendarItems}
          spans={calendarSpans}
          onOpen={(item) => {
            const t = tasks.find((x) => x.id === item.id);
            if (t) setSheet({ task: t, status: t.status, sprintId: t.sprint_id });
          }}
          footnote={undated > 0 ? `${undated} tarihsiz görev takvimde görünmez; Pano görünümünde duruyor.` : undefined}
        />
      ) : (
        <TaskBoard tasks={visible} projectTitle={projectTitle} onOpen={(t) => setSheet({ task: t, status: t.status, sprintId: t.sprint_id })} onAdd={openNew} onMove={move} />
      )}

      <TaskSheet
        open={sheet}
        projectId={projectId}
        projectTitle={projectTitle}
        members={members}
        sprints={sprints}
        areas={areas}
        myUserId={myUserId}
        isOwner={isOwner}
        onClose={() => setSheet(null)}
        onSaved={() => {
          setSheet(null);
          load();
          onTasksChanged();
        }}
      />

      <SprintDialog
        isOpen={sprintDialog}
        projectId={projectId}
        existingCount={sprints.length}
        onClose={() => setSprintDialog(false)}
        onCreated={(s) => {
          setSprintDialog(false);
          setSprints((list) => [...list, s]);
          setSprint(s.id);
          toast.success(`${s.name} oluşturuldu.`);
        }}
      />

      <SprintDialog
        isOpen={editSprint && !!currentSprint}
        projectId={projectId}
        existingCount={sprints.length}
        sprint={currentSprint}
        onClose={() => setEditSprint(false)}
        onCreated={() => setEditSprint(false)}
        onUpdated={(s) => {
          setEditSprint(false);
          setSprints((list) => list.map((x) => (x.id === s.id ? s : x)));
          toast.success(`${s.name} güncellendi.`);
        }}
      />

      <ConfirmDialog
        isOpen={deleteSprint}
        onClose={() => setDeleteSprint(false)}
        title="Sprint silinsin mi?"
        confirmLabel="Sprinti sil"
        onConfirm={async () => {
          if (!currentSprint) return false;
          try {
            await sprintService.remove(projectId, currentSprint.id);
            setSprint(ALL);
            await load();
            toast.success("Sprint silindi.");
            return true;
          } catch (err) {
            toast.error(err instanceof Error ? err.message : "Sprint silinemedi.");
            return false;
          }
        }}
      >
        <p className="text-sm leading-relaxed text-muted-foreground">
          <span className="font-semibold text-foreground">"{currentSprint?.name}"</span> silinecek. İçindeki görevler silinmez,
          "Sprintsiz görevler" altına taşınır.
        </p>
      </ConfirmDialog>
    </div>
  );
};
