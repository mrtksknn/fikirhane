import React, { createContext, useContext, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { Sheet, Skeleton } from "@/components/ui";
import { formatRelative } from "@/lib/date";
import { cn } from "@/lib/utils";
import { IDEA_STATUS_LABELS, type MyIdea, type MyProject, type ProjectIdeaStatus } from "@/types";

/** Yan kartlarda gösterilen en çok öğe; fazlası "Tümü" ile açılır */
export const SIDE_LIMIT = 2;

/* --------------------------------------------------------------------------
   Ortak parçalar: Panom'un bütün yan kartları aynı iskeleti kullanır
   -------------------------------------------------------------------------- */

/**
 * Panom yan kartı: başlık (+ isteğe bağlı sayı) ve sağda "Tümü".
 * Başlıkta ikon yok; başlığın kendisi yeter.
 */
/** Tek panelde yığılan kartlar: cam yüzey dıştaki DashStack'ten gelir, aralarında ince çizgi olur */
const StackedContext = createContext(false);

export const DashStack: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className }) => (
  <StackedContext.Provider value>
    <div className={cn("glass-panel divide-y divide-hairline rounded-panel", className)}>
      <div className="relative z-10 divide-y divide-hairline">{children}</div>
    </div>
  </StackedContext.Provider>
);

export const DashCard: React.FC<{
  id: string;
  title: string;
  count?: number;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}> = ({ id, title, count, action, children, className }) => {
  const stacked = useContext(StackedContext);
  return (
  <section aria-labelledby={id} className={cn(stacked ? "p-4 md:p-5" : "glass-panel rounded-panel p-4 md:p-5", className)}>
    <div className="relative z-10">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id={id} className="flex items-baseline gap-2 font-display text-base font-semibold tracking-heading text-foreground">
          {title}
          {count !== undefined && <span className="font-sans text-meta font-normal tabular-nums text-muted-foreground">{count}</span>}
        </h2>
        {action}
      </div>
      <div className="mt-2">{children}</div>
    </div>
  </section>
  );
};

/** Kart başlığının sağındaki "Tümü" — bağlantı ya da panel açan düğme */
export const AllLink: React.FC<{ to?: string; onClick?: () => void; label: string }> = ({ to, onClick, label }) => {
  const cls = "tap -my-1 rounded-md py-1 text-meta font-medium text-primary hover:underline";
  return to ? (
    <Link to={to} className={cls} aria-label={label}>
      Tümü
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={cls} aria-label={label}>
      Tümü
    </button>
  );
};

/** İlerleme çubuğu — Panom'da yalnızca sprintlerde kullanılır */
export const Meter: React.FC<{ value: number; label: string; className?: string }> = ({ value, label, className }) => (
  <span
    className={cn("block h-1 overflow-hidden rounded-full bg-foreground/10", className)}
    role="progressbar"
    aria-label={label}
    aria-valuenow={value}
    aria-valuemin={0}
    aria-valuemax={100}
  >
    <span
      className={cn("w-fill block h-full rounded-full", value === 100 ? "bg-success" : "bg-primary")}
      style={{ "--fill": `${value}%` } as React.CSSProperties}
    />
  </span>
);

/** Satır: tüm yan kart öğeleri aynı boşluk ve üzerine gelme dilinde */
export const rowClass = "-mx-2 block rounded-tile px-2 py-2 transition-colors duration-150 hover:bg-foreground/5";

export const SideLoading = () => (
  <div className="space-y-3 py-1" aria-hidden="true">
    <Skeleton className="h-4 w-3/4" />
    <Skeleton className="h-4 w-1/2" />
    <Skeleton className="h-4 w-2/3" />
  </div>
);

/* --------------------------------------------------------------------------
   Bekleyen istekler
   -------------------------------------------------------------------------- */

const RequestRow: React.FC<{ project: MyProject }> = ({ project: p }) => (
  <li>
    <Link to={`/projects/${p.id}?tab=team`} className={cn(rowClass, "flex items-center gap-2 text-sm")}>
      <span className="min-w-0 flex-1 truncate font-medium text-foreground">{p.title}</span>
      <span className="shrink-0 text-meta tabular-nums text-muted-foreground">{p.pending_count} istek</span>
      <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
    </Link>
  </li>
);

/** Sahibi olduğum projelerde bekleyen katılma istekleri (yalnızca varsa görünür) */
export const PendingRequests: React.FC<{ projects: MyProject[] }> = ({ projects }) => {
  const [allOpen, setAllOpen] = useState(false);
  const withRequests = projects
    .filter((p) => p.my_role === "owner" && p.pending_count > 0)
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  if (withRequests.length === 0) return null;
  const total = withRequests.reduce((n, p) => n + p.pending_count, 0);
  return (
    <DashCard
      id="dash-requests"
      title="Katılma istekleri"
      count={total}
      action={withRequests.length > SIDE_LIMIT && <AllLink onClick={() => setAllOpen(true)} label="Tüm bekleyen istekleri göster" />}
    >
      <ul>
        {withRequests.slice(0, SIDE_LIMIT).map((p) => (
          <RequestRow key={p.id} project={p} />
        ))}
      </ul>
      <Sheet isOpen={allOpen} onClose={() => setAllOpen(false)} title="Katılma istekleri" meta={`${total} istek · ${withRequests.length} proje`}>
        <ul>
          {withRequests.map((p) => (
            <RequestRow key={p.id} project={p} />
          ))}
        </ul>
      </Sheet>
    </DashCard>
  );
};

