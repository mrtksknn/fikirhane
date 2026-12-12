import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ListChecks, Plus, SearchX } from "lucide-react";
import { TaskCalendar } from "@/components/project";
import { Alert, Button, ConfirmDialog, EmptyState, Skeleton, toast } from "@/components/ui";
import { monthStartISO, todayLocalISO } from "@/lib/date";
import { sprintService, taskService } from "@/services";
import type { ProjectSprint, TaskStatus, TeamMember, TeamTask } from "@/types";
import { SprintBar } from "./SprintBar";
import { SprintDialog } from "./SprintDialog";
import { TaskBoard } from "./TaskBoard";
import { TaskFilters } from "./TaskFilters";
import { TaskSheet, type TaskSheetProps } from "./TaskSheet";
import { ALL, BACKLOG, filterTasks, inSprint, pickDefaultSprint, toCalendarItems, toCalendarSpans, type View } from "./tasksModel";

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

  const visible = useMemo(
    () => filterTasks(tasks, { sprint, mine, priority, area, query }, myUserId, projectTitle),
    [tasks, sprint, mine, priority, area, query, myUserId, projectTitle]
  );

  const currentSprint = sprints.find((s) => s.id === sprint);
  const sprintTasks = tasks.filter((t) => inSprint(t, sprint));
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

  const calendarItems = toCalendarItems(visible, projectTitle);
  const calendarSpans = toCalendarSpans(sprints, sprint);
  const undated = visible.filter((t) => !t.due_date).length;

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
      <SprintBar
        sprints={sprints}
        sprint={sprint}
        onSprintChange={setSprint}
        currentSprint={currentSprint}
        isOwner={isOwner}
        view={view}
        doneCount={doneCount}
        totalCount={sprintTasks.length}
        onEditSprint={() => setEditSprint(true)}
        onDeleteSprint={() => setDeleteSprint(true)}
        onNewSprint={() => setSprintDialog(true)}
        onNewTask={() => openNew()}
      />

      <TaskFilters
        view={view}
        onViewChange={setView}
        mine={mine}
        setMine={setMine}
        priority={priority}
        setPriority={setPriority}
        area={area}
        setArea={setArea}
        areas={areas}
        query={query}
        setQuery={setQuery}
      />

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
