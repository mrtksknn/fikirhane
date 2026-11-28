import { RuleError, fail as dbFail, rpc as dbRpc, table, type DbError } from "./db";
import { supabase } from "@/backend/client";
import {
  PROJECT_RULES,
  TEAM_RULES,
  type JoinRequest,
  type MyProject,
  type NewProjectInput,
  type ProjectAccess,
  type ProjectStage,
  type TeamMember,
} from "@/types";

/** Proje formu ön kontrolü; asıl kurallar SQL'de */
export function validateNewProject(input: NewProjectInput): string | null {
  const title = input.title.trim();
  if (!title) return "Proje adı boş olamaz.";
  if (title.length > PROJECT_RULES.titleMax) return `Proje adı en fazla ${PROJECT_RULES.titleMax} karakter olabilir.`;
  if (input.description.length > PROJECT_RULES.descriptionMax) {
    return `Açıklama en fazla ${PROJECT_RULES.descriptionMax} karakter olabilir.`;
  }
  if (input.tags.length > PROJECT_RULES.tagsMax) return `En fazla ${PROJECT_RULES.tagsMax} etiket eklenebilir.`;
  return null;
}

/**
 * Proje çekirdeği — supabase_project_core.sql
 *
 * Okumalar tek RPC çağrısıyla gelir (N+1 yok). Yetki kararlarını sunucu verir;
 * buradaki ön kontroller yalnızca gereksiz ağ isteğini önler.
 */

const OPTS = { script: "supabase_project_core.sql", uniqueMessage: "Bu projeye zaten bekleyen bir isteğiniz var." };
const rpc = <T>(fn: string, args: Record<string, unknown>) => dbRpc<T>(fn, args, OPTS);
const fail = (e: DbError): never => dbFail(e, OPTS);

export const teamService = {
  /* ------------------------------------------------------------ okuma */

  /** Projelerim: sahibi ya da üyesi olduğum projeler + sayaçlar */
  async getMyProjects(includeArchived = false): Promise<MyProject[]> {
    return (await rpc<MyProject[] | null>("get_my_projects", { p_include_archived: includeArchived })) ?? [];
  },

  /** Detay sayfası: rolüm, bekleyen isteğim, istek atabilir miyim. Göremiyorsam null. */
  async getAccess(projectId: string): Promise<ProjectAccess | null> {
    const rows = await rpc<ProjectAccess[] | null>("get_project_access", { p_project_id: projectId });
    return rows?.[0] ?? null;
  },

  /** Üye listesi (ad + rol). Görme yetkisi yoksa boş. */
  async getMembers(projectId: string): Promise<TeamMember[]> {
    return (await rpc<TeamMember[] | null>("get_project_members", { p_project_id: projectId })) ?? [];
  },

  /** Sahip: bekleyen katılma istekleri. Sahip değilse boş. */
  async getJoinRequests(projectId: string): Promise<JoinRequest[]> {
    return (await rpc<JoinRequest[] | null>("get_join_requests", { p_project_id: projectId })) ?? [];
  },

  /* ------------------------------------------------- katılma isteği */

  /** Ziyaretçi: katılma isteği gönder. Kurallar sunucuda (public, arşivsiz, üye değil, 7 gün). */
  async requestToJoin(projectId: string, message = ""): Promise<string> {
    const text = message.trim();
    if (text.length > TEAM_RULES.joinMessageMax) {
      throw new RuleError(`Mesaj en fazla ${TEAM_RULES.joinMessageMax} karakter olabilir.`);
    }
    const { data, error } = await table("project_join_requests")
      .insert({ project_id: projectId, message: text } as never)
      .select("id")
      .single();
    if (error) fail(error);
    return (data as { id: string }).id;
  },

  /** Ziyaretçi: bekleyen isteğini geri çek */
  async cancelJoinRequest(requestId: string): Promise<void> {
    await rpc<null>("cancel_join_request", { p_request_id: requestId });
  },

  /** Sahip: isteği kabul et / reddet */
  async decideJoinRequest(requestId: string, accept: boolean): Promise<"accepted" | "rejected"> {
    return rpc<"accepted" | "rejected">("decide_join_request", { p_request_id: requestId, p_accept: accept });
  },

  /* ----------------------------------------------------------- üyelik */

  /** Sahip: kullanıcı adıyla üye ekle (özel projede de) */
  async addMember(projectId: string, username: string): Promise<string> {
    return rpc<string>("add_project_member", { p_project_id: projectId, p_username: username.trim().toLowerCase() });
  },

  /** Sahip: üyeyi çıkar. Üye: kendi userId'siyle çağırırsa projeden ayrılır. */
  async removeMember(projectId: string, userId: string): Promise<void> {
    const { error, count } = await table("project_memberships")
      .delete({ count: "exact" })
      .eq("project_id", projectId)
      .eq("user_id", userId);
    if (error) fail(error);
    if (count === 0) throw new RuleError("Üye çıkarılamadı.");
  },

  /** Sahip: üyenin ekipteki ünvanı (ör. "Frontend") */
  async setMemberTitle(projectId: string, userId: string, title: string): Promise<void> {
    const value = title.trim();
    if (value.length > TEAM_RULES.memberTitleMax) {
      throw new RuleError(`Ünvan en fazla ${TEAM_RULES.memberTitleMax} karakter olabilir.`);
    }
    const { error } = await table("project_memberships")
      .update({ title: value } as never)
      .eq("project_id", projectId)
      .eq("user_id", userId);
    if (error) fail(error);
  },

  /* ------------------------------------------------- proje (sahip) */

  /**
   * Yeni proje. Sahip = oturumdaki kullanıcı (RLS: user_id = auth.uid()).
   * Sahip üyeliği sunucuda otomatik eklenir (fh_projects_after_insert).
   */
  async createProject(input: NewProjectInput): Promise<string> {
    const problem = validateNewProject(input);
    if (problem) throw new RuleError(problem);
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) throw new RuleError("Oturumun sona ermiş. Tekrar giriş yap.");

    const { data, error } = await table("projects")
      .insert({
        user_id: auth.user.id,
        title: input.title.trim(),
        description: input.description.trim(),
        tags: input.tags.map((t) => t.trim()).filter(Boolean).slice(0, PROJECT_RULES.tagsMax),
        stage: input.stage,
        is_private: input.is_private,
      } as never)
      .select("id")
      .single();
    if (error) fail(error);
    return (data as { id: string }).id;
  },

  async setStage(projectId: string, stage: ProjectStage): Promise<void> {
    const { error } = await table("projects").update({ stage } as never).eq("id", projectId);
    if (error) fail(error);
  },

  async setVisibility(projectId: string, isPrivate: boolean): Promise<void> {
    const { error } = await table("projects").update({ is_private: isPrivate } as never).eq("id", projectId);
    if (error) fail(error);
  },

  /** Arşivle / arşivden çıkar. Arşivli proje Keşfet'te görünmez, istek almaz. */
  async setArchived(projectId: string, archived: boolean): Promise<void> {
    const { error } = await table("projects")
      .update({ archived_at: archived ? new Date().toISOString() : null } as never)
      .eq("id", projectId);
    if (error) fail(error);
  },
};
