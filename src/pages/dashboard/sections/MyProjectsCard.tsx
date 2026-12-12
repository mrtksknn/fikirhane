import React from "react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import type { MyProject } from "@/types";
import { AllLink, DashCard, FlowHeading, SIDE_LIMIT, SideLoading, rowClass } from "./SideCard";

/* --------------------------------------------------------------------------
   Projelerim
   -------------------------------------------------------------------------- */

/** Projenin ilerlemesi (görev yoksa null) */
export const projectPercent = (p: MyProject): number | null =>
  p.task_total > 0 ? Math.round((p.task_done / p.task_total) * 100) : null;

export const recentProjects = (projects: MyProject[]) => [...projects].sort((a, b) => b.updated_at.localeCompare(a.updated_at));

/**
 * Telefon: Projelerim yana kayan kompakt cam karolar (ad, ilerleme yüzdesi, bana düşen açık iş).
 * En son güncellenen 8 proje; "Tümü" Projelerim sayfasına gider.
 */
export const ProjectRail: React.FC<{ projects: MyProject[]; isLoading: boolean; myOpen?: Map<string, number> }> = ({
  projects,
  isLoading,
  myOpen,
}) => {
  if (isLoading || projects.length === 0) return <MyProjectsCard projects={projects} isLoading={isLoading} myOpen={myOpen} />;
  return (
    <section aria-labelledby="dash-projects">
      <FlowHeading id="dash-projects" title="Projelerim" action={<AllLink to="/projects" label="Tüm projelerim" />} />
      <ul className="no-scrollbar -mx-4 mt-2 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-1">
        {recentProjects(projects)
          .slice(0, 8)
          .map((p) => {
            const percent = projectPercent(p);
            const mine = myOpen?.get(p.id) ?? 0;
            return (
              <li key={p.id} className="w-40 shrink-0 snap-start">
                <Link to={`/projects/${p.id}`} className="tap glass-panel flex h-full flex-col rounded-card p-3.5">
                  <span className="relative z-10 line-clamp-2 min-h-10 text-sm font-medium leading-snug text-foreground">{p.title}</span>
                  <span className="relative z-10 mt-3 flex items-baseline justify-between gap-2">
                    <span className="font-display text-lg font-semibold tabular-nums tracking-heading text-foreground">
                      {percent !== null ? `%${percent}` : "–"}
                    </span>
                    {mine > 0 && <span className="text-meta font-medium text-primary">sende {mine}</span>}
                  </span>
                </Link>
              </li>
            );
          })}
      </ul>
    </section>
  );
};

/** Projelerim: en son güncellenenler; yüzde ve bana düşen açık iş tek satırda. "Tümü" Projelerim sayfasına gider */
export const MyProjectsCard: React.FC<{ projects: MyProject[]; isLoading: boolean; myOpen?: Map<string, number> }> = ({
  projects,
  isLoading,
  myOpen,
}) => (
  <DashCard
    id="dash-projects"
    title="Projelerim"
    action={projects.length > SIDE_LIMIT && <AllLink to="/projects" label="Tüm projelerim" />}
  >
    {isLoading ? (
      <SideLoading />
    ) : projects.length === 0 ? (
      <p className="py-1 text-sm text-muted-foreground">
        Henüz projen yok.{" "}
        <Link to="/projects" className="font-medium text-primary hover:underline">
          Bir proje oluştur
        </Link>{" "}
        ya da Keşfet'te bir ekibe katıl.
      </p>
    ) : (
      <ul>
        {recentProjects(projects)
          .slice(0, SIDE_LIMIT)
          .map((p) => {
            const percent = projectPercent(p);
            const mine = myOpen?.get(p.id) ?? 0;
            return (
              <li key={p.id}>
                <Link to={`/projects/${p.id}`} className={cn(rowClass, "flex items-baseline gap-2")}>
                  <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">{p.title}</span>
                  {mine > 0 && <span className="shrink-0 text-meta font-medium text-primary">sende {mine}</span>}
                  <span className="w-10 shrink-0 text-right text-meta tabular-nums text-muted-foreground">
                    {percent !== null ? `%${percent}` : "–"}
                  </span>
                </Link>
              </li>
            );
          })}
      </ul>
    )}
  </DashCard>
);
