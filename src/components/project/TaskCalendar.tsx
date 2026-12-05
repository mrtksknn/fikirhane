import React, { useMemo, useState } from "react";
import { CalendarX2, ChevronLeft, ChevronRight, Flag, X } from "lucide-react";
import { Button, Skeleton } from "@/components/ui";
import {
  WEEKDAY_SHORT,
  addMonthsISO,
  formatLongDay,
  formatMonth,
  formatRange,
  monthStartISO,
  monthWeeksISO,
  todayLocalISO,
} from "@/lib/date";
import { cn } from "@/lib/utils";
import type { TaskPriority } from "@/types";

/** Takvimde bir görev (son tarihine yerleşir) */
export interface CalendarTaskItem {
  id: string;
  /** Görev kodu, ör. "F-20" */
  code: string;
  title: string;
  /** YYYY-MM-DD */
  date: string;
  done: boolean;
  priority: TaskPriority;
  /** İkincil bilgi: proje adı, durum… */
  meta?: string;
}

/** Takvimde bir aralık şeridi (sprint) */
export interface CalendarSpan {
  id: string;
  label: string;
  /** YYYY-MM-DD */
  start: string;
  end: string;
  /** İpucu / mobil listede ek bilgi (ör. proje adı) */
  meta?: string;
}

export interface TaskCalendarProps {
  /** Gösterilen ay: "YYYY-MM-01" */
  month: string;
  onMonthChange: (month: string) => void;
  items: CalendarTaskItem[];
  spans?: CalendarSpan[];
  onOpen: (item: CalendarTaskItem) => void;
  isLoading?: boolean;
  /** Takvimin altındaki kısa not (ör. "3 tarihsiz görev takvimde görünmez") */
  footnote?: React.ReactNode;
  /** Sıkı görünüm (ekrana sığan sayfalar): gün başına 2 görev, 2 sprint şeridi, alçak satırlar */
  compact?: boolean;
}

const MAX_PER_DAY = 3;
const MAX_LANES = 3;

// Tailwind sınıfları dinamik üretilemez: sütun başı ve genişliği sabit listeden seçilir
const COL_START = ["col-start-1", "col-start-2", "col-start-3", "col-start-4", "col-start-5", "col-start-6", "col-start-7"];
const COL_SPAN = ["col-span-1", "col-span-2", "col-span-3", "col-span-4", "col-span-5", "col-span-6", "col-span-7"];

const PRIORITY_DOT: Record<TaskPriority, string> = {
  yuksek: "bg-warning",
  orta: "bg-primary",
  dusuk: "bg-foreground/30",
};

const PRIORITY_RANK: Record<TaskPriority, number> = { yuksek: 0, orta: 1, dusuk: 2 };

/** Haftaya düşen şerit parçası: hangi sütunda başlar, kaç gün sürer, uçları gerçek mi */
interface SpanSegment {
  span: CalendarSpan;
  col: number;
  length: number;
  startsHere: boolean;
  endsHere: boolean;
  lane: number;
}

const segmentsForWeek = (week: string[], spans: CalendarSpan[]): SpanSegment[] => {
  const first = week[0];
  const last = week[6];
  const overlapping = spans
    .filter((s) => s.start <= last && s.end >= first)
    .sort((a, b) => a.start.localeCompare(b.start) || b.end.localeCompare(a.end));
  const laneEnds: string[] = [];
  return overlapping.map((span) => {
    const from = span.start < first ? first : span.start;
    const to = span.end > last ? last : span.end;
    const col = week.indexOf(from);
    const length = week.indexOf(to) - col + 1;
    let lane = laneEnds.findIndex((end) => end < from);
    if (lane === -1) lane = laneEnds.length;
    laneEnds[lane] = to;
    return { span, col, length, startsHere: span.start >= first, endsHere: span.end <= last, lane };
  });
};

/**
 * Aylık görev takvimi. Masaüstünde ay ızgarası (sprint şeritleri + gün başına en çok 3 görev,
 * fazlası gün listesinde); mobilde küçük ay ızgarası + seçili günün listesi. Göreve dokununca `onOpen`.
 */
