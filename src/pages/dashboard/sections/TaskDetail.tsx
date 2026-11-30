import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle2, ExternalLink, X } from "lucide-react";
import { Button, Skeleton } from "@/components/ui";
import { formatDate, todayLocalISO } from "@/lib/date";
import { taskCode } from "@/lib/taskCode";
import { cn } from "@/lib/utils";
import { taskService } from "@/services";
import { PRIORITY_LABELS, TASK_STATUSES, type MyTask, type TaskDetail as Detail, type TaskStatus } from "@/types";

const SHORT: Record<TaskStatus, string> = {
  Yapılacak: "Yapılacak",
  "Devam ediyor": "Devam",
  İncelemede: "İnceleme",
  Tamamlandı: "Bitti",
};

export interface TaskDetailProps {
  task: MyTask;
  onMove: (task: MyTask, status: TaskStatus) => void;
  /** Panelde kapat düğmesi (dikeyde yan panel; yatayda gösterilmez) */
  onClose?: () => void;
  /** Yan panelde (Sheet) başlık ve kod zaten panel başlığında: tekrar gösterilmez */
  inSheet?: boolean;
  className?: string;
}

/**
 * Panom tablet — seçili görevin ayrıntısı. Durum büyük dokunma düğmeleriyle değişir (sürükleme yok),
 * "Tamamla" ana eylem; "Projede aç" görevin projesindeki tam düzenleme paneline gider.
 */
export const TaskDetail: React.FC<TaskDetailProps> = ({ task, onMove, onClose, inSheet, className }) => {
  const navigate = useNavigate();
  const [detail, setDetail] = useState<Detail | null>(null);
  const today = todayLocalISO();
  const done = task.status === "Tamamlandı";
  const overdue = !done && !!task.due_date && task.due_date < today;

  useEffect(() => {
    let cancelled = false;
    setDetail(null);
    taskService
      .getTaskDetail(task.id)
      .then((d) => !cancelled && setDetail(d))
      .catch(() => !cancelled && setDetail({ id: task.id, description: "", area: task.area, sprint_name: null }));
    return () => {
      cancelled = true;
    };
  }, [task.id, task.area]);

  return (
    <article aria-labelledby={`task-${task.id}`} className={cn("flex h-full min-h-0 flex-col gap-5", className)}>
      {!inSheet && (
      <>
      <div className="flex items-start gap-3">
        <p className="min-w-0 flex-1 truncate text-caption font-semibold text-muted-foreground">
          {taskCode(task.project_title, task)} · {task.project_title}
          {detail?.sprint_name ? ` · ${detail.sprint_name}` : ""}
        </p>
        {onClose && (
          <Button variant="ghost" size="icon-sm" aria-label="Ayrıntıyı kapat" onClick={onClose} className="-mr-1 -mt-1">
            <X />
          </Button>
        )}
      </div>

      <h2 id={`task-${task.id}`} className={cn("-mt-3 font-display text-2xl font-semibold tracking-heading", done ? "text-muted-foreground line-through" : "text-foreground")}>
        {task.title}
      </h2>
      </>
      )}

      {/* Tek meta satırı: son tarih · öncelik · alan · sprint (rozet yığını yok) */}
      <p className="-mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-meta text-muted-foreground">
        <span className={cn("tabular-nums", overdue && "font-semibold text-destructive")}>
          {task.due_date
            ? task.due_date === today
              ? "Bugün teslim"
              : `${overdue ? "Gecikti · " : "Son tarih "}${formatDate(task.due_date)}`
            : "Son tarih yok"}
        </span>
        {task.priority === "yuksek" && (
          <>
            <span className="inline-flex items-center gap-1.5 text-foreground">
              <span className="text-muted-foreground" aria-hidden="true">·</span>
              <span className="size-1.5 rounded-full bg-warning" aria-hidden="true" />
              {PRIORITY_LABELS.yuksek} öncelik
            </span>
          </>
        )}
        {(detail?.area || task.area) && (
          <>
            <span>
              <span aria-hidden="true">· </span>
              {detail?.area || task.area}
            </span>
          </>
        )}
        {inSheet && detail?.sprint_name && (
          <>
            <span>
              <span aria-hidden="true">· </span>
              {detail.sprint_name}
            </span>
          </>
        )}
      </p>

      <div>
        <h3 className="text-caption font-semibold text-muted-foreground">Durum</h3>
        <div role="radiogroup" aria-label="Görev durumu" className="mt-2 grid grid-cols-4 gap-2">
          {TASK_STATUSES.map((s) => {
            const on = task.status === s;
            return (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => !on && onMove(task, s)}
                className={cn(
                  "tap min-h-12 rounded-tile px-2 text-sm font-semibold transition-colors duration-150",
                  on ? "glass-lens" : "glass-control text-muted-foreground hover:text-foreground"
                )}
              >
                {SHORT[s]}
              </button>
            );
          })}
        </div>
      </div>

      <div className="fit-scroll -mr-2 min-h-0 flex-1 pr-2">
        {detail === null ? (
          <div className="space-y-2" aria-hidden="true">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        ) : detail.description ? (
          <p className="whitespace-pre-line text-sm leading-relaxed text-foreground/90">{detail.description}</p>
        ) : (
          <p className="text-sm text-muted-foreground">Açıklama yok.</p>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {!done && (
          <Button variant="primary" leftIcon={<CheckCircle2 />} onClick={() => onMove(task, "Tamamlandı")} className="tap">
            Tamamla
          </Button>
        )}
        <Button
          variant="outline"
          leftIcon={<ExternalLink />}
          onClick={() => navigate(`/projects/${task.project_id}?tab=tasks&gorev=${task.id}`)}
          className="tap"
        >
          Projede aç
        </Button>
      </div>
    </article>
  );
};
