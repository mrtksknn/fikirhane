import { RuleError, fail as dbFail, rpc as dbRpc, table, type DbError } from "./db";
import { TASK_RULES, type MyTask, type TaskDetail, type TaskInput, type TeamTask } from "@/types";

/**
 * Görevler — supabase_tasks.sql
 *
 * Kurallar sunucuda: üye görev açar/düzenler, üye yalnızca kendine atar
 * (başkasına atamayı sahip yapar), silme yalnızca sahip. Görev numarası sunucuda verilir.
 */

const OPTS = { script: "supabase_tasks.sql" };
const rpc = <T>(fn: string, args: Record<string, unknown>) => dbRpc<T>(fn, args, OPTS);
const fail = (e: DbError): never => dbFail(e, OPTS);

/** Gönderilebilir alanlar; diğerleri (numara, açan kişi, proje) sunucuda sabittir */
const EDITABLE: (keyof TaskInput)[] = [
  "title", "description", "status", "priority", "area", "due_date", "assignee_id", "sprint_id", "position",
];

/** Ön kontrol + temizlik; asıl kurallar SQL'de */
function clean(input: TaskInput): TaskInput {
  const out: TaskInput = {};
  for (const key of EDITABLE) {
    if (input[key] !== undefined) (out as Record<string, unknown>)[key] = input[key];
  }
  if (out.title !== undefined) {
    out.title = out.title.trim();
    if (!out.title) throw new RuleError("Görev başlığı boş olamaz.");
    if (out.title.length > TASK_RULES.titleMax) throw new RuleError(`Başlık en fazla ${TASK_RULES.titleMax} karakter olabilir.`);
  }
  if (out.description !== undefined) {
    out.description = out.description.trim();
    if (out.description.length > TASK_RULES.descriptionMax) {
      throw new RuleError(`Açıklama en fazla ${TASK_RULES.descriptionMax} karakter olabilir.`);
    }
  }
  if (out.area !== undefined) {
    out.area = out.area.trim();
    if (out.area.length > TASK_RULES.areaMax) throw new RuleError(`Alan etiketi en fazla ${TASK_RULES.areaMax} karakter olabilir.`);
  }
  if (out.due_date === "") out.due_date = null;
  return out;
}

export const taskService = {
  /** Proje görevleri (yalnızca üye). Atanan kişinin adı ve avatarıyla tek sorgu. */
  async getProjectTasks(projectId: string): Promise<TeamTask[]> {
    return (await rpc<TeamTask[] | null>("get_project_tasks", { p_project_id: projectId })) ?? [];
  },

  /** Panom: bana atanan görevler */
  /** Görev ayrıntısı (Panom tablet paneli): açıklama, alan ve sprint adı */
  async getTaskDetail(taskId: string): Promise<TaskDetail> {
    const { data, error } = await table("project_tasks")
      .select("id, description, area, sprint:project_sprints(name)")
      .eq("id", taskId)
      .single();
    if (error) fail(error);
    const row = data as { id: string; description: string | null; area: string | null; sprint: { name: string } | null };
    return { id: row.id, description: row.description ?? "", area: row.area ?? "", sprint_name: row.sprint?.name ?? null };
  },

  async getMyTasks(includeDone = false): Promise<MyTask[]> {
    return (await rpc<MyTask[] | null>("get_my_tasks", { p_include_done: includeDone })) ?? [];
  },

  /** Yeni görev. Numara sunucuda verilir. */
  async createTask(projectId: string, input: TaskInput & { title: string }): Promise<string> {
    const payload = clean(input);
    const { data, error } = await table("project_tasks")
      .insert({ ...payload, project_id: projectId } as never)
      .select("id")
      .single();
    if (error) fail(error);
    return (data as { id: string }).id;
  },

  /** Görevi düzenle (her üye). Atama kuralı sunucuda. */
  async updateTask(projectId: string, taskId: string, input: TaskInput): Promise<void> {
    const payload = clean(input);
    if (Object.keys(payload).length === 0) return;
    const { error, count } = await table("project_tasks")
      .update(payload as never, { count: "exact" })
      .eq("id", taskId)
      .eq("project_id", projectId);
    if (error) fail(error);
    if (count === 0) throw new RuleError("Görev bulunamadı ya da düzenleme yetkiniz yok.");
  },

  /** Üye: görevi kendine al */
  claimTask(projectId: string, taskId: string, myUserId: string): Promise<void> {
    return taskService.updateTask(projectId, taskId, { assignee_id: myUserId });
  },

  /** Kanban: sütun ve sıra */
  moveTask(projectId: string, taskId: string, status: TeamTask["status"], position: number): Promise<void> {
    return taskService.updateTask(projectId, taskId, { status, position });
  },

  /** Yalnızca sahip */
  async deleteTask(projectId: string, taskId: string): Promise<void> {
    const { error, count } = await table("project_tasks")
      .delete({ count: "exact" })
      .eq("id", taskId)
      .eq("project_id", projectId);
    if (error) fail(error);
    if (count === 0) throw new RuleError("Görevi yalnızca proje sahibi silebilir.");
  },
};

