import React from "react";
import { Link } from "react-router-dom";
import { daysUntil, formatRange, todayLocalISO } from "@/lib/date";
import { cn } from "@/lib/utils";
import type { ActiveSprint } from "@/types";
import { AllLink, DashCard, Meter, SIDE_LIMIT, SideLoading, rowClass } from "./SideSections";

export interface ActiveSprintsProps {
  sprints: ActiveSprint[];
  isLoading: boolean;
  /** supabase_dashboard.sql çalışmamışsa kısa not */
  setupMissing?: boolean;
  /** Telefon: başlık kart dışında, sprintler yana kayan cam kartlar */
  rail?: boolean;
}

const remaining = (s: ActiveSprint): string => {
  const today = todayLocalISO();
  if (s.start_date > today) {
    const d = daysUntil(s.start_date) ?? 0;
    return d === 1 ? "yarın başlıyor" : `${d} gün sonra başlıyor`;
  }
  const d = daysUntil(s.end_date) ?? 0;
  return d === 0 ? "bugün bitiyor" : `${d} gün kaldı`;
};

const percentOf = (s: ActiveSprint) => (s.task_total > 0 ? Math.round((s.task_done / s.task_total) * 100) : 0);

/** Sprint içeriği: ad + görev sayısı, ilerleme, proje · kalan gün · bana düşen iş. Kart ve satır aynı içeriği taşır. */
const SprintBody: React.FC<{ sprint: ActiveSprint }> = ({ sprint: s }) => {
  const pct = percentOf(s);
  const upcoming = s.start_date > todayLocalISO();
  return (
    <>
      <span className="flex items-baseline gap-2">
        <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">{s.name}</span>
        <span className="shrink-0 text-meta tabular-nums text-muted-foreground">
          {s.task_done}/{s.task_total}
        </span>
      </span>
      <Meter value={pct} label={`${s.name} ilerlemesi, yüzde ${pct}`} className="mt-2" />
      <span className="mt-1.5 flex items-baseline gap-2 text-meta">
        <span className="min-w-0 flex-1 truncate text-muted-foreground">
          {s.project_title} · {remaining(s)}
        </span>
        {!upcoming && s.my_open > 0 && <span className="shrink-0 font-medium text-primary">sende {s.my_open}</span>}
      </span>
    </>
  );
};

/** Telefon: her sprint ayrı cam kart, yatay kaydırma (kenara oturur) */
const SprintRail: React.FC<{ sprints: ActiveSprint[] }> = ({ sprints }) => (
  <section aria-labelledby="dash-sprints">
    <h2 id="dash-sprints" className="font-display text-base font-semibold tracking-heading text-foreground">
      Aktif sprintler
    </h2>
    <ul className="no-scrollbar -mx-4 mt-2 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-1">
      {sprints.map((s) => (
        <li key={s.id} className={cn("shrink-0 snap-start", sprints.length > 1 ? "w-4/5" : "w-full")}>
          <Link to={`/projects/${s.project_id}?tab=tasks`} className="tap glass-panel block rounded-card p-4">
            <span className="relative z-10 block">
              <SprintBody sprint={s} />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  </section>
);

/** Aktif sprintler: ilerleme, kalan gün ve bana düşen açık iş. Sprinte tıklayınca projesinin görevleri açılır. */
export const ActiveSprints: React.FC<ActiveSprintsProps> = ({ sprints, isLoading, setupMissing, rail }) =>
  rail && !isLoading && !setupMissing && sprints.length > 0 ? (
    <SprintRail sprints={sprints} />
  ) : (
    <DashCard
      id="dash-sprints"
      title="Aktif sprintler"
      action={sprints.length > SIDE_LIMIT && <AllLink to="/projects" label="Tüm projelerimdeki sprintler" />}
    >
      {isLoading ? (
        <SideLoading />
      ) : setupMissing ? (
        <p className="py-1 text-sm text-muted-foreground">Sprint ilerlemesi için Supabase'de supabase_dashboard.sql çalıştırılmalı.</p>
      ) : sprints.length === 0 ? (
        <p className="py-1 text-sm text-muted-foreground">Şu an süren bir sprint yok. Projenin Görevler sekmesinden sprint açabilirsin.</p>
      ) : (
        <ul className="space-y-1">
          {sprints.slice(0, SIDE_LIMIT).map((s) => (
            <li key={s.id}>
              <Link to={`/projects/${s.project_id}?tab=tasks`} title={formatRange(s.start_date, s.end_date)} className={rowClass}>
                <SprintBody sprint={s} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </DashCard>
  );
