import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { FolderKanban, Users } from "lucide-react";
import { EmptyState, Skeleton } from "@/components/ui";
import { StageBadge } from "@/components/project";
import { formatRelative } from "@/lib/date";
import { ROLE_LABELS, type ProfileProject } from "@/types";

export interface ProfileProjectsProps {
  projects: ProfileProject[];
  isLoading: boolean;
  isOwn: boolean;
  name: string;
}

/** Kişinin sahibi / üyesi olduğu herkese açık projeler */
export const ProfileProjects: React.FC<ProfileProjectsProps> = ({ projects, isLoading, isOwn, name }) => (
  <section aria-labelledby="profile-projects-title" className="space-y-4">
    <div className="flex items-baseline justify-between gap-3">
      <h2 id="profile-projects-title" className="font-display text-xl font-semibold tracking-heading text-foreground">
        Projeler
      </h2>
      {!isLoading && projects.length > 0 && (
        <span className="text-meta tabular-nums text-muted-foreground">{projects.length} proje</span>
      )}
    </div>

    {isLoading ? (
      <div className="grid gap-3 sm:grid-cols-2" aria-hidden="true">
        {[0, 1].map((i) => (
          <div key={i} className="glass-panel space-y-3 rounded-card p-5">
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-1/2" />
          </div>
        ))}
      </div>
    ) : projects.length === 0 ? (
      <EmptyState
        icon={FolderKanban}
        title={isOwn ? "Herkese açık projen yok" : "Herkese açık proje yok"}
        description={
          isOwn
            ? "Kurduğun ya da katıldığın herkese açık projeler burada görünür. Özel projelerin yalnızca Projelerim'de."
            : `${name} henüz herkese açık bir projede yer almıyor.`
        }
      />
    ) : (
      <ul className="grid gap-3 sm:grid-cols-2">
        {projects.map((p, i) => (
          <motion.li
            key={p.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.05 * i, ease: [0.23, 1, 0.32, 1] }}
          >
            <Link
              to={`/projects/${p.id}`}
              className="glass-panel group flex h-full flex-col rounded-card p-5 transition-shadow duration-200 hover:shadow-glass-lg"
            >
              <div className="relative z-10 flex items-start justify-between gap-3">
                <h3 className="min-w-0 truncate font-display text-base font-semibold tracking-heading text-foreground group-hover:text-primary">
                  {p.title}
                </h3>
                <StageBadge stage={p.stage} />
              </div>
              {p.description && (
                <p className="relative z-10 mt-2 line-clamp-2 text-sm text-muted-foreground">{p.description}</p>
              )}
              <div className="relative z-10 mt-auto flex items-center gap-3 pt-4 text-xs text-muted-foreground">
                <span className="rounded-md border border-hairline px-1.5 py-0.5 font-medium text-foreground">
                  {ROLE_LABELS[p.role]}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Users className="size-3.5" aria-hidden="true" />
                  {p.member_count} üye
                </span>
                <span className="ml-auto">{formatRelative(p.updated_at)}</span>
              </div>
            </Link>
          </motion.li>
        ))}
      </ul>
    )}
  </section>
);
