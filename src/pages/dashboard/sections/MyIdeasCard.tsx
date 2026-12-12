import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Sheet } from "@/components/ui";
import { formatRelative } from "@/lib/date";
import { cn } from "@/lib/utils";
import { IDEA_STATUS_LABELS, type MyIdea, type ProjectIdeaStatus } from "@/types";
import { AllLink, DashCard, SIDE_LIMIT, SideLoading, rowClass } from "./SideCard";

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
