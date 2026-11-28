/**
 * Kimlik Doğrulama (Auth) Tip Tanımları
 */

export interface AuthUser {
  id: string;
  /** profiles.username — profil satırı okunamazsa boş kalabilir */
  username?: string;
  fullName: string;
  email: string;
  avatarUrl?: string;
  createdAt: string;
}

export interface RegisterFormData {
  fullName: string;
  /** İsteğe bağlı; boşsa sunucu addan üretir */
  username?: string;
  email: string;
  password: string;
  agreeTerms: boolean;
}

export interface LoginFormData {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface AuthResponse {
  success: boolean;
  user: AuthUser | null;
  error?: string;
  needsEmailConfirmation?: boolean;
}

export interface PasswordValidationResult {
  isValid: boolean;
  hasMinLength: boolean;
  hasLetter: boolean;
  hasNumber: boolean;
}
