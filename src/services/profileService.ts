import { supabase } from "@/backend/client";
import { PROFILE_COLUMNS } from "@/backend/auth/authService";
import {
  PROFILE_RULES,
  type Profile,
  type ProfileSearchResult,
  type ProfileUpdate,
  type PublicProfile,
} from "@/types/database";
import type { ProfileProject } from "@/types/team";

/**
 * Profiller — supabase_profiles.sql.
 *
 * Kendi satırım: profiles tablosu (RLS: yalnızca sahibi).
 * Başkaları: SECURITY DEFINER RPC'ler, e-posta dönmez.
 */

/** Profil kurulumu (SQL betiği) eksik */
export class ProfileSetupRequiredError extends Error {
  constructor() {
    super("Profil özellikleri için Supabase kurulumu tamamlanmamış (supabase_profiles.sql).");
    this.name = "ProfileSetupRequiredError";
  }
}

/** Kullanıcıya gösterilebilir doğrulama hatası */
export class ProfileValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProfileValidationError";
  }
}

const isSetupMissing = (error: { code?: string; message?: string }): boolean =>
  error.code === "42883" || // fonksiyon yok
  error.code === "42703" || // kolon yok
  error.code === "PGRST202" || // RPC bulunamadı
  error.code === "PGRST204"; // kolon şema önbelleğinde yok

const rethrow = (error: { code?: string; message?: string }): never => {
  if (isSetupMissing(error)) throw new ProfileSetupRequiredError();
  if (error.code === "23505") throw new ProfileValidationError("Bu kullanıcı adı alınmış.");
  if (error.code === "23514") throw new ProfileValidationError("Girilen bilgiler kurallara uymuyor.");
  throw error;
};

export const normalizeUsername = (value: string): string => value.trim().toLowerCase();

/** İstemci tarafı ön kontrol; asıl kontrol SQL kısıtlarında */
export function validateProfileUpdate(update: ProfileUpdate): string | null {
  if (update.username !== undefined && !PROFILE_RULES.usernamePattern.test(normalizeUsername(update.username))) {
    return "Kullanıcı adı 3-20 karakter olmalı; yalnızca küçük harf, rakam ve alt çizgi.";
  }
  if (update.full_name != null && update.full_name.trim().length > PROFILE_RULES.fullNameMax) {
    return `Ad en fazla ${PROFILE_RULES.fullNameMax} karakter olabilir.`;
  }
  if (update.bio !== undefined && update.bio.trim().length > PROFILE_RULES.bioMax) {
    return `Hakkında en fazla ${PROFILE_RULES.bioMax} karakter olabilir.`;
  }
  if (update.skills !== undefined) {
    if (update.skills.length > PROFILE_RULES.skillsMax) {
      return `En fazla ${PROFILE_RULES.skillsMax} yetenek eklenebilir.`;
    }
    if (update.skills.some((s) => s.trim().length > PROFILE_RULES.skillMax)) {
      return `Her yetenek en fazla ${PROFILE_RULES.skillMax} karakter olabilir.`;
    }
  }
  if (update.avatar_url && !update.avatar_url.startsWith("https://")) {
    return "Profil görseli https:// ile başlamalı.";
  }
  return null;
}

export const profileService = {
  /** Oturumdaki kullanıcının kendi profili */
  async getMyProfile(userId: string): Promise<Profile | null> {
    const { data, error } = await supabase
      .from("profiles")
      .select(PROFILE_COLUMNS)
      .eq("id", userId)
      .maybeSingle();
    if (error) rethrow(error);
    return (data as Profile | null) ?? null;
  },

  /** Kendi profilini güncelle. Yalnızca izinli kolonlar gönderilir. */
  async updateMyProfile(userId: string, update: ProfileUpdate): Promise<Profile> {
    const problem = validateProfileUpdate(update);
    if (problem) throw new ProfileValidationError(problem);

    const payload: ProfileUpdate = {};
    if (update.username !== undefined) payload.username = normalizeUsername(update.username);
    if (update.full_name !== undefined) payload.full_name = update.full_name?.trim() ?? null;
    if (update.avatar_url !== undefined) payload.avatar_url = update.avatar_url || null;
    if (update.bio !== undefined) payload.bio = update.bio.trim();
    if (update.skills !== undefined) payload.skills = update.skills.map((s) => s.trim()).filter(Boolean);

    const { data, error } = await (supabase.from("profiles") as any)
      .update(payload)
      .eq("id", userId)
      .select(PROFILE_COLUMNS)
      .single();
    if (error) rethrow(error);
    return data as Profile;
  },

  /** Profil vitrini: kişinin sahibi / üyesi olduğu public, arşivsiz projeler (supabase_profile_projects.sql) */
  async getUserPublicProjects(userId: string): Promise<ProfileProject[]> {
    const { data, error } = await (supabase.rpc as any)("get_user_public_projects", { p_user_id: userId });
    if (error) rethrow(error);
    return (data as ProfileProject[] | null) ?? [];
  },

  /** Profil sayfası: /u/:username. Bulunamazsa null. */
  async getProfileByUsername(username: string): Promise<PublicProfile | null> {
    const value = normalizeUsername(username);
    if (!PROFILE_RULES.usernamePattern.test(value)) return null;
    const { data, error } = await (supabase.rpc as any)("get_profile_by_username", { p_username: value });
    if (error) rethrow(error);
    const rows = (data as PublicProfile[] | null) ?? [];
    return rows[0] ?? null;
  },

  /** Üye ekleme araması. 2 karakterden kısa sorgu ağa gitmez. */
  async searchProfiles(query: string, limit = 8): Promise<ProfileSearchResult[]> {
    const value = query.trim();
    if (value.length < 2) return [];
    const { data, error } = await (supabase.rpc as any)("search_profiles", {
      p_query: value.slice(0, 40),
      p_limit: limit,
    });
    if (error) rethrow(error);
    return (data as ProfileSearchResult[] | null) ?? [];
  },

  /** Kayıt / düzenleme formu: kullanıcı adı boşta mı? */
  async isUsernameAvailable(username: string): Promise<boolean> {
    const value = normalizeUsername(username);
    if (!PROFILE_RULES.usernamePattern.test(value)) return false;
    const { data, error } = await (supabase.rpc as any)("is_username_available", { p_username: value });
    if (error) rethrow(error);
    return data === true;
  },
};
