import { describe, expect, it } from "vitest";
import { isValidUsername, normalizeUsernameInput, suggestUsername } from "../username";

describe("suggestUsername", () => {
  it("Türkçe harfleri sadeleştirir, boşluğu alt çizgi yapar", () => {
    expect(suggestUsername("Şükrü Çağlar")).toBe("sukru_caglar");
    expect(suggestUsername("  İpek   Öz ")).toBe("ipek_oz");
  });

  it("izinsiz karakterleri atar, baş/son alt çizgiyi temizler, 20 karakterde keser", () => {
    expect(suggestUsername("--Mert! Keskin--")).toBe("mert_keskin");
    expect(suggestUsername("a".repeat(30))).toHaveLength(20);
  });
});

describe("normalizeUsernameInput", () => {
  it("yazarken küçültür ve izinsiz karakteri atar", () => {
    expect(normalizeUsernameInput("Mert Keskin!")).toBe("mert_keskin");
  });
});

describe("isValidUsername", () => {
  it("3–20 karakter, a-z 0-9 _", () => {
    expect(isValidUsername("mert_keskin")).toBe(true);
    expect(isValidUsername("ab")).toBe(false);
    expect(isValidUsername("Mert")).toBe(false);
    expect(isValidUsername("a".repeat(21))).toBe(false);
  });
});
