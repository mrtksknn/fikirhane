import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { Sheet } from "@/components/ui";
import { cn } from "@/lib/utils";
import type { MyProject } from "@/types";
import { AllLink, DashCard, SIDE_LIMIT, rowClass } from "./SideCard";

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
