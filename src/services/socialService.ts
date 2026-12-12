import { rawRpc, table, type DbError } from "./db";
import type { ProjectStage } from "@/types";

/**
 * Herkese açık projeler, destekler (ve M5'te yorumlar) — supabase_public_projects.sql.
 *
 * Keşfet listesi tek RPC çağrısıyla gelir (get_public_projects): proje, sahip adı,
 * destek / yorum / görev sayıları ve "ben destekledim mi" bilgisi birlikte döner.
 * profiles tablosuna doğrudan erişilmez (e-posta içerir).
 */

export interface PublicProject {
  id: string;
  user_id: string;
  title: string;
  description: string;
  tags: string[];
  created_at: string;
  updated_at: string;
  owner_name: string;
  owner_avatar: string | null;
  support_count: number;
  comment_count: number;
  task_total: number;
  task_done: number;
  has_supported: boolean;
  /** supabase_project_core.sql ile gelir */
  stage: ProjectStage;
  member_count: number;
  owner_username: string | null;
}

export type ExploreSort = "newest" | "liked" | "discussed";

/** Keşfet süzgeci: "all" = tüm aşamalar */
export interface ExploreQuery {
  query: string;
  stage: "all" | ProjectStage;
  sort: ExploreSort;
}

/** SQL betiği henüz çalıştırılmamışsa arayüz kurulum uyarısı gösterir */
export class SocialSetupRequiredError extends Error {
  constructor() {
    super("Keşfet için Supabase kurulumu tamamlanmamış (supabase_explore_search.sql).");
    this.name = "SocialSetupRequiredError";
  }
}

/** Fonksiyon / tablo bulunamadı hataları (betik çalıştırılmamış) */
export const isSetupMissingError = (error: DbError | null | undefined): boolean => {
  if (!error) return false;
  return (
    error.code === "PGRST202" || // RPC fonksiyonu yok
    error.code === "PGRST205" || // tablo yok
    error.code === "42P01" ||
    error.code === "42883" ||
    (typeof error.message === "string" &&
      (error.message.includes("Could not find the function") ||
        error.message.includes("Could not find the table") ||
        error.message.includes("schema cache")))
  );
};

const toNumber = (v: unknown) => (typeof v === "number" ? v : Number(v) || 0);

/** RPC satırı: sayılar metin ya da sayı gelebilir, boş alanlar null olabilir */
type PublicProjectRow = Partial<Record<keyof PublicProject, unknown>> & { id: string; user_id: string; created_at: string; updated_at: string };

const str = (v: unknown, fallback = "") => (typeof v === "string" ? v : fallback);
const strOrNull = (v: unknown) => (typeof v === "string" ? v : null);

const mapPublicProject = (row: PublicProjectRow): PublicProject => ({
  id: row.id,
  user_id: row.user_id,
  title: str(row.title),
  description: str(row.description),
  tags: Array.isArray(row.tags) ? row.tags.filter((t): t is string => typeof t === "string") : [],
  created_at: row.created_at,
  updated_at: row.updated_at,
  owner_name: str(row.owner_name) || "FikirHane kullanıcısı",
  owner_avatar: strOrNull(row.owner_avatar),
  support_count: toNumber(row.support_count),
  comment_count: toNumber(row.comment_count),
  task_total: toNumber(row.task_total),
  task_done: toNumber(row.task_done),
  has_supported: Boolean(row.has_supported),
  stage: (str(row.stage) || "planlama") as ProjectStage,
  member_count: toNumber(row.member_count),
  owner_username: strOrNull(row.owner_username),
});

export const socialService = {
  /**
   * Keşfet: herkese açık projelerde arama + aşama + sıralama, sayfalı (supabase_explore_search.sql).
   * Arama adı, etiketleri ve sahibin adını / kullanıcı adını kapsar. Sunucu en fazla 100 döner.
   */
  async searchPublicProjects(params: ExploreQuery & { limit: number; offset: number }): Promise<PublicProject[]> {
    const { data, error } = await rawRpc("search_public_projects", {
      p_query: params.query,
      p_stage: params.stage === "all" ? null : params.stage,
      p_sort: params.sort,
      p_limit: params.limit,
      p_offset: params.offset,
    });
    if (error) {
      if (isSetupMissingError(error)) throw new SocialSetupRequiredError();
      throw error;
    }
    return ((data as PublicProjectRow[] | null) ?? []).map(mapPublicProject);
  },

  /** Aşama sekmelerindeki sayılar (aynı arama ile, aşama süzgeci olmadan) */
  async getStageCounts(query: string): Promise<Partial<Record<ProjectStage, number>>> {
    const { data, error } = await rawRpc("get_public_project_stage_counts", { p_query: query });
    if (error) {
      if (isSetupMissingError(error)) throw new SocialSetupRequiredError();
      throw error;
    }
    const counts: Partial<Record<ProjectStage, number>> = {};
    for (const row of (data as { stage: ProjectStage; total: unknown }[]) || []) counts[row.stage] = toNumber(row.total);
    return counts;
  },

  /**
   * Destek ver / geri al. user_id sunucuda da auth.uid() ile doğrulanır (RLS);
   * burada yalnızca kendi satırını hedeflemek için gönderilir.
   */
  async setSupport(projectId: string, userId: string, supported: boolean): Promise<void> {
    if (supported) {
      const { error } = await table("project_supports").insert({
        project_id: projectId,
        user_id: userId,
      } as never);
      // 23505: zaten destekliyor (başka sekmeden) — hedef durum sağlanmış demektir
      if (error && error.code !== "23505") {
        if (isSetupMissingError(error)) throw new SocialSetupRequiredError();
        throw error;
      }
      return;
    }
    const { error } = await table("project_supports")
      .delete()
      .eq("project_id", projectId)
      .eq("user_id", userId);
    if (error) {
      if (isSetupMissingError(error)) throw new SocialSetupRequiredError();
      throw error;
    }
  },
};
