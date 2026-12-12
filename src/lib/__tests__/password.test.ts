import { describe, expect, it } from "vitest";
import { validatePassword } from "../password";

describe("validatePassword", () => {
  it("8 karakter, harf ve rakam varsa geçerli", () => {
    expect(validatePassword("fikir2026").isValid).toBe(true);
  });

  it("Türkçe harfleri harf sayar", () => {
    expect(validatePassword("şğüıöç12").hasLetter).toBe(true);
  });

  it("eksik kuralları tek tek söyler", () => {
    expect(validatePassword("kısa1")).toMatchObject({ isValid: false, hasMinLength: false, hasLetter: true, hasNumber: true });
    expect(validatePassword("12345678")).toMatchObject({ isValid: false, hasLetter: false });
    expect(validatePassword("harflerden")).toMatchObject({ isValid: false, hasNumber: false });
  });
});