/**
 * Telefon: bekleyen istekler en üstte tek satırlık cam uyarı.
 * Tek proje varsa doğrudan Ekip sekmesine gider, birden çoksa projeleri alttan panelde listeler.
 */
export const RequestsBanner: React.FC<{ projects: MyProject[] }> = ({ projects }) => {
  const [allOpen, setAllOpen] = useState(false);
  const withRequests = projects
    .filter((p) => p.my_role === "owner" && p.pending_count > 0)
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  if (withRequests.length === 0) return null;
  const total = withRequests.reduce((n, p) => n + p.pending_count, 0);
  const single = withRequests.length === 1 ? withRequests[0] : null;
  const body = (
    <span className="relative z-10 flex items-center gap-3">
      <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-cta text-meta font-semibold tabular-nums text-cta-foreground">
        {total}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium text-foreground">Katılma isteği bekliyor</span>
        <span className="block truncate text-meta text-muted-foreground">
          {single ? single.title : `${withRequests.length} projede`}
        </span>
      </span>
      <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
    </span>
  );
  const cls = "tap glass-panel block w-full rounded-card px-4 py-3 text-left";
  return (
    <>
      {single ? (
        <Link to={`/projects/${single.id}?tab=team`} className={cls}>
          {body}
        </Link>
      ) : (
        <button type="button" onClick={() => setAllOpen(true)} className={cls}>
          {body}
        </button>
      )}
      <Sheet
        isOpen={allOpen}
        onClose={() => setAllOpen(false)}
        side="bottom"
        title="Katılma istekleri"
        meta={`${total} istek · ${withRequests.length} proje`}
      >
        <ul>
          {withRequests.map((p) => (
            <RequestRow key={p.id} project={p} />
          ))}
        </ul>
      </Sheet>
    </>
  );
};

/** Telefon bölüm başlığı (kartsız akışta): başlık + sağda "Tümü" */
export const FlowHeading: React.FC<{ id: string; title: string; action?: React.ReactNode }> = ({ id, title, action }) => (
  <div className="flex items-baseline justify-between gap-2">
    <h2 id={id} className="font-display text-base font-semibold tracking-heading text-foreground">
      {title}
    </h2>
    {action}
  </div>
);

/* --------------------------------------------------------------------------
   Fikirlerim
   -------------------------------------------------------------------------- */

const IDEA_TONE: Record<ProjectIdeaStatus, string> = {
  open: "text-muted-foreground",
  accepted: "text-success",
  rejected: "text-muted-foreground",
};

/** Fikrin en son hareketi: karar verildiyse karar, yoksa sunuluş */
const ideaTime = (i: MyIdea) => i.decided_at ?? i.created_at;

const IdeaRow: React.FC<{ idea: MyIdea }> = ({ idea: i }) => (
  <li>
    <Link to={`/projects/${i.project_id}?tab=ideas`} className={rowClass}>
      <span className="flex items-baseline gap-2">
        <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">{i.title}</span>
        <span className={cn("shrink-0 text-meta font-medium", IDEA_TONE[i.status])}>{IDEA_STATUS_LABELS[i.status]}</span>
      </span>
      <span className="mt-0.5 block truncate text-meta text-muted-foreground">
        {i.status === "rejected" && i.decision_note ? i.decision_note : `${i.project_title} · ${formatRelative(ideaTime(i))}`}
      </span>
    </Link>
  </li>
);

export const sortIdeas = (ideas: MyIdea[]) => [...ideas].sort((a, b) => ideaTime(b).localeCompare(ideaTime(a)));

/** Sunduğum fikirler: en son hareket görenler; "Tümü" tam listeyi panelde açar */
export const MyIdeasCard: React.FC<{ ideas: MyIdea[]; isLoading: boolean }> = ({ ideas, isLoading }) => {
  const [allOpen, setAllOpen] = useState(false);
  const sorted = sortIdeas(ideas);
  return (
    <DashCard
      id="dash-ideas"
      title="Fikirlerim"
      action={ideas.length > SIDE_LIMIT && <AllLink onClick={() => setAllOpen(true)} label="Tüm fikirlerimi göster" />}
    >
      {isLoading ? (
        <SideLoading />
      ) : ideas.length === 0 ? (
        <p className="py-1 text-sm text-muted-foreground">Henüz fikir sunmadın. Bir projenin Fikirler sekmesinden öneri paylaşabilirsin.</p>
      ) : (
        <ul>
          {sorted.slice(0, SIDE_LIMIT).map((i) => (
            <IdeaRow key={i.id} idea={i} />
          ))}
        </ul>
      )}
      <Sheet isOpen={allOpen} onClose={() => setAllOpen(false)} title="Fikirlerim" meta={`${ideas.length} fikir`}>
        <ul>
          {sorted.map((i) => (
            <IdeaRow key={i.id} idea={i} />
          ))}
        </ul>
      </Sheet>
    </DashCard>
  );
};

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
