import type { PasswordValidationResult } from "@/types";

/**
 * Şifre kuralları (kayıt formunun anlık kontrolü).
 * Kural: en az 8 karakter, harf ve rakam içermeli. Asıl doğrulama Supabase Auth'ta.
 */
export function validatePassword(password: string): PasswordValidationResult {
  const hasMinLength = password.length >= 8;
  const hasLetter = /[a-zA-ZğüşıöçĞÜŞİÖÇ]/.test(password);
  const hasNumber = /\d/.test(password);
  return { isValid: hasMinLength && hasLetter && hasNumber, hasMinLength, hasLetter, hasNumber };
}
