import { describe, expect, it } from "vitest";
import { taskCode, taskPrefix } from "../taskCode";

describe("taskPrefix", () => {
  it("ilk iki kelimenin baş harfleri", () => {
    expect(taskPrefix("Split-Ease: Adisyon")).toBe("SE");
    expect(taskPrefix("Beliz Keskin - Websitesi")).toBe("BK");
  });

  it("tek kelimede tek harf, Türkçe büyük harf kuralı", () => {
    expect(taskPrefix("FikirHane")).toBe("F");
    expect(taskPrefix("ilk proje")).toBe("İP");
  });

  it("harf yoksa PR", () => {
    expect(taskPrefix("—")).toBe("PR");
  });
});

describe("taskCode", () => {
  it("numarayı iki haneye tamamlar", () => {
    expect(taskCode("FikirHane", { number: 7 })).toBe("F-07");
    expect(taskCode("FikirHane", { number: 123 })).toBe("F-123");
  });
});
