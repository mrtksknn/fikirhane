import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useMemo,
} from "react";
import { Session } from "@supabase/supabase-js";
import { supabase } from "@/backend/client";
import { backendAuthService, mapToAuthUser } from "@/backend/auth/authService";
import {
  AuthResponse,
  AuthUser,
  LoginFormData,
  OAuthProvider,
  Profile,
  RegisterFormData,
} from "@/backend/types";

export interface AuthContextType {
  user: AuthUser | null;
  profile: Profile | null;
  session: Session | null;
  isLoading: boolean;
  login: (data: LoginFormData) => Promise<AuthResponse>;
  register: (data: RegisterFormData) => Promise<AuthResponse>;
  loginWithOAuth: (provider: OAuthProvider) => Promise<{ error?: string }>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export interface AuthProviderProps {
  children: React.ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Profil verisini yenileme fonksiyonu
  const refreshProfile = useCallback(async () => {
    if (!session?.user) return;
    try {
      const freshProfile = await backendAuthService.getUserProfile(session.user.id);
      setProfile(freshProfile);
      setUser(mapToAuthUser(session.user, freshProfile));
    } catch (err) {
      console.error("[AuthContext]: Profil yenilenirken hata:", err);
    }
  }, [session]);

  // İlk oturum yüklemesi ve reaktif dinleyici
  useEffect(() => {
    let isMounted = true;

    const initializeAuth = async () => {
      try {
        const {
          data: { session: initialSession },
          error,
        } = await supabase.auth.getSession();

        if (error) {
          console.error("[AuthContext]: Session hatası:", error);
        }

        if (!isMounted) return;

        setSession(initialSession);

        if (initialSession?.user) {
          const userProfile = await backendAuthService.getUserProfile(initialSession.user.id);
          if (!isMounted) return;
          setProfile(userProfile);
          setUser(mapToAuthUser(initialSession.user, userProfile));
        } else {
          setUser(null);
          setProfile(null);
        }
      } catch (err) {
        console.error("[AuthContext]: Başlatma hatası:", err);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    initializeAuth();

    // Supabase Auth State dinleyicisi (Token yenileme, OAuth dönüşü, giriş/çıkış)
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, currentSession) => {
      if (!isMounted) return;

      setSession(currentSession);

      if (!currentSession?.user) {
        // Oturum kapandı
        setUser(null);
        setProfile(null);
        setIsLoading(false);
        return;
      }

      // Supabase: bu geri çağrının içinde başka bir Supabase çağrısı beklenirse
      // auth kilidi kilitlenebilir. Profil sorgusu bir sonraki tura ertelenir.
      const authUser = currentSession.user;
      setUser((prev) => (prev?.id === authUser.id ? prev : mapToAuthUser(authUser)));
      window.setTimeout(async () => {
        const userProfile = await backendAuthService.getUserProfile(authUser.id);
        if (!isMounted) return;
        setProfile(userProfile);
        setUser(mapToAuthUser(authUser, userProfile));
        setIsLoading(false);
      }, 0);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // E-posta & şifre ile giriş
  // E-posta & şifre ile giriş.
  // Genel isLoading'e dokunulmaz: o yalnızca ilk oturum kontrolü içindir. Burada
  // değiştirilirse uygulama yükleme ekranına geçer ve form (hata / "e-posta
  // gönderildi" durumu) sıfırlanır. Formlar kendi yükleme durumunu tutar.
  const login = useCallback(async (data: LoginFormData): Promise<AuthResponse> => {
    const response = await backendAuthService.signInWithPassword(data);
    if (response.success && response.user) {
      setUser(response.user);
    }
    return response;
  }, []);

  // E-posta & şifre ile kayıt (aynı neden: genel isLoading'e dokunulmaz)
  const register = useCallback(async (data: RegisterFormData): Promise<AuthResponse> => {
    return backendAuthService.signUpWithEmail(data);
  }, []);

  // Google OAuth
  const loginWithOAuth = useCallback(
    async (provider: OAuthProvider): Promise<{ error?: string }> => {
      return await backendAuthService.signInWithOAuth(provider);
    },
    []
  );

  // Çıkış yapma
  const logout = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    try {
      await backendAuthService.signOut();
      setUser(null);
      setProfile(null);
      setSession(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      profile,
      session,
      isLoading,
      login,
      register,
      loginWithOAuth,
      logout,
      refreshProfile,
    }),
    [user, profile, session, isLoading, login, register, loginWithOAuth, logout, refreshProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

/**
 * Kimlik doğrulama durumuna ve fonksiyonlarına erişim sağlayan React hook'u.
 */
export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth hook'u bir AuthProvider sarmalayıcısı içerisinde kullanılmalıdır.");
  }
  return context;
};
