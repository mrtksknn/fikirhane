import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Skeleton } from "@/components/ui";
import { formatDate, todayLocalISO } from "@/lib/date";
import { taskCode } from "@/lib/taskCode";
import { cn } from "@/lib/utils";
import { TASK_STATUSES, type MyTask, type TaskPriority, type TaskStatus } from "@/types";
import { PriorityDot } from "./MyTasksSection";

const PRIORITY_RANK: Record<TaskPriority, number> = { yuksek: 0, orta: 1, dusuk: 2 };

const TITLE: Record<TaskStatus, string> = {
  Yapılacak: "Yapılacak",
  "Devam ediyor": "Devam ediyor",
  İncelemede: "İncelemede",
  Tamamlandı: "Bitti · 7 gün",
};

export interface MyTaskBoardProps {
  tasks: MyTask[];
  isLoading: boolean;
  onMove: (task: MyTask, status: TaskStatus) => void;
}

/**
 * Panom iş panosu: tüm projelerdeki görevlerim, durum sütunlarında (Bitti = son 7 gün).
 * Tek cam yüzey; sütunlar ince çizgiyle ayrılır ve kendi içinde kayar.
 * Masaüstünde sürükle-bırak; her kartta "sonraki duruma taşı" düğmesi klavye için.
 * Karta tıklayınca görevin projesinde paneli açılır.
 */
export const MyTaskBoard: React.FC<MyTaskBoardProps> = ({ tasks, isLoading, onMove }) => {
  const navigate = useNavigate();
  const today = todayLocalISO();
  const [dragId, setDragId] = useState<string | null>(null);
  const [over, setOver] = useState<TaskStatus | null>(null);

  const column = (s: TaskStatus) =>
    tasks
      .filter((t) => t.status === s)
      .sort((a, b) =>
        s === "Tamamlandı"
          ? b.updated_at.localeCompare(a.updated_at)
          : (a.due_date ?? "9").localeCompare(b.due_date ?? "9") || PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]
      );

  const drop = (status: TaskStatus, e: React.DragEvent) => {
    e.preventDefault();
    const id = e.dataTransfer.getData("text/plain") || dragId;
    setOver(null);
    setDragId(null);
    const task = tasks.find((t) => t.id === id);
    if (task && task.status !== status) onMove(task, status);
  };

  return (
    <div className="glass-panel h-full min-h-0 rounded-panel">
      <div className="relative z-10 grid h-full min-h-0 grid-cols-2 grid-rows-2 lg:grid-cols-4 lg:grid-rows-1 [&>*]:border-hairline [&>*:nth-child(even)]:border-l [&>*:nth-child(n+3)]:border-t lg:[&>*:nth-child(n+3)]:border-t-0 lg:[&>*:not(:first-child)]:border-l">
        {TASK_STATUSES.map((status, i) => {
          const list = column(status);
          const next = TASK_STATUSES[i + 1];
          const done = status === "Tamamlandı";
          return (
            <section
              key={status}
              aria-label={`${TITLE[status]} (${list.length})`}
              onDragOver={(e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = "move";
                if (over !== status) setOver(status);
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(null);
              }}
              onDrop={(e) => drop(status, e)}
              className={cn(
                "flex min-h-0 flex-col transition-colors duration-200 first:rounded-l-panel last:rounded-r-panel",
                over === status && "bg-primary/5"
              )}
            >
              <header className="flex items-baseline gap-2 px-4 pb-3 pt-4">
                <h3 className="font-sans text-sm font-semibold text-foreground">{TITLE[status]}</h3>
                <span className="text-meta tabular-nums text-muted-foreground">{isLoading ? "" : list.length}</span>
              </header>

              <ul className="fit-scroll flex flex-1 flex-col gap-2 px-2.5 pb-2.5">
                {isLoading ? (
                  [0, 1, 2].map((k) => (
                    <li key={k}>
                      <Skeleton className="h-20 w-full rounded-tile" />
                    </li>
                  ))
                ) : list.length === 0 ? (
                  <li
                    className={cn(
                      "flex flex-1 items-center justify-center rounded-tile border border-dashed p-4 text-meta text-muted-foreground transition-colors duration-150",
                      over === status ? "border-primary/40 text-primary" : "border-hairline"
                    )}
                  >
                    {over === status ? "Buraya bırak" : "Görev yok"}
                  </li>
                ) : (
                  list.map((t) => {
                    const overdue = !done && !!t.due_date && t.due_date < today;
                    return (
                      <li
                        key={t.id}
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData("text/plain", t.id);
                          e.dataTransfer.effectAllowed = "move";
                          setDragId(t.id);
                        }}
                        onDragEnd={() => {
                          setDragId(null);
                          setOver(null);
                        }}
                        className={cn(
                          "group relative cursor-grab rounded-tile border border-hairline bg-card/70 px-3 py-2.5 transition duration-150 ease-soft-out hover:bg-card/90 hover:shadow-glass active:cursor-grabbing",
                          dragId === t.id && "opacity-50"
                        )}
                      >
                        <button
                          type="button"
                          onClick={() => navigate(`/projects/${t.project_id}?tab=tasks&gorev=${t.id}`)}
                          className="block w-full text-left"
                          aria-label={`${taskCode(t.project_title, t)} ${t.title}, ${t.project_title}`}
                        >
                          <span title={t.title} className={cn("line-clamp-3 text-sm font-medium leading-snug", done ? "text-muted-foreground" : "text-foreground")}>
                            {!done && <PriorityDot task={t} />}
                            {t.title}
                          </span>
                        </button>
                        <div className="mt-1.5 flex items-center gap-2 text-meta text-muted-foreground">
                          <span className="min-w-0 truncate">
                            <span className="tabular-nums">{taskCode(t.project_title, t)}</span> · {t.project_title}
                          </span>
                          {t.due_date && !done && (
                            <span className={cn("ml-auto shrink-0 tabular-nums", overdue && "font-semibold text-destructive", next && "group-hover:hidden group-focus-within:hidden")}>
                              {t.due_date === today ? "Bugün" : formatDate(t.due_date)}
                            </span>
                          )}
                          {next && (
                            <button
                              type="button"
                              onClick={() => onMove(t, next)}
                              aria-label={`${t.title} görevini "${next}" durumuna taşı`}
                              title={`${next} durumuna taşı`}
                              className="-my-1 -mr-1 ml-auto hidden size-6 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-foreground/5 hover:text-primary focus-visible:inline-flex group-focus-within:inline-flex group-hover:inline-flex"
                            >
                              <ArrowRight className="size-4" />
                            </button>
                          )}
                        </div>
                      </li>
                    );
                  })
                )}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
};
