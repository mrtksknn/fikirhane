import React, { useEffect, useId, useState } from "react";
import { Globe2, Lock } from "lucide-react";
import { Alert, Button, Input, Modal, SegmentedControl, TagInput, Textarea } from "@/components/ui";
import { teamService } from "@/services";
import { cn } from "@/lib/utils";
import { PROJECT_RULES, PROJECT_STAGES, STAGE_LABELS, type NewProjectInput, type ProjectStage } from "@/types";

const EMPTY: NewProjectInput = { title: "", description: "", tags: [], stage: "planlama", is_private: true };

const VISIBILITY = [
  {
    value: true,
    icon: Lock,
    title: "Özel",
    text: "Yalnızca eklediğin üyeler görür.",
  },
  {
    value: false,
    icon: Globe2,
    title: "Herkese açık",
    text: "Keşfet'te görünür, katılma isteği alabilir.",
  },
] as const;

export interface CreateProjectDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (projectId: string) => void;
}

/** Yeni proje: ad, açıklama, etiket, aşama, görünürlük. Oluşunca proje sayfasına gidilir. */
export const CreateProjectDialog: React.FC<CreateProjectDialogProps> = ({ isOpen, onClose, onCreated }) => {
  const formId = useId();
  const [values, setValues] = useState<NewProjectInput>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Her açılışta temiz form
  useEffect(() => {
    if (isOpen) {
      setValues(EMPTY);
      setError(null);
    }
  }, [isOpen]);

  const set = <K extends keyof NewProjectInput>(key: K, value: NewProjectInput[K]) =>
    setValues((v) => ({ ...v, [key]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const id = await teamService.createProject(values);
      onCreated(id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Proje oluşturulamadı. Tekrar dene.");
    } finally {
      setSaving(false);
    }
  };

  const close = () => !saving && onClose();

  return (
    <Modal
      isOpen={isOpen}
      onClose={close}
      title="Yeni proje"
      description="Sonra her şeyi değiştirebilirsin; şimdilik bir ad yeter."
      footer={
        <>
          <Button variant="ghost" onClick={close} disabled={saving}>
            Vazgeç
          </Button>
          <Button type="submit" form={formId} variant="primary" isLoading={saving} loadingText="Oluşturuluyor…">
            Projeyi oluştur
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="space-y-5">
        {error && <Alert tone="error">{error}</Alert>}

        <Input
          isGlass
          label="Proje adı"
          required
          autoFocus
          maxLength={PROJECT_RULES.titleMax}
          placeholder="ör. Mahalle Takas"
          value={values.title}
          onChange={(e) => set("title", e.target.value)}
          className="h-11"
        />

        <Textarea
          label="Açıklama"
          value={values.description}
          onChange={(e) => set("description", e.target.value)}
          maxLength={PROJECT_RULES.descriptionMax}
          rows={3}
          placeholder="Bu proje neyi çözecek, kimin için?"
        />

        <TagInput
          label="Etiketler"
          value={values.tags}
          onChange={(tags) => set("tags", tags)}
          max={PROJECT_RULES.tagsMax}
          maxLength={PROJECT_RULES.tagMax}
          placeholder="ör. mobil, sosyal, tarım"
        />

        <div className="space-y-1.5">
          <span className="block text-xs font-medium text-foreground">
            Aşama
          </span>
          <SegmentedControl<ProjectStage>
            label="Aşama"
            size="sm"
            value={values.stage}
            onChange={(stage) => set("stage", stage)}
            options={PROJECT_STAGES.map((s) => ({ value: s, label: STAGE_LABELS[s] }))}
          />
        </div>

        <fieldset className="space-y-1.5">
          <legend className="mb-1.5 text-xs font-medium text-foreground">Görünürlük</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {VISIBILITY.map(({ value, icon: Icon, title, text }) => {
              const active = values.is_private === value;
              return (
                <label
                  key={title}
                  className={cn(
                    "flex cursor-pointer items-start gap-3 rounded-tile border p-3 transition-colors duration-150 focus-within:ring-2 focus-within:ring-ring/40",
                    active
                      ? "border-primary/40 bg-primary-soft"
                      : "border-hairline hover:border-foreground/20 hover:bg-foreground/5"
                  )}
                >
                  <input
                    type="radio"
                    name={`${formId}-visibility`}
                    checked={active}
                    onChange={() => set("is_private", value)}
                    className="sr-only"
                  />
                  <Icon className={cn("mt-0.5 size-4 shrink-0", active ? "text-primary" : "text-muted-foreground")} aria-hidden="true" />
                  <span>
                    <span className={cn("block text-sm font-medium", active ? "text-primary" : "text-foreground")}>{title}</span>
                    <span className="block text-xs text-muted-foreground">{text}</span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
      </form>
    </Modal>
  );
};
