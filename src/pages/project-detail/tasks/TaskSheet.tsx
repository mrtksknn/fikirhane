import React, { useEffect, useId, useState } from "react";
import { Trash2, UserCheck } from "lucide-react";
import { Alert, Button, ConfirmDialog, Input, SegmentedControl, SelectField, Sheet, Textarea, toast } from "@/components/ui";
import { taskCode } from "@/lib/taskCode";
import { taskService } from "@/services";
import {
  PRIORITY_LABELS,
  TASK_PRIORITIES,
  TASK_RULES,
  TASK_STATUSES,
  type ProjectSprint,
  type TaskInput,
  type TaskPriority,
  type TaskStatus,
  type TeamMember,
  type TeamTask,
} from "@/types";

const UNASSIGNED = "__none__";
const NO_SPRINT = "__none__";

export interface TaskSheetProps {
  /** null = kapalı; task null = yeni görev */
  open: { task: TeamTask | null; status: TaskStatus; sprintId: string | null } | null;
  projectId: string;
  projectTitle: string;
  members: TeamMember[];
  sprints: ProjectSprint[];
  areas: string[];
  myUserId: string;
  isOwner: boolean;
  onClose: () => void;
  onSaved: () => void;
}

type Form = {
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  assignee: string;
  due_date: string;
  area: string;
  sprint: string;
};

const toForm = (open: NonNullable<TaskSheetProps["open"]>): Form => {
  const t = open.task;
  return {
    title: t?.title ?? "",
    description: t?.description ?? "",
    status: t?.status ?? open.status,
    priority: t?.priority ?? "orta",
    assignee: t?.assignee_id ?? UNASSIGNED,
    due_date: t?.due_date ?? "",
    area: t?.area ?? "",
    sprint: (t ? t.sprint_id : open.sprintId) ?? NO_SPRINT,
  };
};

/**
 * Görev oluştur / düzenle (sağ panel). Atama kuralı arayüzde de yansır:
 *   sahip → herhangi bir üyeye atar
 *   üye  → yalnızca kendine alır ya da kendi üzerinden bırakır
 * Silme yalnızca sahipte. Asıl kontrol sunucuda (fh_tasks_before_write).
 */
