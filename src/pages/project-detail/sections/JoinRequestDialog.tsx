import React, { useEffect, useId, useState } from "react";
import { Alert, Button, Modal, Textarea, toast } from "@/components/ui";
import { teamService } from "@/services";
import { TEAM_RULES } from "@/types";

export interface JoinRequestDialogProps {
  isOpen: boolean;
  projectId: string;
  projectTitle: string;
  onClose: () => void;
  onSent: () => void;
}

/** Ziyaretçi: kısa bir notla katılma isteği (not isteğe bağlı) */
export const JoinRequestDialog: React.FC<JoinRequestDialogProps> = ({ isOpen, projectId, projectTitle, onClose, onSent }) => {
  const formId = useId();
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setMessage("");
      setError(null);
    }
  }, [isOpen]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSending(true);
    try {
      await teamService.requestToJoin(projectId, message);
      toast.success("Katılma isteğin gönderildi.");
      onSent();
    } catch (err) {
      setError(err instanceof Error ? err.message : "İstek gönderilemedi.");
    } finally {
      setSending(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => !sending && onClose()}
      size="sm"
      title="Katılma isteği"
      description={`"${projectTitle}" ekibine katılmak istediğini proje sahibine bildir.`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={sending}>
            Vazgeç
          </Button>
          <Button type="submit" form={formId} variant="primary" isLoading={sending} loadingText="Gönderiliyor…">
            İsteği gönder
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={submit} className="space-y-4">
        {error && <Alert tone="error">{error}</Alert>}
        <Textarea
          label="Kısa not (isteğe bağlı)"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          maxLength={TEAM_RULES.joinMessageMax}
          showCount
          rows={3}
          placeholder="Neye katkı verebilirsin? Hangi becerilerin işe yarar?"
        />
      </form>
    </Modal>
  );
};
