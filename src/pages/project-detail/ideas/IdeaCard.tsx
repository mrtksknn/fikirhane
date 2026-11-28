import React from "react";
import { motion } from "framer-motion";
import { MessageSquare, ThumbsUp } from "lucide-react";
import { Avatar } from "@/components/ui";
import { formatRelative } from "@/lib/date";
import { cn } from "@/lib/utils";
import type { ProjectIdea } from "@/types";
import { IdeaStatusBadge } from "./ideaUi";

export interface IdeaCardProps {
  idea: ProjectIdea;
  index: number;
  onOpen: (idea: ProjectIdea) => void;
  onToggleLike: (idea: ProjectIdea) => void;
  liking: boolean;
}

/** Fikir satırı: başlık, kısa açıklama, yazar, beğeni (doğrudan), yorum sayısı */
export const IdeaCard: React.FC<IdeaCardProps> = ({ idea, index, onOpen, onToggleLike, liking }) => {
  const author = idea.author_name || "Silinmiş kullanıcı";
  return (
    <motion.li
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: Math.min(index, 8) * 0.03, ease: [0.16, 1, 0.3, 1] }}
      className="glass-panel flex gap-4 rounded-card p-4 sm:p-5"
    >
      {/* Beğeni: oylama gibi sola sabit */}
      <button
        type="button"
        onClick={() => onToggleLike(idea)}
        disabled={liking}
        aria-pressed={idea.liked_by_me}
        aria-label={`${idea.title} — ${idea.liked_by_me ? "beğeniyi geri al" : "beğen"} (${idea.like_count})`}
        className={cn(
          "relative z-10 flex h-14 w-12 shrink-0 flex-col items-center justify-center gap-0.5 rounded-tile border text-xs font-semibold tabular-nums transition-colors duration-150",
          idea.liked_by_me
            ? "border-primary/30 bg-primary-soft text-primary"
            : "border-hairline text-muted-foreground hover:border-foreground/20 hover:text-foreground"
        )}
      >
        <ThumbsUp className={cn("size-4", idea.liked_by_me && "fill-primary/20")} aria-hidden="true" />
        {idea.like_count}
      </button>

      <button type="button" onClick={() => onOpen(idea)} className="relative z-10 min-w-0 flex-1 rounded-md text-left">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h3 className="min-w-0 font-display text-base font-semibold tracking-heading text-foreground">{idea.title}</h3>
          <IdeaStatusBadge status={idea.status} />
        </div>
        {idea.description && <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{idea.description}</p>}
        {idea.status === "rejected" && idea.decision_note && (
          <p className="mt-2 line-clamp-1 text-xs text-muted-foreground">
            <span className="font-medium text-foreground">Not:</span> {idea.decision_note}
          </p>
        )}
        <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
          <Avatar name={author} size="xs" />
          <span className="truncate">{author}</span>
          <span aria-hidden="true">·</span>
          <span>{formatRelative(idea.created_at)}</span>
          <span className="ml-auto inline-flex items-center gap-1">
            <MessageSquare className="size-3.5" aria-hidden="true" />
            {idea.comment_count}
            <span className="sr-only"> yorum</span>
          </span>
        </div>
      </button>
    </motion.li>
  );
};
