import { supabase } from "../client";
import {
  AuthResponse,
  AuthUser,
  LoginFormData,
  OAuthProvider,
  Profile,
  RegisterFormData,
} from "../types";
import { User } from "@supabase/supabase-js";

/** Kendi profil satırı için okunan kolonlar (select("*") yok: eski şemadaki e-posta gibi alanlar çekilmez) */
export const PROFILE_COLUMNS = "id, username, full_name, avatar_url, bio, skills, created_at, updated_at";

/**
 * Supabase hata mesajlarını kullanıcı dostu Türkçe açıklamalara dönüştürür.
 */
function translateSupabaseError(errorMessage: string): string {
  const msg = errorMessage.toLowerCase();

  if (msg.includes("invalid login credentials")) {
    return "E-posta adresi veya şifre hatalı.";
  }
  if (msg.includes("email not confirmed")) {
    return "E-posta adresiniz henüz doğrulanmamış. Lütfen gelen kutunuzdaki onay bağlantısına tıklayın.";
  }
  if (msg.includes("user already registered") || msg.includes("already registered")) {
    return "Bu e-posta adresiyle zaten kayıtlı bir hesap bulunmaktadır.";
  }
  if (msg.includes("password should be at least")) {
    return "Şifreniz en az 8 karakter olmalıdır.";
  }
  if (msg.includes("over_email_send_rate_limit") || msg.includes("rate limit")) {
    return "Çok fazla istek yapıldı. Lütfen birkaç dakika sonra tekrar deneyin.";
  }
  if (msg.includes("network") || msg.includes("failed to fetch")) {
    return "Sunucuya bağlanılamadı. Lütfen internet bağlantınızı kontrol edin.";
  }

  return errorMessage || "İşlem sırasında beklenmeyen bir hata oluştu.";
}

/**
 * Supabase User ve Profile nesnesini uygulama genelindeki AuthUser formatına dönüştürür.
 */
export function mapToAuthUser(user: User, profile?: Profile | null): AuthUser {
  const fullName =
    profile?.full_name ||
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    user.email?.split("@")[0] ||
    "Kullanıcı";

  const avatarUrl =
    profile?.avatar_url ||
    user.user_metadata?.avatar_url ||
    user.user_metadata?.picture ||
    `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(fullName)}`;

  return {
    id: user.id,
    username: profile?.username,
    fullName,
    email: user.email || "",
    avatarUrl,
    createdAt: profile?.created_at || user.created_at,
  };
}

/**
 * Supabase Kimlik Doğrulama (Auth) Servis Katmanı
 */
export const backendAuthService = {
  /**
   * E-posta ve şifre ile yeni kullanıcı kaydı
   */
  async signUpWithEmail(data: RegisterFormData): Promise<AuthResponse> {
    try {
      const email = data.email.trim().toLowerCase();
      const fullName = data.fullName.trim();
      // Sunucu (fh_profiles_before_write) geçersiz ya da dolu username'i yok sayıp yenisini üretir
      const username = data.username?.trim().toLowerCase() || undefined;

      const { data: authData, error } = await supabase.auth.signUp({
        email,
        password: data.password,
        options: {
          data: {
            full_name: fullName,
            name: fullName,
            ...(username ? { username } : {}),
          },
          emailRedirectTo: window.location.origin,
        },
      });

      if (error) {
        return {
          success: false,
          user: null,
          error: translateSupabaseError(error.message),
        };
      }

      // Kullanıcı var ama session null ise e-posta onayı bekleniyor demektir
      if (authData.user && !authData.session) {
        return {
          success: true,
          user: null,
          needsEmailConfirmation: true,
        };
      }

      // E-posta onayı kapalıysa veya direkt session döndüyse
      if (authData.user) {
        const authUser = mapToAuthUser(authData.user);
        return {
          success: true,
          user: authUser,
          needsEmailConfirmation: false,
        };
      }

      return {
        success: false,
        user: null,
        error: "Kayıt işlemi tamamlanamadı.",
      };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Bağlantı hatası oluştu.";
      return {
        success: false,
        user: null,
        error: translateSupabaseError(message),
      };
    }
  },

  /**
   * E-posta ve şifre ile oturum açma
   */
  async signInWithPassword(data: LoginFormData): Promise<AuthResponse> {
    try {
      const email = data.email.trim().toLowerCase();

      const { data: authData, error } = await supabase.auth.signInWithPassword({
        email,
        password: data.password,
      });

      if (error) {
        return {
          success: false,
          user: null,
          error: translateSupabaseError(error.message),
        };
      }

      if (!authData.user) {
        return {
          success: false,
          user: null,
          error: "Kullanıcı bilgisi alınamadı.",
        };
      }

      // Profil tablosundan veriyi çek
      const profile = await this.getUserProfile(authData.user.id);
      const authUser = mapToAuthUser(authData.user, profile);

      return {
        success: true,
        user: authUser,
      };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Giriş yapılırken hata oluştu.";
      return {
        success: false,
        user: null,
        error: translateSupabaseError(message),
      };
    }
  },

  /**
   * Google ile OAuth oturumu açma
   */
  async signInWithOAuth(provider: OAuthProvider): Promise<{ error?: string }> {
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: window.location.origin,
          queryParams: {
            access_type: "offline",
            prompt: "consent",
          },
        },
      });

      if (error) {
        return { error: translateSupabaseError(error.message) };
      }

      return {};
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "OAuth başlatılamadı.";
      return { error: translateSupabaseError(message) };
    }
  },

  /**
   * Oturumu kapatma
   */
  async signOut(): Promise<{ error?: string }> {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        return { error: translateSupabaseError(error.message) };
      }
      return {};
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Çıkış yapılırken hata oluştu.";
      return { error: translateSupabaseError(message) };
    }
  },

  /**
   * Aktif oturumdaki kullanıcıyı profil bilgileriyle birlikte getirme
   */
  async getCurrentUser(): Promise<AuthUser | null> {
    try {
      const {
        data: { user },
        error,
      } = await supabase.auth.getUser();

      if (error || !user) {
        return null;
      }

      const profile = await this.getUserProfile(user.id);
      return mapToAuthUser(user, profile);
    } catch {
      return null;
    }
  },

  /**
   * Belirtilen ID'ye sahip kullanıcının profilini public.profiles tablosundan çekme
   */
  async getUserProfile(userId: string): Promise<Profile | null> {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select(PROFILE_COLUMNS)
        .eq("id", userId)
        .maybeSingle();

      if (error || !data) {
        return null;
      }

      return data as Profile;
    } catch {
      return null;
    }
  },
};
