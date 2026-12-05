import React, { useEffect, useId, useState } from "react";
import { Alert, Button, Input, Modal, Textarea } from "@/components/ui";
import { sprintService } from "@/services";
import type { ProjectSprint } from "@/types";

export interface SprintDialogProps {
  isOpen: boolean;
  projectId: string;
  existingCount: number;
  onClose: () => void;
  onCreated: (sprint: ProjectSprint) => void;
  /** Verilirse pencere düzenleme kipinde açılır */
  sprint?: ProjectSprint | null;
  onUpdated?: (sprint: ProjectSprint) => void;
}

/** Sahip: yeni sprint (ad, hedef, tarih aralığı) */
export const SprintDialog: React.FC<SprintDialogProps> = ({ isOpen, projectId, existingCount, onClose, onCreated, sprint, onUpdated }) => {
  const formId = useId();
  const [name, setName] = useState("");
  const [goal, setGoal] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const editing = !!sprint;

  useEffect(() => {
    if (isOpen) {
      setName(sprint ? sprint.name : `Sprint ${existingCount + 1}`);
      setGoal(sprint?.goal ?? "");
      setStart(sprint?.start_date ?? "");
      setEnd(sprint?.end_date ?? "");
      setError(null);
    }
  }, [isOpen, existingCount, sprint]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const input = { name, goal, start_date: start || null, end_date: end || null };
      if (sprint) onUpdated?.(await sprintService.update(projectId, sprint.id, input));
      else onCreated(await sprintService.create(projectId, input));
    } catch (err) {
      setError(err instanceof Error ? err.message : editing ? "Sprint güncellenemedi." : "Sprint oluşturulamadı.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => !saving && onClose()}
      size="sm"
      title={editing ? "Sprinti düzenle" : "Yeni sprint"}
      description={editing ? "Ad, hedef ve tarihleri değiştir. Görevler yerinde kalır." : "Belirli bir süre için odaklanılacak görevleri bir araya topla."}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Vazgeç
          </Button>
          <Button type="submit" form={formId} variant="primary" isLoading={saving}>
            {editing ? "Sprinti güncelle" : "Sprint oluştur"}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={submit} className="space-y-4">
        {error && <Alert tone="error">{error}</Alert>}
        <Input isGlass label="Ad" required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} className="h-11" />
        <Textarea label="Hedef" value={goal} onChange={(e) => setGoal(e.target.value)} maxLength={300} rows={2} placeholder="Bu sprint sonunda ne bitmiş olacak?" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input isGlass label="Başlangıç" type="date" value={start} onChange={(e) => setStart(e.target.value)} className="h-10" />
          <Input isGlass label="Bitiş" type="date" min={start || undefined} value={end} onChange={(e) => setEnd(e.target.value)} className="h-10" />
        </div>
      </form>
    </Modal>
  );
};
