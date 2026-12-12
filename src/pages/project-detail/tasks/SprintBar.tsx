import React from "react";
import { Flag, Pencil, Plus, Trash2 } from "lucide-react";
import { Button, DropdownSelect } from "@/components/ui";
import { formatRange } from "@/lib/date";
import { cn } from "@/lib/utils";
import type { ProjectSprint } from "@/types";
import { ALL, BACKLOG, type View } from "./tasksModel";

export interface SprintBarProps {
  sprints: ProjectSprint[];
  sprint: string;
  onSprintChange: (id: string) => void;
  currentSprint: ProjectSprint | undefined;
  isOwner: boolean;
  view: View;
  doneCount: number;
  totalCount: number;
  onEditSprint: () => void;
  onDeleteSprint: () => void;
  onNewSprint: () => void;
  onNewTask: () => void;
}

/** Sprint çubuğu: üst satır seçici + eylemler, alt satır ilerleme; altında sprint hedefi */
export const SprintBar: React.FC<SprintBarProps> = ({
  sprints,
  sprint,
  onSprintChange,
  currentSprint,
  isOwner,
  view,
  doneCount,
  totalCount,
  onEditSprint,
  onDeleteSprint,
  onNewSprint,
  onNewTask,
}) => {
  const sprintOptions = [
    { id: ALL, label: "Tüm görevler" },
    ...sprints.map((s) => ({ id: s.id, label: s.name })),
    { id: BACKLOG, label: "Sprintsiz görevler" },
  ];

  return (
    <>
      <div className="space-y-2">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <div className="min-w-0 flex-1 sm:flex-none">
            <DropdownSelect options={sprintOptions} value={sprint} onChange={onSprintChange} icon={<Flag className="size-4" />} size="md" />
          </div>
          {isOwner && currentSprint && (
            <>
              <Button variant="ghost" size="icon-sm" aria-label={`${currentSprint.name} sprintini düzenle`} title="Sprinti düzenle" onClick={onEditSprint}>
                <Pencil />
              </Button>
              <Button variant="ghost" size="icon-sm" aria-label={`${currentSprint.name} sprintini sil`} title="Sprinti sil" onClick={onDeleteSprint}>
                <Trash2 />
              </Button>
            </>
          )}
          <div className="flex items-center gap-2 sm:ml-auto">
            {isOwner && (
              <>
                <Button variant="outline" size="icon-sm" aria-label="Yeni sprint" title="Yeni sprint" onClick={onNewSprint} className="sm:hidden">
                  <Plus />
                </Button>
                <Button variant="outline" size="sm" leftIcon={<Plus />} onClick={onNewSprint} className="hidden sm:inline-flex">
                  Sprint
                </Button>
              </>
            )}
            <Button variant="primary" size="sm" leftIcon={<Plus />} onClick={onNewTask} className={cn(view === "calendar" && "hidden sm:inline-flex")}>
              Görev ekle
            </Button>
          </div>
        </div>
        <div className="flex items-center gap-3 text-meta text-muted-foreground">
          <span className="shrink-0">
            <span className="font-semibold tabular-nums text-foreground">{doneCount}/{totalCount}</span> tamamlandı
          </span>
          <span className="h-1 min-w-8 flex-1 overflow-hidden rounded-full bg-foreground/10" aria-hidden="true">
            <span
              className="block h-full rounded-full bg-primary"
              style={{ width: `${totalCount ? Math.round((doneCount / totalCount) * 100) : 0}%` }}
            />
          </span>
          {currentSprint && (currentSprint.start_date || currentSprint.end_date) && (
            <span className="shrink-0 tabular-nums">{formatRange(currentSprint.start_date, currentSprint.end_date)}</span>
          )}
        </div>
      </div>
      {currentSprint?.goal && <p className="-mt-2 line-clamp-2 text-sm text-muted-foreground">Hedef: {currentSprint.goal}</p>}
    </>
  );
};
