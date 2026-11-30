/** Tarih yardımcıları — tüm biçimler Türkçe */

const DAY = 24 * 60 * 60 * 1000;

/** "bugün", "dün", "3 gün önce", "2 hafta önce", "14 Eyl 2026" */
export function formatRelative(iso?: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const startOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((startOf(new Date()) - startOf(date)) / DAY);
  if (days <= 0) return "bugün";
  if (days === 1) return "dün";
  if (days < 7) return `${days} gün önce`;
  if (days < 30) return `${Math.floor(days / 7)} hafta önce`;
  return formatDate(iso);
}

/** "20 Ara 2026" (yıl verilmezse bu yılın tarihleri yılsız) */
export function formatDate(iso?: string | null, opts: { withYear?: boolean } = {}): string {
  if (!iso) return "";
  const date = new Date(iso.length === 10 ? `${iso}T00:00:00` : iso);
  if (Number.isNaN(date.getTime())) return "";
  const showYear = opts.withYear ?? date.getFullYear() !== new Date().getFullYear();
  return date.toLocaleDateString("tr-TR", {
    day: "numeric",
    month: "short",
    ...(showYear ? { year: "numeric" } : {}),
  });
}

/** "3–13 Kas 2026" ya da "28 Kas – 9 Ara" */
export function formatRange(start?: string | null, end?: string | null): string {
  if (!start && !end) return "";
  if (!start || !end) return formatDate(start || end, { withYear: true });
  const s = new Date(`${start}T00:00:00`);
  const e = new Date(`${end}T00:00:00`);
  if (s.getMonth() === e.getMonth() && s.getFullYear() === e.getFullYear()) {
    return `${s.getDate()}–${formatDate(end, { withYear: true })}`;
  }
  return `${formatDate(start)} – ${formatDate(end, { withYear: true })}`;
}

/** Bugünden hedef tarihe kalan gün (geçmişse negatif) */
export function daysUntil(iso?: string | null): number | null {
  if (!iso) return null;
  const target = new Date(`${iso}T00:00:00`).getTime();
  const today = new Date(new Date().toDateString()).getTime();
  return Math.round((target - today) / DAY);
}

/** Yerel saatle bugünün tarihi "YYYY-MM-DD" (toISOString UTC'dir; gece yarısı civarı bir gün kayar) */
export function todayLocalISO(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** "YYYY-MM-DD" tarihine gün ekler (yerel takvim) */
export function addDaysISO(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + days);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/* --------------------------------------------------------------------------
   Takvim (ay ızgarası) — haftalar pazartesi başlar
   -------------------------------------------------------------------------- */

/** "2026-12-17" → "2026-12-01" */
export function monthStartISO(iso: string): string {
  return `${iso.slice(0, 7)}-01`;
}

/** Ay başına ay ekler: ("2026-12-01", 1) → "2027-01-01" */
export function addMonthsISO(monthIso: string, months: number): string {
  const [y, m] = monthIso.split("-").map(Number);
  const d = new Date(y, m - 1 + months, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
}

/** Ayı kapsayan haftalar (pazartesi–pazar, 5 ya da 6 satır), her gün "YYYY-MM-DD" */
export function monthWeeksISO(monthIso: string): string[][] {
  const first = new Date(`${monthStartISO(monthIso)}T00:00:00`);
  const offset = (first.getDay() + 6) % 7; // pazartesi = 0
  let day = addDaysISO(monthStartISO(monthIso), -offset);
  const month = monthIso.slice(0, 7);
  const weeks: string[][] = [];
  do {
    const week: string[] = [];
    for (let i = 0; i < 7; i++) {
      week.push(day);
      day = addDaysISO(day, 1);
    }
    weeks.push(week);
  } while (day.slice(0, 7) === month);
  return weeks;
}

/** "Aralık 2026" */
export function formatMonth(monthIso: string): string {
  const d = new Date(`${monthStartISO(monthIso)}T00:00:00`);
  const text = d.toLocaleDateString("tr-TR", { month: "long", year: "numeric" });
  return text.charAt(0).toLocaleUpperCase("tr") + text.slice(1);
}

/** "Pazartesi, 1 Aralık" */
export function formatLongDay(iso: string): string {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("tr-TR", { weekday: "long", day: "numeric", month: "long" });
}

/** Pazartesi başlayan kısa gün adları */
export const WEEKDAY_SHORT = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"] as const;
