import { describe, expect, it, vi } from "vitest";

vi.mock("@/backend/client", () => ({ supabase: {} }));

const { fail, RuleError, SetupRequiredError } = await import("../db");
const opts = { script: "supabase_tasks.sql", uniqueMessage: "Bu ad alınmış." };

describe("db.fail hata çevirisi", () => {
  it("eksik fonksiyon / tablo → kurulum hatası", () => {
    for (const code of ["42883", "42P01", "PGRST202"]) {
      expect(() => fail({ code }, opts)).toThrow(SetupRequiredError);
    }
  });

  it("SQL iş kuralı (P0xxx) → Türkçe RuleError, mesaj korunur", () => {
    expect(() => fail({ code: "P0001", message: "Sprint dolu." }, opts)).toThrow(new RuleError("Sprint dolu.", "P0001"));
  });

  it("tekillik, kısıt ve yetki hataları kullanıcı diline çevrilir", () => {
    expect(() => fail({ code: "23505" }, opts)).toThrow("Bu ad alınmış.");
    expect(() => fail({ code: "23514" }, opts)).toThrow("Girilen bilgiler kurallara uymuyor.");
    expect(() => fail({ code: "42501" }, opts)).toThrow("Bu işlem için yetkiniz yok.");
  });

  it("bilinmeyen hata olduğu gibi fırlar", () => {
    const err = { code: "XX000", message: "beklenmedik" };
    expect(() => fail(err, opts)).toThrow(expect.objectContaining(err));
  });
});
