import React, { useEffect, useState } from "react";
import { Check, Pencil, Trash2, X } from "lucide-react";
import { Alert, Avatar, Button, ConfirmDialog, Sheet, Skeleton, Textarea, toast } from "@/components/ui";
import { formatRelative } from "@/lib/date";
import { projectIdeaService } from "@/services";
import { IDEA_RULES, type IdeaCommentRow, type ProjectIdea } from "@/types";
import { IdeaStatusBadge } from "./ideaUi";

export interface IdeaSheetProps {
  idea: ProjectIdea | null;
  myUserId: string;
  isOwner: boolean;
  onClose: () => void;
  onEdit: (idea: ProjectIdea) => void;
  /** Karar, silme, yorum: liste yeniden yüklensin */
  onChanged: () => void;
}

/** Fikir detayı: açıklama, karar (sahip), yorumlar */
export const IdeaSheet: React.FC<IdeaSheetProps> = ({ idea, myUserId, isOwner, onClose, onEdit, onChanged }) => {
  const [comments, setComments] = useState<IdeaCommentRow[] | null>(null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [deciding, setDeciding] = useState<null | "accept" | "reject">(null);
  const [note, setNote] = useState("");
  const [decisionError, setDecisionError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!idea) return;
    let cancelled = false;
    setComments(null);
    setDraft("");
    setDeciding(null);
    setNote("");
    setDecisionError(null);
    projectIdeaService
      .getComments(idea.id)
      .then((rows) => !cancelled && setComments(rows))
      .catch(() => !cancelled && setComments([]));
    return () => {
      cancelled = true;
    };
  }, [idea]);

  if (!idea) return <Sheet isOpen={false} onClose={onClose} title="">{null}</Sheet>;

  const isAuthor = idea.author_id === myUserId;
  const isOpen = idea.status === "open";
  const canEdit = isAuthor && isOpen;
  const canDelete = isOwner || (isAuthor && isOpen);

  const addComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    setSending(true);
    try {
      await projectIdeaService.addComment(idea.id, draft);
      setDraft("");
      setComments(await projectIdeaService.getComments(idea.id));
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Yorum gönderilemedi.");
    } finally {
      setSending(false);
    }
  };

  const removeComment = async (id: string) => {
    try {
      await projectIdeaService.deleteComment(id);
      setComments((c) => (c ?? []).filter((x) => x.id !== id));
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Yorum silinemedi.");
    }
  };

  const decide = async () => {
    if (!deciding) return;
    setDecisionError(null);
    setSaving(true);
    try {
      await projectIdeaService.decide(idea.id, deciding === "accept", note);
      toast.success(deciding === "accept" ? "Fikir kabul edildi." : "Fikir reddedildi.");
      onChanged();
      onClose();
    } catch (err) {
      setDecisionError(err instanceof Error ? err.message : "Karar kaydedilemedi.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    try {
      await projectIdeaService.deleteIdea(idea.id);
      toast.success("Fikir silindi.");
      onChanged();
      onClose();
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Fikir silinemedi.");
      return false;
    }
  };

  const author = idea.author_name || "Silinmiş kullanıcı";

  return (
    <>
      <Sheet
        isOpen
        onClose={() => !saving && onClose()}
        meta={<IdeaStatusBadge status={idea.status} />}
        title={idea.title}
        footer={
          canEdit || canDelete ? (
            <>
              {canDelete ? (
                <Button variant="ghost" leftIcon={<Trash2 />} onClick={() => setConfirmDelete(true)}>
                  Sil
                </Button>
              ) : (
                <span />
              )}
              {canEdit && (
                <Button variant="outline" leftIcon={<Pencil />} onClick={() => onEdit(idea)}>
                  Düzenle
                </Button>
              )}
            </>
          ) : undefined
        }
      >
        <div className="space-y-6">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Avatar name={author} size="sm" />
            <span className="font-medium text-foreground">{author}</span>
            <span aria-hidden="true">·</span>
            <span>{formatRelative(idea.created_at)}</span>
            <span className="ml-auto tabular-nums">{idea.like_count} beğeni</span>
          </div>

          <p className="whitespace-pre-line text-body text-foreground/90">
            {idea.description || <span className="text-muted-foreground">Açıklama yok.</span>}
          </p>

          {/* Karar */}
          {!isOpen && (
            <Alert tone={idea.status === "accepted" ? "success" : "info"}>
              <span className="font-semibold">
                {idea.status === "accepted" ? "Kabul edildi" : "Reddedildi"}
                {idea.decided_by_name && ` · ${idea.decided_by_name}`}
                {idea.decided_at && ` · ${formatRelative(idea.decided_at)}`}
              </span>
              {idea.decision_note && <span className="mt-1 block whitespace-pre-line">{idea.decision_note}</span>}
            </Alert>
          )}

          {isOpen && isOwner && (
            <section aria-labelledby="decision-title" className="rounded-tile border border-hairline p-4">
              <h3 id="decision-title" className="font-sans text-sm font-semibold text-foreground">
                Karar ver
              </h3>
              <p className="mt-0.5 text-xs text-muted-foreground">Karar verilen fikir düzenlenemez; karar geri alınamaz.</p>
              {deciding === null ? (
                <div className="mt-3 flex gap-2">
                  <Button size="sm" variant="secondary" leftIcon={<Check />} onClick={() => setDeciding("accept")}>
                    Kabul et
                  </Button>
                  <Button size="sm" variant="ghost" leftIcon={<X />} onClick={() => setDeciding("reject")}>
                    Reddet
                  </Button>
                </div>
              ) : (
                <div className="mt-3 space-y-3">
                  {decisionError && <Alert tone="error">{decisionError}</Alert>}
                  <Textarea
                    label={deciding === "reject" ? "Ret nedeni (zorunlu)" : "Not (isteğe bağlı)"}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    maxLength={IDEA_RULES.noteMax}
                    showCount
                    rows={3}
                    autoFocus
                    placeholder={deciding === "reject" ? "Fikri sunan kişi bu notu görecek." : "ör. Sprint 3'e alıyoruz."}
                  />
                  <div className="flex justify-end gap-2">
                    <Button size="sm" variant="ghost" onClick={() => setDeciding(null)} disabled={saving}>
                      Vazgeç
                    </Button>
                    <Button
                      size="sm"
                      variant={deciding === "reject" ? "destructive" : "primary"}
                      isLoading={saving}
                      disabled={deciding === "reject" && !note.trim()}
                      onClick={decide}
                    >
                      {deciding === "reject" ? "Reddet" : "Kabul et"}
                    </Button>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* Yorumlar */}
          <section aria-labelledby="idea-comments-title">
            <h3 id="idea-comments-title" className="font-sans text-sm font-semibold text-foreground">
              Yorumlar {comments && <span className="font-normal tabular-nums text-muted-foreground">{comments.length}</span>}
            </h3>
            {comments === null ? (
              <Skeleton className="mt-3 h-10 w-full" />
            ) : comments.length === 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">Henüz yorum yok.</p>
            ) : (
              <ul className="mt-3 divide-y divide-hairline">
                {comments.map((c) => {
                  const name = c.author_name || "Silinmiş kullanıcı";
                  const deletable = c.user_id === myUserId || isOwner;
                  return (
                    <li key={c.id} className="group flex gap-3 py-3 first:pt-0">
                      <Avatar name={name} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm">
                          <span className="font-medium text-foreground">{name}</span>{" "}
                          <span className="text-xs text-muted-foreground">{formatRelative(c.created_at)}</span>
                        </p>
                        <p className="mt-0.5 whitespace-pre-line break-words text-sm text-foreground/90">{c.body}</p>
                      </div>
                      {deletable && (
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label="Yorumu sil"
                          title="Yorumu sil"
                          onClick={() => removeComment(c.id)}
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
            <form onSubmit={addComment} className="mt-3 space-y-2">
              <Textarea
                label="Yorum yaz"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                maxLength={IDEA_RULES.commentMax}
                rows={2}
                placeholder="Bu fikir hakkında ne düşünüyorsun?"
              />
              <div className="flex justify-end">
                <Button type="submit" size="sm" variant="secondary" isLoading={sending} disabled={!draft.trim()}>
                  Gönder
                </Button>
              </div>
            </form>
          </section>
        </div>
      </Sheet>

      <ConfirmDialog
        isOpen={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="Fikir silinsin mi?"
        confirmLabel="Fikri sil"
        onConfirm={remove}
      >
        <p className="text-sm leading-relaxed text-muted-foreground">
          <span className="font-semibold text-foreground">"{idea.title}"</span>, yorumları ve beğenileriyle birlikte silinecek. Bu
          işlem geri alınamaz.
        </p>
      </ConfirmDialog>
    </>
  );
};
