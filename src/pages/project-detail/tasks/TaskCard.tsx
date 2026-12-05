import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { CalendarDays, Check, ChevronDown } from "lucide-react";
import { Avatar } from "@/components/ui";
import { formatDate, todayLocalISO } from "@/lib/date";
import { taskCode } from "@/lib/taskCode";
import { cn } from "@/lib/utils";
import { PRIORITY_LABELS, TASK_STATUSES, type TaskPriority, type TaskStatus, type TeamTask } from "@/types";

export const PRIORITY_TONE: Record<TaskPriority, string> = {
  yuksek: "border-warning/25 bg-warning/10 text-warning",
  orta: "border-primary/20 bg-primary/10 text-primary",
  dusuk: "border-hairline bg-foreground/5 text-muted-foreground",
};

/** Son tarih durumu: geçmiş (tamamlanmamış) / bugün / normal */
export const dueState = (task: Pick<TeamTask, "due_date" | "status">): "overdue" | "today" | "normal" | null => {
  if (!task.due_date) return null;
  if (task.status === "Tamamlandı") return "normal";
  const today = todayLocalISO();
  if (task.due_date < today) return "overdue";
  if (task.due_date === today) return "today";
  return "normal";
};

/** Klavye ve mobil için durum menüsü (sürükle-bırakın erişilebilir karşılığı) */
const StatusMenu: React.FC<{ status: TaskStatus; onChange: (s: TaskStatus) => void; label: string }> = ({
  status,
  onChange,
  label,
}) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((o) => !o);
        }}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={label}
        title="Durumu değiştir"
        className="flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-foreground/5 hover:text-foreground"
      >
        <ChevronDown className="size-4" aria-hidden="true" />
      </button>
      {open && (
        <ul role="menu" className="glass-popover absolute right-0 top-full z-nav mt-1 w-44 rounded-tile p-1">
          {TASK_STATUSES.map((s) => (
            <li key={s} role="none">
              <button
                type="button"
                role="menuitemradio"
                aria-checked={s === status}
                onClick={(e) => {
                  e.stopPropagation();
                  setOpen(false);
                  if (s !== status) onChange(s);
                }}
                className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm text-foreground hover:bg-foreground/5"
              >
                {s}
                {s === status && <Check className="size-4 text-primary" aria-hidden="true" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export interface TaskCardProps {
  task: TeamTask;
  projectTitle: string;
  onOpen: (task: TeamTask) => void;
  onStatusChange: (task: TeamTask, status: TaskStatus) => void;
  onDragStart: (taskId: string) => void;
  onDragEnd: () => void;
  dragging: boolean;
}

export const TaskCard: React.FC<TaskCardProps> = ({
  task,
  projectTitle,
  onOpen,
  onStatusChange,
  onDragStart,
  onDragEnd,
  dragging,
}) => {
  const code = taskCode(projectTitle, task);
  const due = dueState(task);
  const done = task.status === "Tamamlandı";

  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: dragging ? 0.4 : 1, y: 0 }}
      transition={{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }}
      className="list-none"
    >
      <div
        draggable
        onDragStart={(e) => {
          e.dataTransfer.setData("text/plain", task.id);
          e.dataTransfer.effectAllowed = "move";
          onDragStart(task.id);
        }}
        onDragEnd={onDragEnd}
        className="group cursor-grab rounded-tile border border-hairline bg-card/80 p-3 shadow-button transition-shadow duration-200 hover:shadow-glass active:cursor-grabbing"
      >
        <div className="flex items-start justify-between gap-2">
          <button
            type="button"
            onClick={() => onOpen(task)}
            className="min-w-0 flex-1 rounded-md text-left"
            aria-label={`${code} ${task.title} — detayı aç`}
          >
            <span className="block text-caption font-semibold tabular-nums text-muted-foreground">{code}</span>
            <span
              className={cn(
                "mt-0.5 block break-words text-sm font-medium",
                done ? "text-muted-foreground line-through decoration-muted-foreground/50" : "text-foreground"
              )}
            >
              {task.title}
            </span>
          </button>
          <StatusMenu status={task.status} onChange={(s) => onStatusChange(task, s)} label={`${code} durumunu değiştir`} />
        </div>

        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          {task.priority !== "orta" && (
            <span className={cn("rounded-full border px-2 py-0.5 text-caption font-semibold", PRIORITY_TONE[task.priority])}>
              {PRIORITY_LABELS[task.priority]}
            </span>
          )}
          {task.area && (
            <span className="rounded-full border border-hairline px-2 py-0.5 text-caption font-medium text-muted-foreground">
              {task.area}
            </span>
          )}
          {due && (
            <span
              className={cn(
                "inline-flex items-center gap-1 text-caption font-medium tabular-nums",
                due === "overdue" ? "text-destructive" : due === "today" ? "text-warning" : "text-muted-foreground"
              )}
            >
              <CalendarDays className="size-3" aria-hidden="true" />
              {due === "today" ? "Bugün" : formatDate(task.due_date)}
              {due === "overdue" && <span className="sr-only"> (gecikti)</span>}
            </span>
          )}
          <span className="ml-auto">
            {task.assignee_name ? (
              <span title={task.assignee_name}>
                <Avatar name={task.assignee_name} size="sm" />
              </span>
            ) : (
              <span className="text-caption text-muted-foreground">Atanmadı</span>
            )}
          </span>
        </div>
      </div>
    </motion.li>
  );
};
