import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Lightbulb, Plus } from "lucide-react";
import { Alert, Button, EmptyState, SegmentedControl, Skeleton, toast } from "@/components/ui";
import { projectIdeaService } from "@/services";
import type { ProjectIdea, ProjectIdeaStatus } from "@/types";
import { IdeaCard } from "./IdeaCard";
import { IdeaFormDialog } from "./IdeaFormDialog";
import { IdeaSheet } from "./IdeaSheet";

type Filter = "open" | "accepted" | "rejected" | "all";

export interface IdeasTabProps {
  projectId: string;
  myUserId: string;
  isOwner: boolean;
  isArchived: boolean;
}

/** Fikirler: üyeler sunar, beğenir, yorumlar; sahip karar verir */
export const IdeasTab: React.FC<IdeasTabProps> = ({ projectId, myUserId, isOwner, isArchived }) => {
  const [ideas, setIdeas] = useState<ProjectIdea[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("open");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [form, setForm] = useState<{ idea: ProjectIdea | null } | null>(null);
  const [liking, setLiking] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setIdeas(await projectIdeaService.getIdeas(projectId));
      setFailed(null);
    } catch (err) {
      setFailed(err instanceof Error ? err.message : "Fikirler yüklenemedi.");
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    load();
  }, [load]);

  const counts = useMemo(() => {
    const c: Record<ProjectIdeaStatus, number> = { open: 0, accepted: 0, rejected: 0 };
    ideas.forEach((i) => (c[i.status] += 1));
    return c;
  }, [ideas]);

  const visible = filter === "all" ? ideas : ideas.filter((i) => i.status === filter);
  const selected = ideas.find((i) => i.id === selectedId) ?? null;

  /** Beğeni: iyimser, hata olursa geri al */
  const toggleLike = async (idea: ProjectIdea) => {
    const next = !idea.liked_by_me;
    setLiking(idea.id);
    setIdeas((list) =>
      list.map((i) => (i.id === idea.id ? { ...i, liked_by_me: next, like_count: i.like_count + (next ? 1 : -1) } : i))
    );
    try {
      await projectIdeaService.setLike(idea.id, next);
    } catch {
      setIdeas((list) => list.map((i) => (i.id === idea.id ? idea : i)));
      toast.error("Beğeni kaydedilemedi.");
    } finally {
      setLiking(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-3" aria-busy="true" aria-label="Fikirler yükleniyor">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-24 w-full" />
        ))}
      </div>
    );
  }

  if (failed) {
    return (
      <Alert tone="error">
        {failed}{" "}
        <button type="button" onClick={load} className="font-semibold underline">
          Tekrar dene
        </button>
      </Alert>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SegmentedControl<Filter>
          label="Fikir durumu"
          value={filter}
          onChange={setFilter}
          options={[
            { value: "open", label: "Açık", count: counts.open },
            { value: "accepted", label: "Kabul", count: counts.accepted },
            { value: "rejected", label: "Ret", count: counts.rejected },
            { value: "all", label: "Tümü", count: ideas.length },
          ]}
        />
        {!isArchived && (
          <Button variant="primary" size="sm" leftIcon={<Plus />} onClick={() => setForm({ idea: null })}>
            Fikir sun
          </Button>
        )}
      </div>

      {ideas.length === 0 ? (
        <EmptyState
          icon={Lightbulb}
          title="Henüz fikir yok"
          description="Projeyi daha iyi yapacak bir öneri mi var? Ekiple paylaş; beğeniler sahibin karar vermesine yardım eder."
          action={
            !isArchived && (
              <Button variant="primary" leftIcon={<Plus />} onClick={() => setForm({ idea: null })}>
                Fikir sun
              </Button>
            )
          }
        />
      ) : visible.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted-foreground">Bu durumda fikir yok.</p>
      ) : (
        <ul className="space-y-3" aria-label="Fikirler">
          {visible.map((idea, i) => (
            <IdeaCard
              key={idea.id}
              idea={idea}
              index={i}
              onOpen={(x) => setSelectedId(x.id)}
              onToggleLike={toggleLike}
              liking={liking === idea.id}
            />
          ))}
        </ul>
      )}

      <IdeaSheet
        idea={selected}
        myUserId={myUserId}
        isOwner={isOwner}
        onClose={() => setSelectedId(null)}
        onEdit={(idea) => {
          setSelectedId(null);
          setForm({ idea });
        }}
        onChanged={load}
      />

      <IdeaFormDialog
        open={form}
        projectId={projectId}
        onClose={() => setForm(null)}
        onSaved={() => {
          setForm(null);
          setFilter("open");
          load();
        }}
      />
    </div>
  );
};
