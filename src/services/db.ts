import { supabase } from "@/backend/client";

/**
 * Yeni (MVP) servislerin ortak Supabase yardımcıları.
 *
 * - SQL betiği eksikse  → SetupRequiredError
 * - SQL iş kuralı (P0xxx, mesaj Türkçe gelir) → RuleError
 * - Yetki / tekillik ihlali → RuleError (Türkçe mesaj)
 * - Diğer her şey olduğu gibi fırlatılır
 *
 * supabase-js tipleri bu şemadan üretilmediği için tablo ve RPC tek noktadan,
 * gevşek tiple çağrılır; dönüş tipleri servislerde açıkça belirtilir.
 */

export type DbError = { code?: string; message?: string };

/** SQL betiği henüz çalıştırılmamış */
export class SetupRequiredError extends Error {
  constructor(script: string) {
    super(`Bu özellik için Supabase kurulumu tamamlanmamış (${script}).`);
    this.name = "SetupRequiredError";
  }
}

/** Kullanıcıya gösterilebilir iş kuralı hatası */
export class RuleError extends Error {
  constructor(message: string, public readonly code?: string) {
    super(message);
    this.name = "RuleError";
  }
}

const SETUP_CODES = new Set(["42883", "42P01", "42703", "PGRST202", "PGRST204"]);

export interface FailOptions {
  /** Hangi SQL betiği eksik sayılır */
  script: string;
  /** 23505 (tekillik) için gösterilecek mesaj */
  uniqueMessage?: string;
}

export const fail = (e: DbError, opts: FailOptions): never => {
  if (e.code && SETUP_CODES.has(e.code)) throw new SetupRequiredError(opts.script);
  if (e.code?.startsWith("P0")) throw new RuleError(e.message ?? "İşlem yapılamadı.", e.code);
  if (e.code === "23505") throw new RuleError(opts.uniqueMessage ?? "Bu kayıt zaten var.", e.code);
  if (e.code === "23514") throw new RuleError("Girilen bilgiler kurallara uymuyor.", e.code);
  if (e.code === "42501") throw new RuleError("Bu işlem için yetkiniz yok.", e.code);
  throw e;
};

type LooseRpc = (fn: string, args: Record<string, unknown>) => PromiseLike<{ data: unknown; error: DbError | null }>;

/** Ham RPC çağrısı: hatayı çevirmeden döner (kendi hata eşlemesi olan servisler için) */
export const rawRpc = (fn: string, args: Record<string, unknown>) => (supabase.rpc as unknown as LooseRpc)(fn, args);

/** RPC çağrısı; hata `fail` ile çevrilir */
export const rpc = async <T>(fn: string, args: Record<string, unknown>, opts: FailOptions): Promise<T> => {
  const { data, error } = await (supabase.rpc as unknown as LooseRpc)(fn, args);
  if (error) fail(error, opts);
  return data as T;
};

/** Tablo sorgusu (tipsiz şema) */
export const table = (name: string) => supabase.from(name as never) as ReturnType<typeof supabase.from>;
