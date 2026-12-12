import React from "react";
import { CalendarDays, ExternalLink, Flag, Target, Users } from "lucide-react";
import { Avatar, Button } from "@/components/ui";
import { DescriptionText } from "@/components/project";
import { formatDate, formatRelative } from "@/lib/date";
import { cn } from "@/lib/utils";
import type { ProjectInfo, TeamMember } from "@/types";
import type { TaskProgress } from "../useProjectPage";
import { CommentsSection } from "./CommentsSection";

export interface OverviewTabProps {
  project: ProjectInfo;
  members: TeamMember[];
  progress: TaskProgress | null;
  isOwner: boolean;
  myUserId: string;
  onOpenTeam: () => void;
  onOpenSettings: () => void;
}

const BriefItem: React.FC<{
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: React.ReactNode;
  empty: string;
}> = ({ icon: Icon, label, value, empty }) => (
  <div className="flex gap-3 rounded-tile bg-foreground/5 p-4">
    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
      <Icon className="size-4" aria-hidden="true" />
    </span>
    <div className="min-w-0">
      <p className="text-caption font-semibold text-muted-foreground">{label}</p>
      <p className={cn("mt-0.5 break-words text-sm", value ? "text-foreground" : "text-muted-foreground")}>{value || empty}</p>
    </div>
  </div>
);

/** Genel: açıklama, proje özeti, ilerleme, ekip, yorumlar */
export const OverviewTab: React.FC<OverviewTabProps> = ({
  project,
  members,
  progress,
  isOwner,
  myUserId,
  onOpenTeam,
  onOpenSettings,
}) => {
  const percent = progress && progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : 0;
  const repoHost = project.repo_url ? project.repo_url.replace(/^https:\/\//i, "").split("/")[0] : "";

  return (
    <div className="grid items-start gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <section aria-labelledby="about-title" className="glass-panel rounded-panel p-6">
          <div className="relative z-10">
            <div className="flex items-start justify-between gap-3">
              <h2 id="about-title" className="font-display text-lg font-semibold tracking-heading text-foreground">
                Proje hakkında
              </h2>
              {isOwner && (
                <Button variant="ghost" size="sm" onClick={onOpenSettings}>
                  Düzenle
                </Button>
              )}
            </div>
            {project.description ? (
              <DescriptionText text={project.description} className="mt-3 max-w-measure text-body text-foreground/90" />
            ) : (
              <p className="mt-3 max-w-measure text-body text-muted-foreground">Henüz açıklama eklenmedi.</p>
            )}
            {project.tags.length > 0 && (
              <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Etiketler">
                {project.tags.map((t) => (
                  <li key={t} className="rounded-md border border-primary/20 bg-primary-soft px-2 py-0.5 text-xs font-medium text-primary">
                    {t}
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <BriefItem icon={Target} label="Başarı ölçütü" value={project.success_metric} empty="Belirlenmedi" />
              <BriefItem icon={Flag} label="İlk hedef" value={project.first_goal} empty="Belirlenmedi" />
              <BriefItem
                icon={CalendarDays}
                label="Hedef tarih"
                value={project.target_release ? formatDate(project.target_release, { withYear: true }) : ""}
                empty="Tarih yok"
              />
              <BriefItem
                icon={ExternalLink}
                label="Bağlantı"
                value={
                  project.repo_url ? (
                    <a
                      href={project.repo_url}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      className="font-medium text-primary hover:underline"
                    >
                      {repoHost}
                    </a>
                  ) : (
                    ""
                  )
                }
                empty="Bağlantı yok"
              />
            </div>
          </div>
        </section>

        <CommentsSection projectId={project.id} myUserId={myUserId} isOwner={isOwner} />
      </div>

      <aside className="space-y-6">
        {progress && (
          <section aria-labelledby="progress-title" className="glass-panel rounded-panel p-6">
            <div className="relative z-10">
              <div className="flex items-baseline justify-between">
                <h2 id="progress-title" className="font-display text-lg font-semibold tracking-heading text-foreground">
                  İlerleme
                </h2>
                <span className="font-display text-2xl font-semibold tabular-nums text-primary">%{percent}</span>
              </div>
              <div
                className="mt-3 h-2 overflow-hidden rounded-full bg-foreground/10"
                role="progressbar"
                aria-label="Tamamlanan görevler"
                aria-valuenow={percent}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div className="w-fill h-full rounded-full bg-primary" style={{ "--fill": `${percent}%` } as React.CSSProperties} />
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                {progress.total > 0 ? `${progress.done} / ${progress.total} görev tamamlandı` : "Görev eklendikçe ilerleme burada görünür."}
              </p>
            </div>
          </section>
        )}

        <section aria-labelledby="team-summary-title" className="glass-panel rounded-panel p-6">
          <div className="relative z-10">
            <h2 id="team-summary-title" className="flex items-center gap-2 font-display text-lg font-semibold tracking-heading text-foreground">
              <Users className="size-4.5 text-primary" aria-hidden="true" />
              Ekip
              <span className="text-meta font-normal tabular-nums text-muted-foreground">{members.length}</span>
            </h2>
            <ul className="mt-3 space-y-2">
              {members.slice(0, 4).map((m) => (
                <li key={m.user_id} className="flex items-center gap-2.5">
                  <Avatar name={m.full_name || m.username} size="sm" />
                  <span className="min-w-0 flex-1 truncate text-sm text-foreground">{m.full_name || m.username}</span>
                  <span className="shrink-0 text-caption text-muted-foreground">{m.role === "owner" ? "Sahip" : m.title || "Üye"}</span>
                </li>
              ))}
            </ul>
            {members.length > 4 && <p className="mt-2 text-caption text-muted-foreground">+{members.length - 4} kişi daha</p>}
            <Button variant="outline" size="sm" className="mt-3" onClick={onOpenTeam}>
              Ekibi gör
            </Button>
          </div>
        </section>

        <p className="px-1 text-xs text-muted-foreground">
          Oluşturuldu {formatDate(project.created_at, { withYear: true })} · Güncellendi {formatRelative(project.updated_at)}
        </p>
      </aside>
    </div>
  );
};
