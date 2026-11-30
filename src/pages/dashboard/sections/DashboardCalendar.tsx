import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { TaskCalendar, type CalendarSpan, type CalendarTaskItem } from "@/components/project";
import { Alert } from "@/components/ui";
import { monthStartISO, monthWeeksISO, todayLocalISO } from "@/lib/date";
import { taskCode } from "@/lib/taskCode";
import { SetupRequiredError, sprintService, taskService } from "@/services";
import type { MySprint, MyTask } from "@/types";

/**
 * Panom takvimi: bana atanan görevler (bitenler soluk) + üyesi olduğum projelerin sprintleri.
 * Görevler bir kez, sprintler gösterilen ayın haftaları için yüklenir.
 * Göreve dokununca projesinin Görevler sekmesinde paneli açılır (?gorev=).
 */
export const DashboardCalendar: React.FC<{ tasks?: MyTask[] | null }> = ({ tasks: given }) => {
  const navigate = useNavigate();
  const [month, setMonth] = useState(() => monthStartISO(todayLocalISO()));
  const [tasks, setTasks] = useState<MyTask[] | null>(null);
  const [sprints, setSprints] = useState<MySprint[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [sprintsMissing, setSprintsMissing] = useState(false);

  useEffect(() => {
    if (given !== undefined) {
      setTasks(given);
      return;
    }
    let cancelled = false;
    taskService
      .getMyTasks(true)
      .then((rows) => !cancelled && setTasks(rows))
      .catch(() => !cancelled && setError("Görevler yüklenemedi."));
    return () => {
      cancelled = true;
    };
  }, [given]);

  useEffect(() => {
    let cancelled = false;
    const weeks = monthWeeksISO(month);
    sprintService
      .listMine(weeks[0][0], weeks[weeks.length - 1][6])
      .then((rows) => !cancelled && setSprints(rows))
      .catch((err) => {
        if (cancelled) return;
        setSprints([]);
        // Betik çalışmamışsa takvim yine görevlerle çalışır; yalnızca not düşülür
        if (err instanceof SetupRequiredError) setSprintsMissing(true);
      });
    return () => {
      cancelled = true;
    };
  }, [month]);

  const items: CalendarTaskItem[] = useMemo(
    () =>
      (tasks ?? [])
        .filter((t) => t.due_date)
        .map((t) => ({
          id: t.id,
          code: taskCode(t.project_title, t),
          title: t.title,
          date: t.due_date!,
          done: t.status === "Tamamlandı",
          priority: t.priority,
          meta: `${t.project_title} · ${t.status}`,
        })),
    [tasks]
  );

  const spans: CalendarSpan[] = useMemo(
    () => sprints.map((s) => ({ id: s.id, label: s.name, start: s.start_date, end: s.end_date, meta: s.project_title })),
    [sprints]
  );

  const projectOf = useMemo(() => new Map((tasks ?? []).map((t) => [t.id, t.project_id])), [tasks]);
  const undated = (tasks ?? []).filter((t) => !t.due_date && t.status !== "Tamamlandı").length;

  if (error) return <Alert tone="error">{error}</Alert>;

  return (
    <TaskCalendar
      month={month}
      onMonthChange={setMonth}
      items={items}
      spans={spans}
      isLoading={tasks === null}
      compact
      onOpen={(item) => navigate(`/projects/${projectOf.get(item.id)}?tab=tasks&gorev=${item.id}`)}
      footnote={
        sprintsMissing
          ? "Sprintleri görmek için Supabase'de supabase_calendar.sql çalıştırılmalı."
          : undated > 0
            ? `${undated} tarihsiz görev takvimde görünmez; Liste görünümünde duruyor.`
            : undefined
      }
    />
  );
};
