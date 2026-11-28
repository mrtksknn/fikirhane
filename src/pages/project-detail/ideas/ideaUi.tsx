import React from "react";
import { cn } from "@/lib/utils";
import { IDEA_STATUS_LABELS, type ProjectIdeaStatus } from "@/types";

const TONE: Record<ProjectIdeaStatus, string> = {
  open: "border-primary/20 bg-primary/10 text-primary",
  accepted: "border-success/25 bg-success/10 text-success",
  rejected: "border-hairline bg-foreground/5 text-muted-foreground",
};

/** Fikir durumu rozeti */
export const IdeaStatusBadge: React.FC<{ status: ProjectIdeaStatus; className?: string }> = ({ status, className }) => (
  <span className={cn("whitespace-nowrap rounded-full border px-2 py-0.5 text-caption font-semibold", TONE[status], className)}>
    {IDEA_STATUS_LABELS[status]}
  </span>
);
