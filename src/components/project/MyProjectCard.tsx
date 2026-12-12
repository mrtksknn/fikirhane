import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Archive, Globe2, Lock, Users } from "lucide-react";
import { descriptionSummary } from "@/lib/description";
import { formatRelative } from "@/lib/date";
import { cn } from "@/lib/utils";
import { ROLE_LABELS, type MyProject } from "@/types";
import { StageBadge } from "./StageBadge";

export interface MyProjectCardProps {
  project: MyProject;
  index?: number;
  /** Kartın altında, bağlantıdan bağımsız eylem (ör. "Arşivden çıkar") */
  action?: React.ReactNode;
}

/**
 * Projelerim / Panom kartı: ad, aşama, rolüm, görev ilerlemesi, üye, bekleyen istek.
 * Kartın tamamı projeye götürür (üstteki görünmez bağlantı); `action` düğmesi bağlantının üstünde kalır.
 */
export const MyProjectCard: React.FC<MyProjectCardProps> = ({ project: p, index = 0, action }) => {
  const percent = p.task_total > 0 ? Math.round((p.task_done / p.task_total) * 100) : 0;
  return (
    <motion.li
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: Math.min(index, 8) * 0.04, ease: [0.23, 1, 0.32, 1] }}
      className="h-full"
    >
      <article className="glass-panel group flex h-full flex-col rounded-card p-5 transition-shadow duration-200 hover:shadow-glass-lg">
        <Link
          to={`/projects/${p.id}`}
          aria-label={p.title}
          className="absolute inset-0 z-20 rounded-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
        />

        <div className="relative z-10 flex items-start justify-between gap-3">
          <h3 className="min-w-0 truncate font-display text-base font-semibold tracking-heading text-foreground transition-colors group-hover:text-primary">
            {p.title}
          </h3>
          <StageBadge stage={p.stage} />
        </div>

        <div className="relative z-10 mt-1.5 flex items-center gap-2 text-xs text-muted-foreground">
          <span className="font-medium text-foreground">{ROLE_LABELS[p.my_role]}</span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1">
            {p.is_private ? <Lock className="size-3" aria-hidden="true" /> : <Globe2 className="size-3" aria-hidden="true" />}
            {p.is_private ? "Özel" : "Herkese açık"}
          </span>
        </div>

        {p.description && (
          <p className="relative z-10 mt-3 line-clamp-2 text-sm text-muted-foreground">{descriptionSummary(p.description)}</p>
        )}

        <div className="relative z-10 mt-auto pt-5">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{p.task_total > 0 ? `${p.task_done}/${p.task_total} görev` : "Henüz görev yok"}</span>
            {p.task_total > 0 && <span className="tabular-nums">%{percent}</span>}
          </div>
          <div
            className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-foreground/10"
            role="progressbar"
            aria-label="Tamamlanan görevler"
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className={cn("w-fill h-full rounded-full", percent === 100 ? "bg-success" : "bg-primary")}
              style={{ "--fill": `${percent}%` } as React.CSSProperties}
            />
          </div>

          <div className="mt-4 flex items-center gap-3 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Users className="size-3.5" aria-hidden="true" />
              {p.member_count} üye
            </span>
            {p.pending_count > 0 && !p.archived_at && (
              <span className="inline-flex items-center gap-1 font-medium text-accent-strong">
                <span className="size-1.5 rounded-full bg-cta" aria-hidden="true" />
                {p.pending_count} katılma isteği
              </span>
            )}
            {p.archived_at ? (
              <span className="ml-auto inline-flex items-center gap-1">
                <Archive className="size-3.5" aria-hidden="true" />
                Arşivlendi {formatRelative(p.archived_at)}
              </span>
            ) : (
              <span className="ml-auto">{formatRelative(p.updated_at)}</span>
            )}
          </div>
        </div>

        {action && <div className="relative z-30 mt-4 flex justify-end border-t border-hairline pt-4">{action}</div>}
      </article>
    </motion.li>
  );
};