export const TaskCalendar: React.FC<TaskCalendarProps> = ({
  month,
  onMonthChange,
  items,
  spans = [],
  onOpen,
  isLoading,
  footnote,
  compact = false,
}) => {
  const perDay = compact ? 2 : MAX_PER_DAY;
  const maxLanes = compact ? 2 : MAX_LANES;
  const today = todayLocalISO();
  const [selected, setSelected] = useState<string | null>(null);
  const weeks = useMemo(() => monthWeeksISO(month), [month]);
  const monthKey = month.slice(0, 7);

  const byDay = useMemo(() => {
    const map = new Map<string, CalendarTaskItem[]>();
    items.forEach((it) => map.set(it.date, [...(map.get(it.date) ?? []), it]));
    map.forEach((list) =>
      list.sort((a, b) => Number(a.done) - Number(b.done) || PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority])
    );
    return map;
  }, [items]);

  const go = (delta: number) => {
    setSelected(null);
    setPicked(null);
    onMonthChange(addMonthsISO(month, delta));
  };
  const isThisMonth = monthStartISO(today) === month;

  const monthDays = weeks.flat().filter((d) => d.slice(0, 7) === monthKey);
  const agendaDays = monthDays.filter((d) => byDay.get(d)?.length);
  const monthSpans = spans.filter((s) => s.start <= monthDays[monthDays.length - 1] && s.end >= monthDays[0]);

  // Mobil: seçili gün (varsayılan bugün → ilk görevli gün → ayın ilk günü)
  const [picked, setPicked] = useState<string | null>(null);
  const mobileDay =
    picked && picked.slice(0, 7) === monthKey
      ? picked
      : monthDays.includes(today)
        ? today
        : (agendaDays[0] ?? monthDays[0]);
  const touchX = React.useRef<number | null>(null);
  const onTouchStart = (e: React.TouchEvent) => {
    touchX.current = e.touches[0].clientX;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchX.current;
    touchX.current = null;
    if (Math.abs(dx) > 70) go(dx < 0 ? 1 : -1);
  };

  const toggleDay = (day: string) => setSelected((cur) => (cur === day ? null : day));

  return (
    <div className="space-y-4">
      {/* Ay gezinmesi */}
      <div className="flex items-center gap-2">
        <h3 className="min-w-0 flex-1 font-display text-base font-semibold tracking-heading text-foreground" aria-live="polite">
          {formatMonth(month)}
        </h3>
        {!isThisMonth && (
          <Button variant="outline" size="sm" onClick={() => {
              setSelected(null);
              setPicked(null);
              onMonthChange(monthStartISO(today));
            }}>
            Bugün
          </Button>
        )}
        <Button variant="ghost" size="icon-sm" aria-label="Önceki ay" onClick={() => go(-1)}>
          <ChevronLeft />
        </Button>
        <Button variant="ghost" size="icon-sm" aria-label="Sonraki ay" onClick={() => go(1)}>
          <ChevronRight />
        </Button>
      </div>

      {isLoading ? (
        <Skeleton className="h-96 w-full" />
      ) : (
        <>
          {/* Masaüstü: ay ızgarası */}
          <div className="hidden overflow-hidden rounded-tile border border-hairline md:block">
            <div className="grid grid-cols-7 bg-foreground/5">
              {WEEKDAY_SHORT.map((d, i) => (
                <div key={d} className={cn("px-2 py-1.5 text-caption font-semibold text-muted-foreground", i >= 5 && "text-muted-foreground/70")}>
                  {d}
                </div>
              ))}
            </div>

            {weeks.map((week) => {
              const segments = segmentsForWeek(week, spans);
              const laneCount = Math.min(maxLanes, segments.reduce((n, s) => Math.max(n, s.lane + 1), 0));
              return (
                <div key={week[0]} className="relative border-t border-hairline">
                  {/* Arka plan: gün sütunları */}
                  <div className="absolute inset-0 grid grid-cols-7" aria-hidden="true">
                    {week.map((day, i) => (
                      <div
                        key={day}
                        className={cn(
                          i > 0 && "border-l border-hairline",
                          day.slice(0, 7) !== monthKey && "bg-foreground/5",
                          day === selected && "bg-primary-soft"
                        )}
                      />
                    ))}
                  </div>

                  {/* Gün numaraları */}
                  <div className="relative grid grid-cols-7">
                    {week.map((day) => {
                      const count = byDay.get(day)?.length ?? 0;
                      const outside = day.slice(0, 7) !== monthKey;
                      return (
                        <div key={day} className="px-1.5 pt-1.5">
                          <button
                            type="button"
                            onClick={() => toggleDay(day)}
                            aria-pressed={day === selected}
                            aria-label={`${formatLongDay(day)}${count ? `, ${count} görev` : ""}`}
                            className={cn(
                              "inline-flex size-7 items-center justify-center rounded-full text-xs font-semibold tabular-nums transition-colors duration-150",
                              day === today
                                ? "bg-primary text-primary-foreground"
                                : outside
                                  ? "text-muted-foreground/60 hover:bg-foreground/5"
                                  : "text-foreground hover:bg-foreground/5"
                            )}
                          >
                            {Number(day.slice(8))}
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  {/* Sprint şeritleri */}
                  {Array.from({ length: laneCount }, (_, lane) => (
                    <div key={lane} className="relative mt-1 grid grid-cols-7">
                      {segments
                        .filter((s) => s.lane === lane)
                        .map((s) => (
                          <div
                            key={s.span.id}
                            title={`${s.span.label}${s.span.meta ? ` · ${s.span.meta}` : ""} · ${formatRange(s.span.start, s.span.end)}`}
                            className={cn(
                              COL_START[s.col],
                              COL_SPAN[s.length - 1],
                              "flex h-5 min-w-0 items-center gap-1 border-y border-primary/25 bg-primary/15 px-2 text-micro font-semibold text-primary",
                              s.startsHere ? "ml-1 rounded-l-full border-l" : "",
                              s.endsHere ? "mr-1 rounded-r-full border-r" : ""
                            )}
                          >
                            {(s.startsHere || s.col === 0) && (
                              <>
                                <Flag className="size-3 shrink-0" aria-hidden="true" />
                                <span className="truncate">{s.span.label}</span>
                              </>
                            )}
                          </div>
                        ))}
                    </div>
                  ))}

                  {/* Görevler */}
                  <div className={cn("relative grid grid-cols-7 pb-1.5 pt-1", compact ? "min-h-10" : "min-h-20")}>
                    {week.map((day) => {
                      const list = byDay.get(day) ?? [];
                      const rest = list.length - perDay;
                      return (
                        <ul key={day} className="min-w-0 space-y-0.5 px-1">
                          {list.slice(0, perDay).map((it) => (
                            <li key={it.id}>
                              <TaskChip item={it} onOpen={onOpen} />
                            </li>
                          ))}
                          {rest > 0 && (
                            <li>
                              <button
                                type="button"
                                onClick={() => setSelected(day)}
                                className="w-full rounded-md px-1.5 py-0.5 text-left text-caption font-semibold text-primary hover:bg-foreground/5"
                              >
                                +{rest} görev daha
                              </button>
                            </li>
                          )}
                        </ul>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Masaüstü: seçili günün tam listesi */}
          {selected && (
            <div className="hidden rounded-tile border border-hairline p-4 md:block">
              <div className="mb-2 flex items-center justify-between gap-2">
                <h4 className="text-sm font-semibold text-foreground">{formatLongDay(selected)}</h4>
                <Button variant="ghost" size="icon-sm" aria-label="Gün listesini kapat" onClick={() => setSelected(null)}>
                  <X />
                </Button>
              </div>
              <DayList items={byDay.get(selected) ?? []} spans={spans.filter((s) => s.start <= selected && s.end >= selected)} onOpen={onOpen} />
            </div>
          )}

          {/* Mobil: küçük ay ızgarası (nokta = görev) + seçili günün listesi */}
          <div className="space-y-3 md:hidden" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
            <div className="glass-panel rounded-tile p-2">
              <div className="grid grid-cols-7 pb-1" aria-hidden="true">
                {WEEKDAY_SHORT.map((d) => (
                  <span key={d} className="text-center text-micro font-semibold text-muted-foreground">
                    {d.slice(0, 2)}
                  </span>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-y-0.5">
                {weeks.flat().map((day) => {
                  const list = byDay.get(day) ?? [];
                  const outside = day.slice(0, 7) !== monthKey;
                  const inSprint = spans.some((s) => s.start <= day && s.end >= day);
                  const open = list.filter((i) => !i.done).length;
                  const isSel = day === mobileDay;
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => setPicked(day)}
                      aria-pressed={isSel}
                      aria-label={`${formatLongDay(day)}${list.length ? `, ${list.length} görev` : ""}`}
                      className={cn(
                        "flex h-11 flex-col items-center justify-center gap-0.5 rounded-lg transition-colors duration-150",
                        inSprint && !isSel && "bg-primary/10",
                        isSel && "bg-primary text-primary-foreground",
                        outside && !isSel && "opacity-40"
                      )}
                    >
                      <span
                        className={cn(
                          "text-sm font-semibold tabular-nums",
                          !isSel && day === today && "text-primary underline decoration-2 underline-offset-4"
                        )}
                      >
                        {Number(day.slice(8))}
                      </span>
                      <span className="flex h-1.5 items-center gap-0.5" aria-hidden="true">
                        {list.slice(0, 3).map((it) => (
                          <span
                            key={it.id}
                            className={cn("size-1.5 rounded-full", isSel ? "bg-primary-foreground" : it.done ? "bg-success" : PRIORITY_DOT[it.priority])}
                          />
                        ))}
                        {open > 3 && <span className={cn("text-micro leading-none", isSel ? "text-primary-foreground" : "text-muted-foreground")}>+</span>}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {monthSpans.length > 0 && (
              <ul className="flex gap-1.5 overflow-x-auto pb-1" aria-label="Bu ayın sprintleri">
                {monthSpans.map((s) => (
                  <li
                    key={s.id}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full border border-primary/20 bg-primary-soft px-2.5 py-1 text-caption font-semibold text-primary"
                  >
                    <Flag className="size-3" aria-hidden="true" />
                    {s.label}
                    <span className="font-normal tabular-nums text-primary/80">· {formatRange(s.start, s.end)}</span>
                  </li>
                ))}
              </ul>
            )}

            <section aria-label={formatLongDay(mobileDay)} className="glass-panel rounded-tile p-3">
              <h4 className={cn("mb-1 text-sm font-semibold", mobileDay === today ? "text-primary" : "text-foreground")}>
                {mobileDay === today ? `Bugün · ${formatLongDay(mobileDay)}` : formatLongDay(mobileDay)}
              </h4>
              <DayList items={byDay.get(mobileDay) ?? []} spans={spans.filter((s) => s.start <= mobileDay && s.end >= mobileDay)} onOpen={onOpen} />
            </section>
          </div>

          {/* Ayda hiç görev yoksa */}
          {agendaDays.length === 0 && (
            <div>
              <EmptyMonth />
            </div>
          )}

          {footnote && <p className="text-xs text-muted-foreground">{footnote}</p>}
        </>
      )}
    </div>
  );
};

/** Izgaradaki küçük görev düğmesi */
const TaskChip: React.FC<{ item: CalendarTaskItem; onOpen: (item: CalendarTaskItem) => void }> = ({ item, onOpen }) => (
  <button
    type="button"
    onClick={() => onOpen(item)}
    title={`${item.code} · ${item.title}${item.meta ? ` · ${item.meta}` : ""}`}
    aria-label={`${item.code} ${item.title}${item.done ? ", tamamlandı" : ""}`}
    className={cn(
      "flex w-full min-w-0 items-start gap-1.5 rounded-md px-1.5 py-0.5 text-left text-xs leading-snug transition-colors duration-150 hover:bg-foreground/5",
      item.done ? "text-muted-foreground line-through" : "text-foreground"
    )}
  >
    <span
      className={cn("mt-1 size-1.5 shrink-0 rounded-full", item.done ? "bg-success" : PRIORITY_DOT[item.priority])}
      aria-hidden="true"
    />
    {/* Dar hücrede başlık iki satıra kadar sarar (tek satırda "F-34 Mo…" anlamsız kalıyordu) */}
    <span className="line-clamp-2 min-w-0 break-words">
      <span className="font-semibold tabular-nums">{item.code}</span> {item.title}
    </span>
  </button>
);

/** Bir günün görevleri (ve o günü kapsayan sprintler) — tam satırlar */
const DayList: React.FC<{ items: CalendarTaskItem[]; spans?: CalendarSpan[]; onOpen: (item: CalendarTaskItem) => void }> = ({
  items,
  spans = [],
  onOpen,
}) => (
  <div className="space-y-2">
    {spans.length > 0 && (
      <p className="flex flex-wrap items-center gap-1.5 text-xs text-primary">
        <Flag className="size-3.5" aria-hidden="true" />
        {spans.map((s) => `${s.label}${s.meta ? ` (${s.meta})` : ""}`).join(" · ")}
      </p>
    )}
    {items.length === 0 ? (
      <p className="text-sm text-muted-foreground">Bu güne tarihli görev yok.</p>
    ) : (
      <ul className="divide-y divide-hairline">
        {items.map((it) => (
          <li key={it.id}>
            <button
              type="button"
              onClick={() => onOpen(it)}
              className="flex w-full items-center gap-3 rounded-lg px-1 py-2.5 text-left transition-colors duration-150 hover:bg-foreground/5"
            >
              <span className={cn("size-2 shrink-0 rounded-full", it.done ? "bg-success" : PRIORITY_DOT[it.priority])} aria-hidden="true" />
              <span className="min-w-0 flex-1">
                <span className={cn("block truncate text-sm font-medium", it.done ? "text-muted-foreground line-through" : "text-foreground")}>
                  {it.title}
                </span>
                <span className="block truncate text-xs text-muted-foreground">
                  {it.code}
                  {it.meta ? ` · ${it.meta}` : ""}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    )}
  </div>
);

const EmptyMonth = () => (
  <div className="flex items-center gap-3 rounded-tile bg-foreground/5 p-4">
    <CalendarX2 className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
    <p className="text-sm text-muted-foreground">Bu ay son tarihli görev yok. Önceki ya da sonraki aya bakabilirsin.</p>
  </div>
);
