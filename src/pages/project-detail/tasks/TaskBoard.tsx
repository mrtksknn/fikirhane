import React, { useState } from "react";
import { Plus } from "lucide-react";
import { Button, SegmentedControl } from "@/components/ui";
import { PHONE_QUERY, useMediaQuery } from "@/hooks";
import { cn } from "@/lib/utils";
import { TASK_STATUSES, type TaskStatus, type TeamTask } from "@/types";
import { TaskCard } from "./TaskCard";

const DOT: Record<TaskStatus, string> = {
  Yapılacak: "bg-foreground/40",
  "Devam ediyor": "bg-primary",
  İncelemede: "bg-warning",
  Tamamlandı: "bg-success",
};

export interface TaskBoardProps {
  tasks: TeamTask[];
  projectTitle: string;
  onOpen: (task: TeamTask) => void;
  onAdd: (status: TaskStatus) => void;
  onMove: (task: TeamTask, status: TaskStatus) => void;
}

/**
 * Dört sütunlu kanban. Masaüstünde sürükle-bırak (HTML5); her kartta ayrıca durum menüsü
 * var, böylece klavye ve dokunmatik kullanıcılar da taşıyabilir.
 */
export const TaskBoard: React.FC<TaskBoardProps> = ({ tasks, projectTitle, onOpen, onAdd, onMove }) => {
  const [dragId, setDragId] = useState<string | null>(null);
  const [over, setOver] = useState<TaskStatus | null>(null);
  const isPhone = useMediaQuery(PHONE_QUERY);
  const [phoneStatus, setPhoneStatus] = useState<TaskStatus>("Yapılacak");

  const byStatus = (s: TaskStatus) =>
    tasks.filter((t) => t.status === s).sort((a, b) => a.position - b.position || a.number - b.number);

  const drop = (status: TaskStatus, e: React.DragEvent) => {
    e.preventDefault();
    const id = e.dataTransfer.getData("text/plain") || dragId;
    setOver(null);
    setDragId(null);
    const task = tasks.find((t) => t.id === id);
    if (task && task.status !== status) onMove(task, status);
  };

  /* Telefon: dört dar sütun yerine durum sekmeleri + tek liste (başparmakla erişilir, yatay kaydırma yok) */
  if (isPhone) {
    const list = byStatus(phoneStatus);
    return (
      <div className="space-y-3">
        <div className="no-scrollbar -mx-4 overflow-x-auto px-4">
          <SegmentedControl<TaskStatus>
            label="Duruma göre"
            value={phoneStatus}
            onChange={setPhoneStatus}
            options={TASK_STATUSES.map((s) => ({ value: s, label: s, count: byStatus(s).length }))}
          />
        </div>
        <ul className="flex flex-col gap-2" aria-label={`${phoneStatus} görevleri`}>
          {list.length === 0 ? (
            <li className="glass-panel flex flex-col items-center gap-3 rounded-card p-6 text-center text-sm text-muted-foreground">
              Bu durumda görev yok.
              <Button variant="outline" size="sm" leftIcon={<Plus />} onClick={() => onAdd(phoneStatus)}>
                Görev ekle
              </Button>
            </li>
          ) : (
            list.map((t) => (
              <TaskCard key={t.id} task={t} projectTitle={projectTitle} onOpen={onOpen} onStatusChange={onMove} onDragStart={setDragId} onDragEnd={() => setDragId(null)} dragging={false} />
            ))
          )}
        </ul>
      </div>
    );
  }

  return (
    <div className="no-scrollbar -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 lg:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0">
      {TASK_STATUSES.map((status) => {
        const list = byStatus(status);
        return (
          <section
            key={status}
            aria-label={`${status} (${list.length})`}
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
              "glass-panel flex w-72 shrink-0 snap-start flex-col rounded-card p-3 transition-shadow duration-200 lg:w-auto",
              over === status && "ring-2 ring-primary/40"
            )}
          >
            <header className="relative z-10 flex items-center justify-between px-1 pb-3">
              <h3 className="flex items-center gap-2 font-sans text-sm font-semibold text-foreground">
                <span className={cn("size-2 rounded-full", DOT[status])} aria-hidden="true" />
                {status}
                <span className="text-xs font-normal tabular-nums text-muted-foreground">{list.length}</span>
              </h3>
              <Button variant="ghost" size="icon-sm" aria-label={`${status} sütununa görev ekle`} title="Görev ekle" onClick={() => onAdd(status)}>
                <Plus />
              </Button>
            </header>
            <ul className="relative z-10 flex min-h-24 flex-1 flex-col gap-2">
              {list.length === 0 ? (
                <li className="flex flex-1 items-center justify-center rounded-tile border border-dashed border-hairline p-4 text-xs text-muted-foreground">
                  {over === status ? "Buraya bırak" : "Görev yok"}
                </li>
              ) : (
                list.map((t) => (
                  <TaskCard
                    key={t.id}
                    task={t}
                    projectTitle={projectTitle}
                    onOpen={onOpen}
                    onStatusChange={onMove}
                    onDragStart={setDragId}
                    onDragEnd={() => {
                      setDragId(null);
                      setOver(null);
                    }}
                    dragging={dragId === t.id}
                  />
                ))
              )}
            </ul>
          </section>
        );
      })}
    </div>
  );
};
