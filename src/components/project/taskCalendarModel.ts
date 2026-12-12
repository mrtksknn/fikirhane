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

export const MAX_PER_DAY = 3;
export const MAX_LANES = 3;

// Tailwind sınıfları dinamik üretilemez: sütun başı ve genişliği sabit listeden seçilir
export const COL_START = ["col-start-1", "col-start-2", "col-start-3", "col-start-4", "col-start-5", "col-start-6", "col-start-7"];
export const COL_SPAN = ["col-span-1", "col-span-2", "col-span-3", "col-span-4", "col-span-5", "col-span-6", "col-span-7"];

export const PRIORITY_DOT: Record<TaskPriority, string> = {
  yuksek: "bg-warning",
  orta: "bg-primary",
  dusuk: "bg-foreground/30",
};

export const PRIORITY_RANK: Record<TaskPriority, number> = { yuksek: 0, orta: 1, dusuk: 2 };

/** Haftaya düşen şerit parçası: hangi sütunda başlar, kaç gün sürer, uçları gerçek mi */
export interface SpanSegment {
  span: CalendarSpan;
  col: number;
  length: number;
  startsHere: boolean;
  endsHere: boolean;
  lane: number;
}

export const segmentsForWeek = (week: string[], spans: CalendarSpan[]): SpanSegment[] => {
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
