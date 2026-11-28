import { PROFILE_RULES } from "@/types/database";

const TR_MAP: Record<string, string> = {
  ğ: "g", ü: "u", ş: "s", ı: "i", ö: "o", ç: "c",
  Ğ: "g", Ü: "u", Ş: "s", İ: "i", Ö: "o", Ç: "c",
};

/**
 * Addan kullanıcı adı önerisi — SQL'deki fh_slugify_username ile aynı kural:
 * Türkçe harfler sadeleşir, boşluk "_" olur, yalnızca a-z 0-9 _ kalır, en çok 20 karakter.
 *   "Şükrü Çağlar" → "sukru_caglar"
 */
export function suggestUsername(fullName: string): string {
  return fullName
    .trim()
    .replace(/[ğüşıöçĞÜŞİÖÇ]/g, (ch) => TR_MAP[ch] ?? ch)
    .toLowerCase()
    .replace(/\s+/g, "_")
    .replace(/[^a-z0-9_]/g, "")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 20);
}

/** Yazarken: büyük harfi küçült, izinsiz karakteri at (kullanıcı ne yazdığını görür) */
export function normalizeUsernameInput(value: string): string {
  return value
    .replace(/[ğüşıöçĞÜŞİÖÇ]/g, (ch) => TR_MAP[ch] ?? ch)
    .toLowerCase()
    .replace(/\s/g, "_")
    .replace(/[^a-z0-9_]/g, "")
    .slice(0, 20);
}

export const isValidUsername = (value: string) => PROFILE_RULES.usernamePattern.test(value);
