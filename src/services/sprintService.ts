import { RuleError, fail as dbFail, rpc, table, type DbError } from "./db";
import type { ActiveSprint, MySprint, ProjectSprint } from "@/types";

/**
 * Sprintler — supabase_project_detail.sql (+ supabase_tasks.sql: okuma yalnızca üyelere).
 * Oluşturma / silme yalnızca sahip (RLS). Sprint silinince görevleri "sprintsiz" olur (FK SET NULL).
 */
const OPTS = { script: "supabase_tasks.sql" };
const fail = (e: DbError): never => dbFail(e, OPTS);
const COLUMNS = "id, project_id, name, goal, start_date, end_date, created_at";

export interface NewSprintInput {
  name: string;
  goal: string;
  start_date: string | null;
  end_date: string | null;
}

export const sprintService = {
  /** Panom: bugünü kapsayan (ya da 3 gün içinde başlayan) sprintler ve ilerlemesi (supabase_dashboard.sql) */
  async listActive(today: string): Promise<ActiveSprint[]> {
    const rows = (await rpc<ActiveSprint[] | null>("get_my_active_sprints", { p_today: today }, { script: "supabase_dashboard.sql" })) ?? [];
    return rows.map((r) => ({ ...r, task_total: Number(r.task_total), task_done: Number(r.task_done), my_open: Number(r.my_open) }));
  },

  /** Panom takvimi: üyesi olduğum projelerin aralıkla kesişen sprintleri (supabase_calendar.sql) */
  async listMine(from: string, to: string): Promise<MySprint[]> {
    return (await rpc<MySprint[] | null>("get_my_sprints", { p_from: from, p_to: to }, { script: "supabase_calendar.sql" })) ?? [];
  },

  async list(projectId: string): Promise<ProjectSprint[]> {
    const { data, error } = await table("project_sprints")
      .select(COLUMNS)
      .eq("project_id", projectId)
      .order("start_date", { ascending: true, nullsFirst: false })
      .order("created_at", { ascending: true });
    if (error) fail(error);
    return (data as ProjectSprint[] | null) ?? [];
  },

  async create(projectId: string, input: NewSprintInput): Promise<ProjectSprint> {
    const name = input.name.trim();
    if (!name) throw new RuleError("Sprint adı boş olamaz.");
    if (input.start_date && input.end_date && input.end_date < input.start_date) {
      throw new RuleError("Bitiş tarihi başlangıçtan önce olamaz.");
    }
    const { data, error } = await table("project_sprints")
      .insert({
        project_id: projectId,
        name: name.slice(0, 80),
        goal: input.goal.trim().slice(0, 300),
        start_date: input.start_date || null,
        end_date: input.end_date || null,
      } as never)
      .select(COLUMNS)
      .single();
    if (error) fail(error);
    return data as ProjectSprint;
  },

  /** Sahip: ad, hedef ve tarihleri güncelle (supabase_sprint_update.sql) */
  async update(projectId: string, sprintId: string, input: NewSprintInput): Promise<ProjectSprint> {
    const name = input.name.trim();
    if (!name) throw new RuleError("Sprint adı boş olamaz.");
    if (input.start_date && input.end_date && input.end_date < input.start_date) {
      throw new RuleError("Bitiş tarihi başlangıçtan önce olamaz.");
    }
    const { data, error } = await table("project_sprints")
      .update({
        name: name.slice(0, 80),
        goal: input.goal.trim().slice(0, 300),
        start_date: input.start_date || null,
        end_date: input.end_date || null,
      } as never)
      .eq("id", sprintId)
      .eq("project_id", projectId)
      .select(COLUMNS);
    if (error) dbFail(error, { script: "supabase_sprint_update.sql" });
    const row = (data as ProjectSprint[] | null)?.[0];
    if (!row) throw new RuleError("Sprinti yalnızca proje sahibi güncelleyebilir.");
    return row;
  },

  async remove(projectId: string, sprintId: string): Promise<void> {
    const { error, count } = await table("project_sprints")
      .delete({ count: "exact" })
      .eq("id", sprintId)
      .eq("project_id", projectId);
    if (error) fail(error);
    if (count === 0) throw new RuleError("Sprinti yalnızca proje sahibi silebilir.");
  },
};
