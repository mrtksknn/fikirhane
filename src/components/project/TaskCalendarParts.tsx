import React from "react";
import { CalendarX2, Flag } from "lucide-react";
import { cn } from "@/lib/utils";
import { PRIORITY_DOT, type CalendarSpan, type CalendarTaskItem } from "./taskCalendarModel";

/** Izgaradaki küçük görev düğmesi */
export const TaskChip: React.FC<{ item: CalendarTaskItem; onOpen: (item: CalendarTaskItem) => void }> = ({ item, onOpen }) => (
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
export const DayList: React.FC<{ items: CalendarTaskItem[]; spans?: CalendarSpan[]; onOpen: (item: CalendarTaskItem) => void }> = ({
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

export const EmptyMonth = () => (
  <div className="flex items-center gap-3 rounded-tile bg-foreground/5 p-4">
    <CalendarX2 className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
    <p className="text-sm text-muted-foreground">Bu ay son tarihli görev yok. Önceki ya da sonraki aya bakabilirsin.</p>
  </div>
);
