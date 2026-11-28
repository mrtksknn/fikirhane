import React, { useEffect, useId, useState } from "react";
import { Alert, Button, Input, Modal, Textarea, toast } from "@/components/ui";
import { projectIdeaService } from "@/services";
import { IDEA_RULES, type ProjectIdea } from "@/types";

export interface IdeaFormDialogProps {
  /** null = kapalı; idea null = yeni fikir */
  open: { idea: ProjectIdea | null } | null;
  projectId: string;
  onClose: () => void;
  onSaved: () => void;
}

/** Fikir sun / düzenle (yazar, karar verilmeden önce) */
export const IdeaFormDialog: React.FC<IdeaFormDialogProps> = ({ open, projectId, onClose, onSaved }) => {
  const formId = useId();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const editing = open?.idea ?? null;

  useEffect(() => {
    if (open) {
      setTitle(open.idea?.title ?? "");
      setDescription(open.idea?.description ?? "");
      setError(null);
    }
  }, [open]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      if (editing) {
        await projectIdeaService.updateIdea(editing.id, title, description);
        toast.success("Fikir güncellendi.");
      } else {
        await projectIdeaService.createIdea(projectId, title, description);
        toast.success("Fikrin ekiple paylaşıldı.");
      }
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Fikir kaydedilemedi.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={open !== null}
      onClose={() => !saving && onClose()}
      title={editing ? "Fikri düzenle" : "Fikir sun"}
      description={editing ? undefined : "Ekip beğenip yorumlayabilir; kabul ya da reddi proje sahibi verir."}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Vazgeç
          </Button>
          <Button type="submit" form={formId} variant="primary" isLoading={saving}>
            {editing ? "Kaydet" : "Fikri paylaş"}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={submit} className="space-y-4">
        {error && <Alert tone="error">{error}</Alert>}
        <Input
          isGlass
          label="Fikir"
          required
          autoFocus
          maxLength={IDEA_RULES.titleMax}
          placeholder="ör. Karanlık mod ekleyelim"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="h-11"
        />
        <Textarea
          label="Neden? Nasıl?"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={IDEA_RULES.descriptionMax}
          showCount
          rows={5}
          placeholder="Hangi sorunu çözer, kime yarar, nasıl yapılabilir?"
        />
      </form>
    </Modal>
  );
};
