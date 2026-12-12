import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Heart, MessageSquare, Users } from "lucide-react";
import { Avatar } from "@/components/ui";
import { StageBadge } from "@/components/project";
import { descriptionSummary } from "@/lib/description";
import { formatRelative } from "@/lib/date";
import { cn } from "@/lib/utils";
import type { PublicProject } from "@/services";

export interface ExploreCardProps {
  project: PublicProject;
  index: number;
  liking: boolean;
  onToggleLike: (project: PublicProject) => void;
  /** Öne çıkan: geniş ekranda iki sütun kaplar, daha büyük başlık ve uzun açıklama */
  featured?: boolean;
}

/**
 * Keşfet kartı. Kartın tamamı proje sayfasına gider (katılma isteği orada);
 * beğeni ve sahip bağlantısı kartın üstünde ayrı, kendi odak alanlarıyla.
 */
export const ExploreCard: React.FC<ExploreCardProps> = ({ project: p, index, liking, onToggleLike, featured = false }) => {
  const percent = p.task_total > 0 ? Math.round((p.task_done / p.task_total) * 100) : null;
  return (
    <motion.li
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, delay: Math.min(index, 8) * 0.04, ease: [0.23, 1, 0.32, 1] }}
      className={cn(
        "glass-panel group relative flex flex-col rounded-card p-5 transition-shadow duration-200 hover:shadow-glass-lg",
        featured && "sm:col-span-2 sm:p-6"
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className={cn("min-w-0 font-display font-semibold tracking-heading text-foreground", featured ? "text-xl" : "text-base")}>
          {/* Kartı tıklanabilir yapan bağlantı (::after tüm kartı kaplar) */}
          <Link
            to={`/projects/${p.id}`}
            className="line-clamp-2 rounded-md after:absolute after:inset-0 after:rounded-card group-hover:text-primary"
          >
            {p.title}
          </Link>
        </h3>
        <StageBadge stage={p.stage} />
      </div>

      {p.description && <p className={cn("mt-2 text-sm text-muted-foreground", featured ? "line-clamp-4 max-w-measure" : "line-clamp-3")}>{descriptionSummary(p.description)}</p>}

      {p.tags.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Etiketler">
          {p.tags.slice(0, 4).map((t) => (
            <li key={t} className="rounded-md border border-hairline px-1.5 py-0.5 text-caption font-medium text-muted-foreground">
              {t}
            </li>
          ))}
          {p.tags.length > 4 && <li className="text-caption text-muted-foreground">+{p.tags.length - 4}</li>}
        </ul>
      )}

      <div className="mt-auto pt-5">
        {percent !== null && (
          <div className="mb-4">
            <div className="flex justify-between text-caption text-muted-foreground">
              <span>{p.task_done}/{p.task_total} görev</span>
              <span className="tabular-nums">%{percent}</span>
            </div>
            <div
              className="mt-1 h-1 overflow-hidden rounded-full bg-foreground/10"
              role="progressbar"
              aria-label="Tamamlanan görevler"
              aria-valuenow={percent}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div className="w-fill h-full rounded-full bg-success" style={{ "--fill": `${percent}%` } as React.CSSProperties} />
            </div>
          </div>
        )}

        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          {/* Bağlantı/düğmeler kart bağlantısının üstünde kalsın diye relative + z */}
          {p.owner_username ? (
            <Link
              to={`/u/${p.owner_username}`}
              className="relative z-20 flex min-w-0 items-center gap-1.5 rounded-md hover:text-foreground"
            >
              <Avatar name={p.owner_name} size="xs" />
              <span className="truncate">{p.owner_name}</span>
            </Link>
          ) : (
            <span className="flex min-w-0 items-center gap-1.5">
              <Avatar name={p.owner_name} size="xs" />
              <span className="truncate">{p.owner_name}</span>
            </span>
          )}
          <span className="inline-flex shrink-0 items-center gap-1">
            <Users className="size-3.5" aria-hidden="true" />
            {p.member_count}
            <span className="sr-only"> üye</span>
          </span>
          <span className="inline-flex shrink-0 items-center gap-1">
            <MessageSquare className="size-3.5" aria-hidden="true" />
            {p.comment_count}
            <span className="sr-only"> yorum</span>
          </span>
          <button
            type="button"
            onClick={() => onToggleLike(p)}
            disabled={liking}
            aria-pressed={p.has_supported}
            aria-label={`${p.title} — ${p.has_supported ? "beğeniyi geri al" : "beğen"} (${p.support_count})`}
            className={cn(
              "relative z-20 ml-auto inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1 font-medium tabular-nums transition-colors duration-150",
              p.has_supported ? "bg-destructive/10 text-destructive" : "hover:bg-foreground/5 hover:text-foreground"
            )}
          >
            <Heart className={cn("size-3.5", p.has_supported && "fill-destructive")} aria-hidden="true" />
            {p.support_count}
          </button>
        </div>
        <p className="mt-2 text-caption text-muted-foreground">{formatRelative(p.created_at)} paylaşıldı</p>
      </div>
    </motion.li>
  );
};
