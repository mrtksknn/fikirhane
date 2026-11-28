import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Archive, ArchiveRestore, Globe2, Lock, Trash2 } from "lucide-react";
import { Alert, Button, ConfirmDialog, Input, SegmentedControl, TagInput, Textarea, toast } from "@/components/ui";
import { notifyProjectsChanged } from "@/hooks";
import { cn } from "@/lib/utils";
import { projectPageService, teamService } from "@/services";
import {
  PROJECT_PAGE_RULES,
  PROJECT_RULES,
  PROJECT_STAGES,
  STAGE_LABELS,
  type ProjectInfo,
  type ProjectStage,
} from "@/types";

export interface SettingsTabProps {
  project: ProjectInfo;
  onSaved: (project: ProjectInfo) => void;
  onArchivedChange: () => void;
}

const SectionCard: React.FC<{ id: string; title: string; description?: string; danger?: boolean; children: React.ReactNode }> = ({
  id,
  title,
  description,
  danger,
  children,
}) => (
  <section aria-labelledby={id} className={cn("glass-panel rounded-panel p-6", danger && "border-destructive/30")}>
    <div className="relative z-10">
      <h2 id={id} className={cn("font-display text-lg font-semibold tracking-heading", danger ? "text-destructive" : "text-foreground")}>
        {title}
      </h2>
      {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      <div className="mt-5">{children}</div>
    </div>
  </section>
);

/** Yalnızca sahip: bilgiler, aşama, görünürlük, arşiv, silme */
export const SettingsTab: React.FC<SettingsTabProps> = ({ project, onSaved, onArchivedChange }) => {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    title: project.title,
    description: project.description,
    tags: project.tags,
    success_metric: project.success_metric,
    first_goal: project.first_goal,
    target_release: project.target_release ?? "",
    repo_url: project.repo_url,
    stage: project.stage,
    is_private: project.is_private,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<"archive" | "delete" | null>(null);
  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => setForm((f) => ({ ...f, [key]: value }));

  const dirty =
    form.title !== project.title ||
    form.description !== project.description ||
    form.tags.join("|") !== project.tags.join("|") ||
    form.success_metric !== project.success_metric ||
    form.first_goal !== project.first_goal ||
    form.target_release !== (project.target_release ?? "") ||
    form.repo_url !== project.repo_url ||
    form.stage !== project.stage ||
    form.is_private !== project.is_private;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const updated = await projectPageService.updateProject(project.id, {
        ...form,
        target_release: form.target_release || null,
      });
      onSaved(updated);
      notifyProjectsChanged();
      toast.success("Proje güncellendi.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Kaydedilemedi.");
    } finally {
      setSaving(false);
    }
  };

  const runConfirm = async () => {
    try {
      if (confirm === "archive") {
        await teamService.setArchived(project.id, !project.archived_at);
        notifyProjectsChanged();
        toast.success(project.archived_at ? "Proje arşivden çıkarıldı." : "Proje arşivlendi.");
        onArchivedChange();
      } else if (confirm === "delete") {
        await projectPageService.deleteProject(project.id);
        notifyProjectsChanged();
        toast.success("Proje kalıcı olarak silindi.");
        navigate("/projects", { replace: true });
      }
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "İşlem yapılamadı.");
      return false;
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <form onSubmit={save}>
        <SectionCard id="settings-info" title="Proje bilgileri" description="Herkese açıksa ziyaretçiler de bu bilgileri görür.">
          <div className="space-y-5">
            {error && <Alert tone="error">{error}</Alert>}
            <Input
              isGlass
              label="Proje adı"
              required
              maxLength={PROJECT_RULES.titleMax}
              value={form.title}
              onChange={(e) => set("title", e.target.value)}
              className="h-11"
            />
            <Textarea
              label="Açıklama"
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
              maxLength={PROJECT_RULES.descriptionMax}
              showCount
              rows={4}
            />
            <TagInput
              label="Etiketler"
              value={form.tags}
              onChange={(tags) => set("tags", tags)}
              max={PROJECT_RULES.tagsMax}
              maxLength={PROJECT_RULES.tagMax}
            />
            <div className="grid items-start gap-4 sm:grid-cols-2">
              <Input
                isGlass
                label="Başarı ölçütü"
                maxLength={PROJECT_PAGE_RULES.briefFieldMax}
                placeholder="ör. ilk ayda 100 kullanıcı"
                value={form.success_metric}
                onChange={(e) => set("success_metric", e.target.value)}
                className="h-11"
              />
              <Input
                isGlass
                label="İlk hedef"
                maxLength={PROJECT_PAGE_RULES.briefFieldMax}
                placeholder="ör. tıklanabilir prototip"
                value={form.first_goal}
                onChange={(e) => set("first_goal", e.target.value)}
                className="h-11"
              />
              <Input
                isGlass
                label="Hedef tarih"
                type="date"
                value={form.target_release}
                onChange={(e) => set("target_release", e.target.value)}
                className="h-11"
              />
              <Input
                isGlass
                label="Bağlantı"
                type="url"
                inputMode="url"
                placeholder="https://github.com/…"
                helperText="Repo, tasarım dosyası ya da tanıtım sayfası."
                value={form.repo_url}
                onChange={(e) => set("repo_url", e.target.value)}
                className="h-11"
              />
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-foreground">Aşama</span>
              <SegmentedControl<ProjectStage>
                label="Aşama"
                size="sm"
                value={form.stage}
                onChange={(stage) => set("stage", stage)}
                options={PROJECT_STAGES.map((s) => ({ value: s, label: STAGE_LABELS[s] }))}
              />
            </div>

            <fieldset>
              <legend className="mb-1.5 text-xs font-medium text-foreground">Görünürlük</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {[
                  { value: true, icon: Lock, title: "Özel", text: "Yalnızca ekip üyeleri görür." },
                  { value: false, icon: Globe2, title: "Herkese açık", text: "Keşfet'te görünür, katılma isteği alır." },
                ].map(({ value, icon: Icon, title, text }) => {
                  const active = form.is_private === value;
                  return (
                    <label
                      key={title}
                      className={cn(
                        "flex cursor-pointer items-start gap-3 rounded-tile border p-3 transition-colors duration-150 focus-within:ring-2 focus-within:ring-ring/40",
                        active ? "border-primary/40 bg-primary-soft" : "border-hairline hover:border-foreground/20 hover:bg-foreground/5"
                      )}
                    >
                      <input
                        type="radio"
                        name="settings-visibility"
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

            <div className="flex justify-end">
              <Button type="submit" variant="primary" isLoading={saving} loadingText="Kaydediliyor…" disabled={!dirty}>
                Değişiklikleri kaydet
              </Button>
            </div>
          </div>
        </SectionCard>
      </form>

      <SectionCard
        id="settings-archive"
        title={project.archived_at ? "Arşivden çıkar" : "Arşivle"}
        description={
          project.archived_at
            ? "Proje yeniden listelerde ve (herkese açıksa) Keşfet'te görünür."
            : "Proje listelerden ve Keşfet'ten kalkar, katılma isteği almaz. Veriler silinmez; istediğin zaman geri alabilirsin."
        }
      >
        <Button
          variant="outline"
          leftIcon={project.archived_at ? <ArchiveRestore /> : <Archive />}
          onClick={() => setConfirm("archive")}
        >
          {project.archived_at ? "Arşivden çıkar" : "Projeyi arşivle"}
        </Button>
      </SectionCard>

      <SectionCard
        id="settings-delete"
        danger
        title="Projeyi sil"
        description="Proje; görevleri, sprintleri, üyelikleri, fikirleri ve yorumlarıyla birlikte kalıcı olarak silinir. Bu işlem geri alınamaz."
      >
        <Button variant="destructive" leftIcon={<Trash2 />} onClick={() => setConfirm("delete")}>
          Projeyi kalıcı olarak sil
        </Button>
      </SectionCard>

      <ConfirmDialog
        isOpen={confirm !== null}
        onClose={() => setConfirm(null)}
        title={
          confirm === "delete"
            ? "Proje kalıcı olarak silinsin mi?"
            : project.archived_at
              ? "Proje arşivden çıkarılsın mı?"
              : "Proje arşivlensin mi?"
        }
        confirmLabel={confirm === "delete" ? "Kalıcı olarak sil" : project.archived_at ? "Arşivden çıkar" : "Arşivle"}
        onConfirm={runConfirm}
      >
        <p className="text-sm leading-relaxed text-muted-foreground">
          {confirm === "delete" ? (
            <>
              <span className="font-semibold text-foreground">"{project.title}"</span> ve tüm içeriği silinecek. Bu işlem geri
              alınamaz.
            </>
          ) : project.archived_at ? (
            "Proje yeniden aktif listelerde görünecek."
          ) : (
            "Proje listelerden kalkar; arşivden istediğin zaman çıkarabilirsin."
          )}
        </p>
      </ConfirmDialog>
    </div>
  );
};
