import { addDaysISO, todayLocalISO } from "@/lib/date";
import type { MyTask } from "@/types";

/** Özet şeridindeki süzgeçler; tıklanınca pano ve liste bu görevlere daralır */
export type WorkFilter = "overdue" | "today" | "week" | "doneWeek";

export const DONE = "Tamamlandı";

/** Bu haftanın pazartesisi (yerel) */
export const weekStartISO = (today = todayLocalISO()): string => {
  const d = new Date(`${today}T00:00:00`);
  return addDaysISO(today, -((d.getDay() + 6) % 7));
};

/** Görev süzgece uyuyor mu */
export const matchesFilter = (t: MyTask, f: WorkFilter, today = todayLocalISO()): boolean => {
  const open = t.status !== DONE;
  switch (f) {
    case "overdue":
      return open && !!t.due_date && t.due_date < today;
    case "today":
      return open && t.due_date === today;
    case "week":
      return open && !!t.due_date && t.due_date >= today && t.due_date <= addDaysISO(today, 6);
    case "doneWeek":
      return !open && t.updated_at.slice(0, 10) >= weekStartISO(today);
  }
};

/** Özet şeridi sayıları */
export const countFilters = (tasks: MyTask[]): Record<WorkFilter, number> => {
  const today = todayLocalISO();
  const out: Record<WorkFilter, number> = { overdue: 0, today: 0, week: 0, doneWeek: 0 };
  (Object.keys(out) as WorkFilter[]).forEach((f) => {
    out[f] = tasks.filter((t) => matchesFilter(t, f, today)).length;
  });
  return out;
};

/** Panoda "Tamamlandı" sütunu yalnızca son 7 günde bitenleri gösterir (eski işler kalabalık etmesin) */
export const isRecentOrOpen = (t: MyTask, today = todayLocalISO()): boolean =>
  t.status !== DONE || t.updated_at.slice(0, 10) >= addDaysISO(today, -7);
