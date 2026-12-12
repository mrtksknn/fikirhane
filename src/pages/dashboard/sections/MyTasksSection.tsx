import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronRight, ChevronsUp } from "lucide-react";
import { Skeleton, SwipeAction, toast } from "@/components/ui";
import { addDaysISO, formatDate, todayLocalISO } from "@/lib/date";
import { taskCode } from "@/lib/taskCode";
import { cn } from "@/lib/utils";
import { taskService } from "@/services";
import type { MyTask } from "@/types";


type GroupId = "overdue" | "today" | "week" | "later" | "none";

const GROUPS: { id: GroupId; label: string }[] = [
  { id: "overdue", label: "Gecikmiş" },
  { id: "today", label: "Bugün" },
  { id: "week", label: "Bu hafta" },
  { id: "later", label: "Daha sonra" },
  { id: "none", label: "Tarihsiz" },
];

const groupOf = (task: MyTask, today: string, weekEnd: string): GroupId => {
  if (!task.due_date) return "none";
  if (task.due_date < today) return "overdue";
  if (task.due_date === today) return "today";
  if (task.due_date <= weekEnd) return "week";
  return "later";
};

const PRIORITY_RANK = { yuksek: 0, orta: 1, dusuk: 2 } as const;

/** Yüksek öncelik: başlığın önünde yukarı çift ok (Panom'da başka bir anlamı yoktur). Üzerine gelince adı görünür. */
export const PriorityDot: React.FC<{ task: Pick<MyTask, "priority"> }> = ({ task }) =>
  task.priority === "yuksek" ? (
    <span className="mr-1 inline-flex -translate-y-px align-middle text-warning" title="Yüksek öncelik">
      <ChevronsUp className="size-3.5" aria-hidden="true" />
      <span className="sr-only">Yüksek öncelik: </span>
    </span>
  ) : null;

/** Satır metni: başlık ve tek satır meta (kod · proje · yalnızca ilerleyen durum) */
const TaskText: React.FC<{ task: MyTask }> = ({ task: t }) => (
  <>
    <span className="line-clamp-2 text-sm font-medium leading-snug text-foreground md:block md:truncate" title={t.title}>
      <PriorityDot task={t} />
      {t.title}
    </span>
    <span className="block truncate text-meta text-muted-foreground">
      <span className="tabular-nums">{taskCode(t.project_title, t)}</span> · {t.project_title}
      {t.status !== "Yapılacak" && <span className="hidden md:inline"> · {t.status}</span>}
    </span>
  </>
);

export interface MyTasksSectionProps {
  tasks: MyTask[];
  isLoading: boolean;
  failed: boolean;
  onCompleted: (taskId: string) => void;
  /** "Geri al" ile görev listeye döner */
  onRestored: (task: MyTask) => void;
  /** Tablet bölünmüş görünüm: satıra dokununca sayfa değişmez, görev seçilir */
  onSelect?: (task: MyTask) => void;
  selectedId?: string | null;
  /** Telefon "Bugün": yalnız ilk N görev (önem sırasıyla) ve sağ üstte "Tümü" */
  limit?: number;
  title?: string;
  onShowAll?: () => void;
}

