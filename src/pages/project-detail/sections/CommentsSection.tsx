import React, { useEffect, useState } from "react";
import { MessageSquare, Trash2 } from "lucide-react";
import { Avatar, Button, Skeleton, Textarea, toast } from "@/components/ui";
import { formatRelative } from "@/lib/date";
import { projectPageService } from "@/services";
import { PROJECT_PAGE_RULES, type ProjectComment } from "@/types";

export interface CommentsSectionProps {
  projectId: string;
  myUserId: string;
  isOwner: boolean;
}

/** Proje yorumları: görebilen herkes okur ve yazar; yazan kişi ya da sahip siler */
export const CommentsSection: React.FC<CommentsSectionProps> = ({ projectId, myUserId, isOwner }) => {
  const [comments, setComments] = useState<ProjectComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    projectPageService
      .getComments(projectId)
      .then((rows) => !cancelled && setComments(rows))
      .catch(() => !cancelled && setFailed(true))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [projectId]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    setSending(true);
    try {
      const created = await projectPageService.addComment(projectId, draft);
      setComments((c) => [...c, created]);
      setDraft("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Yorum gönderilemedi.");
    } finally {
      setSending(false);
    }
  };

  const remove = async (id: string) => {
    setDeleting(id);
    try {
      await projectPageService.deleteComment(id);
      setComments((c) => c.filter((x) => x.id !== id));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Yorum silinemedi.");
    } finally {
      setDeleting(null);
    }
  };

  return (
    <section aria-labelledby="comments-title" className="glass-panel rounded-panel p-6">
      <div className="relative z-10">
        <h2 id="comments-title" className="flex items-center gap-2 font-display text-lg font-semibold tracking-heading text-foreground">
          Yorumlar
          {!loading && <span className="text-meta font-normal tabular-nums text-muted-foreground">{comments.length}</span>}
        </h2>

        {loading ? (
          <div className="mt-4 space-y-3" aria-hidden="true">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-4 w-3/4" />
          </div>
        ) : failed ? (
          <p className="mt-4 text-sm text-muted-foreground">Yorumlar yüklenemedi.</p>
        ) : comments.length === 0 ? (
          <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
            <MessageSquare className="size-4" aria-hidden="true" />
            Henüz yorum yok. İlk düşünceyi sen paylaş.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-hairline">
            {comments.map((c) => {
              const canDelete = c.user_id === myUserId || isOwner;
              return (
                <li key={c.id} className="group flex gap-3 py-3 first:pt-0">
                  <Avatar name={c.author_name} size="md" />
                  <div className="min-w-0 flex-1">
                    <p className="flex items-baseline gap-2 text-sm">
                      <span className="font-medium text-foreground">{c.author_name}</span>
                      <time dateTime={c.created_at} className="text-xs text-muted-foreground">
                        {formatRelative(c.created_at)}
                      </time>
                    </p>
                    <p className="mt-0.5 whitespace-pre-line break-words text-sm text-foreground/90">{c.body}</p>
                  </div>
                  {canDelete && (
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Yorumu sil"
                      title="Yorumu sil"
                      isLoading={deleting === c.id}
                      onClick={() => remove(c.id)}
                      className="opacity-60 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
                    >
                      <Trash2 />
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        <form onSubmit={send} className="mt-5 space-y-2">
          <Textarea
            label="Yorum yaz"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={PROJECT_PAGE_RULES.commentMax}
            rows={2}
            placeholder="Fikrini, sorunu ya da önerini yaz"
          />
          <div className="flex justify-end">
            <Button type="submit" variant="secondary" size="sm" isLoading={sending} disabled={!draft.trim()}>
              Gönder
            </Button>
          </div>
        </form>
      </div>
    </section>
  );
};
