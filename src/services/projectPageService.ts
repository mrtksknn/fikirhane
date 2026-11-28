import { RuleError, fail as dbFail, rpc as dbRpc, table, type DbError } from "./db";
import {
  PROJECT_PAGE_RULES,
  PROJECT_RULES,
  type ProjectComment,
  type ProjectInfo,
  type ProjectInfoUpdate,
  type ProjectSocial,
} from "@/types";

/**
 * Proje detay sayfası: proje bilgisi, beğeni, yorum — supabase_projects / _detail /
 * _public_projects / _project_core. Yetki RLS'te: okuma can_view_project,
 * proje düzenleme / silme yalnızca sahip, yorum yazma görebilen herkes.
 */

const OPTS = { script: "supabase_project_core.sql", uniqueMessage: "Bu projeyi zaten beğendin." };
const rpc = <T>(fn: string, args: Record<string, unknown>) => dbRpc<T>(fn, args, OPTS);
const fail = (e: DbError): never => dbFail(e, OPTS);

const INFO_COLUMNS =
  "id, user_id, title, description, tags, stage, is_private, archived_at, success_metric, first_goal, target_release, repo_url, created_at, updated_at";
const COMMENT_COLUMNS = "id, user_id, author_name, author_avatar, body, created_at";

const isSafeUrl = (url: string) => /^https:\/\/[^\s]+$/i.test(url);

/** Düzenleme ön kontrolü; asıl kurallar SQL'de */
function cleanUpdate(update: ProjectInfoUpdate): ProjectInfoUpdate {
  const out: ProjectInfoUpdate = { ...update };
  if (out.title !== undefined) {
    out.title = out.title.trim();
    if (!out.title) throw new RuleError("Proje adı boş olamaz.");
    if (out.title.length > PROJECT_RULES.titleMax) throw new RuleError(`Proje adı en fazla ${PROJECT_RULES.titleMax} karakter olabilir.`);
  }
  if (out.description !== undefined) {
    out.description = out.description.trim();
    if (out.description.length > PROJECT_RULES.descriptionMax) {
      throw new RuleError(`Açıklama en fazla ${PROJECT_RULES.descriptionMax} karakter olabilir.`);
    }
  }
  if (out.tags !== undefined) out.tags = out.tags.map((t) => t.trim()).filter(Boolean).slice(0, PROJECT_RULES.tagsMax);
  for (const key of ["success_metric", "first_goal"] as const) {
    if (out[key] !== undefined) {
      out[key] = (out[key] as string).trim();
      if ((out[key] as string).length > PROJECT_PAGE_RULES.briefFieldMax) {
        throw new RuleError(`Bu alan en fazla ${PROJECT_PAGE_RULES.briefFieldMax} karakter olabilir.`);
      }
    }
  }
  if (out.repo_url !== undefined) {
    out.repo_url = out.repo_url.trim();
    if (out.repo_url && !isSafeUrl(out.repo_url)) throw new RuleError("Bağlantı https:// ile başlamalı.");
  }
  if (out.target_release === "") out.target_release = null;
  return out;
}

export const projectPageService = {
  /** Görme yetkin yoksa null */
  async getProject(projectId: string): Promise<ProjectInfo | null> {
    const { data, error } = await table("projects").select(INFO_COLUMNS).eq("id", projectId).maybeSingle();
    if (error) fail(error);
    return (data as ProjectInfo | null) ?? null;
  },

  /** Yalnızca sahip (RLS) */
  async updateProject(projectId: string, update: ProjectInfoUpdate): Promise<ProjectInfo> {
    const payload = cleanUpdate(update);
    const { data, error } = await table("projects")
      .update(payload as never)
      .eq("id", projectId)
      .select(INFO_COLUMNS)
      .maybeSingle();
    if (error) fail(error);
    if (!data) throw new RuleError("Projeyi yalnızca sahibi düzenleyebilir.");
    return data as ProjectInfo;
  },

  /** Kalıcı silme — yalnızca sahip. Görevler, üyelikler, fikirler, yorumlar da silinir (CASCADE). */
  async deleteProject(projectId: string): Promise<void> {
    const { error, count } = await table("projects").delete({ count: "exact" }).eq("id", projectId);
    if (error) fail(error);
    if (count === 0) throw new RuleError("Projeyi yalnızca sahibi silebilir.");
  },

  /* ------------------------------------------------------- beğeni */

  async getSocial(projectId: string): Promise<ProjectSocial | null> {
    const rows = await rpc<ProjectSocial[] | null>("get_project_social", { p_project_id: projectId });
    const row = rows?.[0];
    return row ? { ...row, support_count: Number(row.support_count) } : null;
  },

  async setSupport(projectId: string, supported: boolean): Promise<void> {
    if (supported) {
      const { error } = await table("project_supports").insert({ project_id: projectId } as never);
      if (error && error.code !== "23505") fail(error);
      return;
    }
    // RLS: yalnızca kendi beğenini silebilirsin
    const { error } = await table("project_supports").delete().eq("project_id", projectId);
    if (error) fail(error);
  },

  /* -------------------------------------------------------- yorum */

  async getComments(projectId: string): Promise<ProjectComment[]> {
    const { data, error } = await table("project_comments")
      .select(COMMENT_COLUMNS)
      .eq("project_id", projectId)
      .order("created_at", { ascending: true })
      .limit(200);
    if (error) fail(error);
    return (data as ProjectComment[] | null) ?? [];
  },

  async addComment(projectId: string, body: string): Promise<ProjectComment> {
    const text = body.trim();
    if (!text) throw new RuleError("Yorum boş olamaz.");
    if (text.length > PROJECT_PAGE_RULES.commentMax) {
      throw new RuleError(`Yorum en fazla ${PROJECT_PAGE_RULES.commentMax} karakter olabilir.`);
    }
    const { data, error } = await table("project_comments")
      .insert({ project_id: projectId, body: text } as never)
      .select(COMMENT_COLUMNS)
      .single();
    if (error) fail(error);
    return data as ProjectComment;
  },

  /** Yazan kişi ya da proje sahibi (RLS) */
  async deleteComment(commentId: string): Promise<void> {
    const { error, count } = await table("project_comments").delete({ count: "exact" }).eq("id", commentId);
    if (error) fail(error);
    if (count === 0) throw new RuleError("Bu yorumu silemezsin.");
  },
};