/** Bana atanan, tamamlanmamış görevler; son tarihe göre gruplu liste (Panom → Liste görünümü) */
export const MyTasksSection: React.FC<MyTasksSectionProps> = ({
  tasks,
  isLoading,
  failed,
  onCompleted,
  onRestored,
  onSelect,
  selectedId,
  limit,
  title = "Görevlerim",
  onShowAll,
}) => {
  const [completing, setCompleting] = useState<string | null>(null);

  const today = todayLocalISO();
  const weekEnd = addDaysISO(today, 6);

  const grouped = useMemo(() => {
    const map = new Map<GroupId, MyTask[]>();
    tasks.forEach((t) => {
      const g = groupOf(t, today, weekEnd);
      map.set(g, [...(map.get(g) ?? []), t]);
    });
    map.forEach((list) =>
      list.sort(
        (a, b) =>
          (a.due_date ?? "9").localeCompare(b.due_date ?? "9") || PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]
      )
    );
    // Sınır varsa grup sırasıyla ilk N görev kalır (gecikmiş → bugün → bu hafta …)
    if (limit) {
      let left = limit;
      GROUPS.forEach((g) => {
        const list = map.get(g.id) ?? [];
        map.set(g.id, list.slice(0, Math.max(left, 0)));
        left -= list.length;
      });
    }
    return map;
  }, [tasks, today, weekEnd, limit]);

  const complete = async (task: MyTask) => {
    setCompleting(task.id);
    try {
      await taskService.updateTask(task.project_id, task.id, { status: "Tamamlandı" });
      onCompleted(task.id);
      toast.withAction(`"${task.title}" tamamlandı.`, {
        label: "Geri al",
        onClick: async () => {
          try {
            await taskService.updateTask(task.project_id, task.id, { status: task.status });
            onRestored(task);
          } catch (err) {
            toast.error(err instanceof Error ? err.message : "Görev geri alınamadı.");
          }
        },
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Görev güncellenemedi.");
    } finally {
      setCompleting(null);
    }
  };

  return (
    <section aria-labelledby="my-tasks-title" className="glass-panel rounded-panel p-5 md:h-full md:p-6">
      <div className="relative z-10 flex h-full flex-col">
        <div className="flex items-center justify-between gap-3">
          <h2 id="my-tasks-title" className="flex items-center gap-2 font-display text-lg font-semibold tracking-heading text-foreground">
            {title}
            {!isLoading && !limit && <span className="text-meta font-normal tabular-nums text-muted-foreground">{tasks.length}</span>}
          </h2>
          {onShowAll && !isLoading && limit !== undefined && tasks.length > limit && (
            <button type="button" onClick={onShowAll} className="tap text-sm font-medium text-primary hover:underline">
              Tümü <span className="tabular-nums">{tasks.length}</span>
            </button>
          )}
        </div>

        {/* Masaüstünde kartın kalan yüksekliği; uzun liste burada kayar (sayfa kaymaz) */}
        <div className="fit-scroll -mr-3 pr-3 md:flex-1">
        {isLoading ? (
          <div className="mt-4 space-y-2" aria-busy="true">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : failed ? (
          <p className="mt-4 text-sm text-muted-foreground">Görevler yüklenemedi.</p>
        ) : tasks.length === 0 ? (
          <div className="mt-4 rounded-tile border border-dashed border-hairline p-4">
            <p className="text-sm font-medium text-foreground">Üzerinde açık görev yok</p>
            <p className="mt-0.5 text-sm text-muted-foreground">Projelerinin Görevler sekmesinden bir görevi kendine alabilirsin.</p>
          </div>
        ) : (
          <div className="mt-4 space-y-5">
            {GROUPS.filter((g) => grouped.get(g.id)?.length).map((g) => (
              <div key={g.id}>
                <h3
                  className={cn(
                    "mb-1.5 font-sans text-caption font-semibold",
                    g.id === "overdue" ? "text-destructive" : g.id === "today" ? "text-foreground" : "text-muted-foreground"
                  )}
                >
                  {g.label}
                  {!limit && <> · {grouped.get(g.id)!.length}</>}
                </h3>
                <ul className="divide-y divide-hairline">
                  <AnimatePresence initial={false}>
                    {grouped.get(g.id)!.map((t) => (
                      <motion.li
                        key={t.id}
                        layout
                        exit={{ opacity: 0, x: 12, transition: { duration: 0.2 } }}
                      >
                        <SwipeAction label="Tamamla" onAction={() => complete(t)} disabled={completing === t.id}>
                        <div
                          className={cn(
                            "flex items-center gap-3 py-3 md:py-2.5",
                            onSelect && "rounded-tile px-2 md:py-3",
                            selectedId === t.id && "glass-lens"
                          )}
                        >
                        <button
                          type="button"
                          onClick={() => complete(t)}
                          disabled={completing === t.id}
                          aria-label={`${t.title} görevini tamamlandı olarak işaretle`}
                          title="Tamamlandı olarak işaretle"
                          className="group flex size-6 shrink-0 items-center justify-center rounded-md border border-foreground/25 transition-colors hover:border-success hover:bg-success/10 disabled:opacity-50 md:size-5"
                        >
                          <Check className="size-3.5 text-success opacity-0 transition-opacity group-hover:opacity-100" aria-hidden="true" />
                        </button>
                        {onSelect ? (
                          <button
                            type="button"
                            onClick={() => onSelect(t)}
                            aria-pressed={selectedId === t.id}
                            className="tap min-w-0 flex-1 rounded-md text-left"
                          >
                            <TaskText task={t} />
                          </button>
                        ) : (
                          <Link to={`/projects/${t.project_id}?tab=tasks&gorev=${t.id}`} className="tap min-w-0 flex-1 rounded-md">
                            <TaskText task={t} />
                          </Link>
                        )}
                        {t.due_date && (
                          <span
                            className={cn(
                              "shrink-0 text-meta tabular-nums",
                              g.id === "overdue" ? "text-destructive" : "text-muted-foreground"
                            )}
                          >
                            {g.id === "today" ? "Bugün" : formatDate(t.due_date)}
                          </span>
                        )}
                        <ChevronRight className="size-4 shrink-0 text-muted-foreground/60 md:hidden" aria-hidden="true" />
                        </div>
                        </SwipeAction>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
              </div>
            ))}
          </div>
        )}
        </div>
      </div>
    </section>
  );
};
