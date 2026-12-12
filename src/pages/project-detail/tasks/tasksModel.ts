import type { CalendarSpan, CalendarTaskItem } from "@/components/project";
import { todayLocalISO } from "@/lib/date";
import { taskCode } from "@/lib/taskCode";
import type { ProjectSprint, TeamTask } from "@/types";

/** Sprint seçicideki özel değerler */
export const ALL = "all";
export const BACKLOG = "backlog";
export type View = "board" | "calendar";

/** Bugünü kapsayan sprint, yoksa en yakın gelecek, yoksa "tümü" */
export const pickDefaultSprint = (sprints: ProjectSprint[]): string => {
  const today = todayLocalISO();
  const active = sprints.find((s) => s.start_date && s.end_date && s.start_date <= today && today <= s.end_date);
  if (active) return active.id;
  const next = sprints.find((s) => s.start_date && s.start_date > today);
  return next?.id ?? ALL;
};

/** Görev seçili sprinte düşüyor mu ("tümü" / "sprintsiz" dahil) */
export const inSprint = (t: Pick<TeamTask, "sprint_id">, sprint: string) =>
  sprint === ALL || (sprint === BACKLOG ? !t.sprint_id : t.sprint_id === sprint);

export interface TaskFilterState {
  sprint: string;
  mine: boolean;
  priority: string;
  area: string;
  query: string;
}

/** Süzgeçlerden geçen görevler (arama başlıkta ve görev kodunda) */
export const filterTasks = (tasks: TeamTask[], f: TaskFilterState, myUserId: string, projectTitle: string): TeamTask[] => {
  const q = f.query.trim().toLocaleLowerCase("tr");
  return tasks.filter(
    (t) =>
      inSprint(t, f.sprint) &&
      (!f.mine || t.assignee_id === myUserId) &&
      (f.priority === ALL || t.priority === f.priority) &&
      (f.area === ALL || t.area === f.area) &&
      (!q || t.title.toLocaleLowerCase("tr").includes(q) || taskCode(projectTitle, t).toLocaleLowerCase("tr").includes(q))
  );
};

/** Takvim: son tarihi olan görevler */
export const toCalendarItems = (tasks: TeamTask[], projectTitle: string): CalendarTaskItem[] =>
  tasks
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

/** Takvim: tarihli sprint şeritleri (bir sprint seçiliyse yalnızca o) */
export const toCalendarSpans = (sprints: ProjectSprint[], sprint: string): CalendarSpan[] =>
  sprints
    .filter((s) => s.start_date && s.end_date && (sprint === ALL || sprint === BACKLOG || s.id === sprint))
    .map((s) => ({ id: s.id, label: s.name, start: s.start_date!, end: s.end_date! }));
