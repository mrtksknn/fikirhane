import { AuthUser, AuthResponse, LoginFormData, RegisterFormData } from "@/types/auth";
import { Profile } from "@/types/database";
import { Provider } from "@supabase/supabase-js";

export type OAuthProvider = "google";

export interface BackendAuthService {
  signUpWithEmail: (data: RegisterFormData) => Promise<AuthResponse>;
  signInWithPassword: (data: LoginFormData) => Promise<AuthResponse>;
  signInWithOAuth: (provider: OAuthProvider) => Promise<{ error?: string }>;
  signOut: () => Promise<{ error?: string }>;
  getCurrentUser: () => Promise<AuthUser | null>;
  getUserProfile: (userId: string) => Promise<Profile | null>;
}

export type { AuthUser, AuthResponse, LoginFormData, RegisterFormData, Profile, Provider };
