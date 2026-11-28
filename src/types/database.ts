/**
 * Supabase Veritabanı Şema Tanımları
 * `@supabase/supabase-js` v2 istemcisi için tam tip tanımları.
 */

/** Kendi profil satırım (profiles RLS: yalnızca sahibi okur) — supabase_profiles.sql */
export interface Profile {
  id: string;
  username: string;
  full_name: string | null;
  avatar_url?: string | null;
  bio: string;
  skills: string[];
  created_at: string;
  updated_at?: string;
}

/** Başkasına gösterilen profil (get_profile_by_username) — e-posta içermez */
export type PublicProfile = Pick<Profile, "id" | "username" | "full_name" | "avatar_url" | "bio" | "skills" | "created_at">;

/** Üye arama sonucu (search_profiles) */
export type ProfileSearchResult = Pick<Profile, "id" | "username" | "full_name" | "avatar_url">;

/** Kullanıcının kendi profilinde değiştirebildiği alanlar (kolon yetkisiyle sınırlı) */
export type ProfileUpdate = Partial<Pick<Profile, "username" | "full_name" | "avatar_url" | "bio" | "skills">>;

/** Profil kuralları — SQL kısıtlarıyla aynı kalmalı */
export const PROFILE_RULES = {
  usernamePattern: /^[a-z0-9_]{3,20}$/,
  fullNameMax: 80,
  bioMax: 300,
  skillsMax: 15,
  skillMax: 30,
} as const;

/** supabase-js istemci tipi. Diğer tablolar servislerde açık tiplerle okunur (services/db.ts). */
export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: Omit<Profile, "created_at"> & { created_at?: string };
        Update: Partial<Profile>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
  };
}