export const TaskSheet: React.FC<TaskSheetProps> = ({
  open,
  projectId,
  projectTitle,
  members,
  sprints,
  areas,
  myUserId,
  isOwner,
  onClose,
  onSaved,
}) => {
  const formId = useId();
  const areaListId = useId();
  const [form, setForm] = useState<Form | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(toForm(open));
      setError(null);
    }
  }, [open]);

  const task = open?.task ?? null;
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => (f ? { ...f, [k]: v } : f));

  // Üye için atama seçenekleri: kendisi + (kendisi atanmışsa ya da boşsa) "Atanmadı"; başkasına atanmışsa o kişi salt okunur
  const assigneeOptions = (() => {
    const label = (m: TeamMember) => `${m.full_name || m.username}${m.user_id === myUserId ? " (ben)" : ""}`;
    if (isOwner) {
      return [{ value: UNASSIGNED, label: "Atanmadı" }, ...members.map((m) => ({ value: m.user_id, label: label(m) }))];
    }
    const me = members.find((m) => m.user_id === myUserId);
    const current = members.find((m) => m.user_id === task?.assignee_id);
    const opts: { value: string; label: string }[] = [];
    if (current && current.user_id !== myUserId) opts.push({ value: current.user_id, label: label(current) });
    if (!task?.assignee_id || task.assignee_id === myUserId) opts.push({ value: UNASSIGNED, label: "Atanmadı" });
    if (me) opts.push({ value: me.user_id, label: label(me) });
    return opts;
  })();

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setError(null);
    setSaving(true);
    const payload: TaskInput = {
      title: form.title,
      description: form.description,
      status: form.status,
      priority: form.priority,
      assignee_id: form.assignee === UNASSIGNED ? null : form.assignee,
      due_date: form.due_date || null,
      area: form.area,
      sprint_id: form.sprint === NO_SPRINT ? null : form.sprint,
    };
    try {
      if (task) {
        // Yalnızca değişen alanlar: atama değişmediyse sunucu kuralı devreye girmez
        const changed: TaskInput = {};
        (Object.keys(payload) as (keyof TaskInput)[]).forEach((k) => {
          if ((payload[k] ?? null) !== ((task as unknown as Record<string, unknown>)[k] ?? null)) {
            (changed as Record<string, unknown>)[k] = payload[k];
          }
        });
        await taskService.updateTask(projectId, task.id, changed);
        toast.success("Görev güncellendi.");
      } else {
        await taskService.createTask(projectId, { ...payload, title: form.title });
        toast.success("Görev eklendi.");
      }
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Görev kaydedilemedi.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!task) return false;
    try {
      await taskService.deleteTask(projectId, task.id);
      toast.success("Görev silindi.");
      onSaved();
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Görev silinemedi.");
      return false;
    }
  };

  const takeOver = () => set("assignee", myUserId);

  return (
    <>
      <Sheet
        isOpen={open !== null}
        onClose={() => !saving && onClose()}
        meta={task ? taskCode(projectTitle, task) : undefined}
        title={task ? "Görevi düzenle" : "Yeni görev"}
        footer={
          <>
            {task && isOwner ? (
              <Button variant="ghost" leftIcon={<Trash2 />} onClick={() => setConfirmDelete(true)} disabled={saving}>
                Sil
              </Button>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
              <Button variant="ghost" onClick={onClose} disabled={saving}>
                Vazgeç
              </Button>
              <Button type="submit" form={formId} variant="primary" isLoading={saving} loadingText="Kaydediliyor…">
                {task ? "Kaydet" : "Görevi ekle"}
              </Button>
            </div>
          </>
        }
      >
        {form && (
          <form id={formId} onSubmit={save} className="space-y-5">
            {error && <Alert tone="error">{error}</Alert>}
            <Input
              isGlass
              label="Başlık"
              required
              maxLength={TASK_RULES.titleMax}
              placeholder="ör. Giriş ekranı tasarımı"
              value={form.title}
              onChange={(e) => set("title", e.target.value)}
              className="h-11"
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <SelectField
                label="Durum"
                value={form.status}
                onChange={(e) => set("status", e.target.value as TaskStatus)}
                options={TASK_STATUSES.map((s) => ({ value: s, label: s }))}
              />
              <div className="space-y-1.5">
                <SelectField
                  label="Atanan"
                  value={form.assignee}
                  onChange={(e) => set("assignee", e.target.value)}
                  options={assigneeOptions}
                  disabled={!isOwner && assigneeOptions.length < 2}
                  helperText={isOwner ? undefined : "Görevi yalnızca kendine alabilirsin."}
                />
                {!isOwner && form.assignee !== myUserId && task?.assignee_id && task.assignee_id !== myUserId && (
                  <Button type="button" size="sm" variant="ghost" leftIcon={<UserCheck />} onClick={takeOver} className="-ml-3">
                    Kendime al
                  </Button>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-foreground">Öncelik</span>
              <SegmentedControl<TaskPriority>
                label="Öncelik"
                size="sm"
                value={form.priority}
                onChange={(p) => set("priority", p)}
                options={TASK_PRIORITIES.map((p) => ({ value: p, label: PRIORITY_LABELS[p] }))}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                isGlass
                label="Son tarih"
                type="date"
                value={form.due_date}
                onChange={(e) => set("due_date", e.target.value)}
                className="h-10"
              />
              <div>
                <Input
                  isGlass
                  label="Alan"
                  list={areaListId}
                  maxLength={TASK_RULES.areaMax}
                  placeholder="ör. Frontend"
                  value={form.area}
                  onChange={(e) => set("area", e.target.value)}
                  className="h-10"
                />
                <datalist id={areaListId}>
                  {areas.map((a) => (
                    <option key={a} value={a} />
                  ))}
                </datalist>
              </div>
            </div>

            {sprints.length > 0 && (
              <SelectField
                label="Sprint"
                value={form.sprint}
                onChange={(e) => set("sprint", e.target.value)}
                options={[{ value: NO_SPRINT, label: "Sprintsiz" }, ...sprints.map((s) => ({ value: s.id, label: s.name }))]}
              />
            )}

            <Textarea
              label="Açıklama"
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
              maxLength={TASK_RULES.descriptionMax}
              showCount
              rows={5}
              placeholder="Ne yapılacak, nasıl bitmiş sayılır?"
            />
          </form>
        )}
      </Sheet>

      <ConfirmDialog
        isOpen={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="Görev silinsin mi?"
        confirmLabel="Görevi sil"
        onConfirm={remove}
      >
        <p className="text-sm leading-relaxed text-muted-foreground">
          <span className="font-semibold text-foreground">"{task?.title}"</span> kalıcı olarak silinecek. Bu işlem geri alınamaz.
        </p>
      </ConfirmDialog>
    </>
  );
};
