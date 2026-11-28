import React from "react";
import { Link } from "react-router-dom";
import { ChevronRight, Inbox, Lightbulb } from "lucide-react";
import { Skeleton } from "@/components/ui";
import { formatRelative } from "@/lib/date";
import { cn } from "@/lib/utils";
import { IDEA_STATUS_LABELS, type MyIdea, type MyProject, type ProjectIdeaStatus, type ProjectStage } from "@/types";

const SideCard: React.FC<{ id: string; title: React.ReactNode; action?: React.ReactNode; children: React.ReactNode }> = ({
  id,
  title,
  action,
  children,
}) => (
  <section aria-labelledby={id} className="glass-panel rounded-panel p-5">
    <div className="relative z-10">
      <div className="flex items-center justify-between gap-2">
        <h2 id={id} className="flex items-center gap-2 font-display text-base font-semibold tracking-heading text-foreground">
          {title}
        </h2>
        {action}
      </div>
      <div className="mt-3">{children}</div>
    </div>
  </section>
);

const Loading = () => (
  <div className="space-y-2" aria-hidden="true">
    <Skeleton className="h-4 w-3/4" />
    <Skeleton className="h-4 w-1/2" />
  </div>
);

/** Sahibi olduğum projelerde bekleyen katılma istekleri (yalnızca varsa görünür) */
export const PendingRequests: React.FC<{ projects: MyProject[] }> = ({ projects }) => {
  const withRequests = projects.filter((p) => p.my_role === "owner" && p.pending_count > 0);
  if (withRequests.length === 0) return null;
  const total = withRequests.reduce((n, p) => n + p.pending_count, 0);
  return (
    <SideCard
      id="dash-requests"
      title={
        <>
          <Inbox className="size-4.5 text-accent-strong" aria-hidden="true" />
          Bekleyen istekler
          <span className="rounded-full bg-cta px-2 text-caption font-semibold tabular-nums text-cta-foreground">{total}</span>
        </>
      }
    >
      <ul className="space-y-1">
        {withRequests.map((p) => (
          <li key={p.id}>
            <Link
              to={`/projects/${p.id}?tab=team`}
              className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm hover:bg-foreground/5"
            >
              <span className="min-w-0 flex-1 truncate font-medium text-foreground">{p.title}</span>
              <span className="shrink-0 text-xs text-muted-foreground">{p.pending_count} istek</span>
              <ChevronRight className="size-4 text-muted-foreground" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </SideCard>
  );
};

const IDEA_TONE: Record<ProjectIdeaStatus, string> = {
  open: "text-primary",
  accepted: "text-success",
  rejected: "text-muted-foreground",
};

/** Sunduğum fikirler ve durumları */
export const MyIdeasCard: React.FC<{ ideas: MyIdea[]; isLoading: boolean }> = ({ ideas, isLoading }) => (
  <SideCard
    id="dash-ideas"
    title={
      <>
        <Lightbulb className="size-4.5 text-primary" aria-hidden="true" />
        Fikirlerim
      </>
    }
  >
    {isLoading ? (
      <Loading />
    ) : ideas.length === 0 ? (
      <p className="text-sm text-muted-foreground">Henüz fikir sunmadın. Projelerinin Fikirler sekmesinden öneri paylaşabilirsin.</p>
    ) : (
      <ul className="space-y-1">
        {ideas.slice(0, 6).map((i) => (
          <li key={i.id}>
            <Link to={`/projects/${i.project_id}?tab=ideas`} className="block rounded-lg px-2 py-2 hover:bg-foreground/5">
              <span className="flex items-center gap-2">
                <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">{i.title}</span>
                <span className={cn("shrink-0 text-caption font-semibold", IDEA_TONE[i.status])}>{IDEA_STATUS_LABELS[i.status]}</span>
              </span>
              <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                {i.project_title}
                {i.status === "rejected" && i.decision_note ? ` · ${i.decision_note}` : ` · ${formatRelative(i.decided_at ?? i.created_at)}`}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    )}
  </SideCard>
);

const STAGE_DOT: Record<ProjectStage, string> = {
  planlama: "bg-primary",
  aktif: "bg-success",
  tamam: "bg-foreground/40",
  askida: "bg-warning",
};

/** Projelerim: kısa liste + ilerleme */
export const MyProjectsCard: React.FC<{ projects: MyProject[]; isLoading: boolean }> = ({ projects, isLoading }) => (
  <SideCard
    id="dash-projects"
    title="Projelerim"
    action={
      <Link to="/projects" className="text-xs font-medium text-primary hover:underline">
        Tümü
      </Link>
    }
  >
    {isLoading ? (
      <Loading />
    ) : projects.length === 0 ? (
      <p className="text-sm text-muted-foreground">
        Henüz projen yok.{" "}
        <Link to="/projects" className="font-medium text-primary hover:underline">
          Bir proje oluştur
        </Link>{" "}
        ya da Keşfet'te bir ekibe katıl.
      </p>
    ) : (
      <ul className="space-y-1">
        {projects.slice(0, 6).map((p) => {
          const percent = p.task_total > 0 ? Math.round((p.task_done / p.task_total) * 100) : null;
          return (
            <li key={p.id}>
              <Link to={`/projects/${p.id}`} className="flex items-center gap-2.5 rounded-lg px-2 py-2 hover:bg-foreground/5">
                <span className={cn("size-1.5 shrink-0 rounded-full", STAGE_DOT[p.stage])} aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate text-sm text-foreground">{p.title}</span>
                {percent !== null && <span className="shrink-0 text-xs tabular-nums text-muted-foreground">%{percent}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    )}
  </SideCard>
);
