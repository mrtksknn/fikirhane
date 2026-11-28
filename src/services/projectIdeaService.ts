import { RuleError, fail as dbFail, rpc as dbRpc, table, type DbError } from "./db";
import {
  IDEA_RULES,
  type IdeaCommentRow,
  type MyIdea,
  type ProjectIdea,
  type ProjectIdeaStatus,
} from "@/types";

/**
 * Proje içi fikirler — supabase_ideas.sql
 *
 * Üye sunar, beğenir, yorumlar. Kabul / ret yalnızca sahip (ret notu zorunlu).
 * Listeler tek RPC ile yazar ve sayaçlarla gelir (N+1 yok).
 */

const OPTS = { script: "supabase_ideas.sql", uniqueMessage: "Bu fikri zaten beğendiniz." };
const rpc = <T>(fn: string, args: Record<string, unknown>) => dbRpc<T>(fn, args, OPTS);
const fail = (e: DbError): never => dbFail(e, OPTS);

function checkIdea(title: string, description: string) {
  const t = title.trim();
  if (!t) throw new RuleError("Fikir başlığı boş olamaz.");
  if (t.length > IDEA_RULES.titleMax) throw new RuleError(`Başlık en fazla ${IDEA_RULES.titleMax} karakter olabilir.`);
  const d = description.trim();
  if (d.length > IDEA_RULES.descriptionMax) {
    throw new RuleError(`Açıklama en fazla ${IDEA_RULES.descriptionMax} karakter olabilir.`);
  }
  return { title: t, description: d };
}

export const projectIdeaService = {
  /* ------------------------------------------------------------ okuma */

  /** Projenin fikirleri (yalnızca üye). status verilirse süzülür. */
  async getIdeas(projectId: string, status?: ProjectIdeaStatus): Promise<ProjectIdea[]> {
    return (await rpc<ProjectIdea[] | null>("get_project_ideas", { p_project_id: projectId, p_status: status ?? null })) ?? [];
  },

  async getComments(ideaId: string): Promise<IdeaCommentRow[]> {
    return (await rpc<IdeaCommentRow[] | null>("get_idea_comments", { p_idea_id: ideaId })) ?? [];
  },

  /** Panom: sunduğum fikirler ve durumları */
  async getMyIdeas(): Promise<MyIdea[]> {
    return (await rpc<MyIdea[] | null>("get_my_ideas", {})) ?? [];
  },

  /* ------------------------------------------------------------ fikir */

  async createIdea(projectId: string, title: string, description = ""): Promise<string> {
    const values = checkIdea(title, description);
    const { data, error } = await table("project_ideas")
      .insert({ ...values, project_id: projectId } as never)
      .select("id")
      .single();
    if (error) fail(error);
    return (data as { id: string }).id;
  },

  /** Yalnızca yazar, fikir açıkken */
  async updateIdea(ideaId: string, title: string, description: string): Promise<void> {
    const values = checkIdea(title, description);
    const { error, count } = await table("project_ideas")
      .update(values as never, { count: "exact" })
      .eq("id", ideaId);
    if (error) fail(error);
    if (count === 0) throw new RuleError("Fikir düzenlenemedi: yalnızca yazan kişi, karar verilmeden düzenleyebilir.");
  },

  /** Yazar (açıkken) ya da sahip */
  async deleteIdea(ideaId: string): Promise<void> {
    const { error, count } = await table("project_ideas").delete({ count: "exact" }).eq("id", ideaId);
    if (error) fail(error);
    if (count === 0) throw new RuleError("Fikir silinemedi: yetkiniz yok ya da karar verilmiş.");
  },

  /** Sahip: kabul / ret. Ret notu zorunlu. */
  async decide(ideaId: string, accept: boolean, note = ""): Promise<"accepted" | "rejected"> {
    const text = note.trim();
    if (!accept && !text) throw new RuleError("Reddederken kısa bir not yazmalısınız.");
    if (text.length > IDEA_RULES.noteMax) throw new RuleError(`Not en fazla ${IDEA_RULES.noteMax} karakter olabilir.`);
    return rpc<"accepted" | "rejected">("decide_idea", { p_idea_id: ideaId, p_accept: accept, p_note: text });
  },

  /* ----------------------------------------------------------- beğeni */

  async setLike(ideaId: string, liked: boolean): Promise<void> {
    if (liked) {
      const { error } = await table("project_idea_likes").insert({ idea_id: ideaId } as never);
      // 23505: başka sekmeden zaten beğenilmiş — hedef durum sağlandı
      if (error && error.code !== "23505") fail(error);
      return;
    }
    // user_id filtresi RLS'te zaten kendisi; idea_id yeterli
    const { error } = await table("project_idea_likes").delete().eq("idea_id", ideaId);
    if (error) fail(error);
  },

  /* ------------------------------------------------------------ yorum */

  async addComment(ideaId: string, body: string): Promise<string> {
    const text = body.trim();
    if (!text) throw new RuleError("Yorum boş olamaz.");
    if (text.length > IDEA_RULES.commentMax) throw new RuleError(`Yorum en fazla ${IDEA_RULES.commentMax} karakter olabilir.`);
    const { data, error } = await table("project_idea_comments")
      .insert({ idea_id: ideaId, body: text } as never)
      .select("id")
      .single();
    if (error) fail(error);
    return (data as { id: string }).id;
  },

  /** Yorumu yazan ya da proje sahibi */
  async deleteComment(commentId: string): Promise<void> {
    const { error, count } = await table("project_idea_comments").delete({ count: "exact" }).eq("id", commentId);
    if (error) fail(error);
    if (count === 0) throw new RuleError("Yorum silinemedi.");
  },
};
