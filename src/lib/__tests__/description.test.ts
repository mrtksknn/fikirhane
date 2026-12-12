import { describe, expect, it } from "vitest";
import { descriptionSummary, parseDescription } from "../description";

describe("parseDescription", () => {
  it("• satırlarını listeye, diğerlerini paragrafa ayırır", () => {
    expect(parseDescription("Giriş.\n• bir\n• iki\nSon söz.")).toEqual([
      { type: "p", text: "Giriş." },
      { type: "ul", items: ["bir", "iki"] },
      { type: "p", text: "Son söz." },
    ]);
  });

  it("satır içinde araya girmiş • işaretlerini ayırır", () => {
    expect(parseDescription("Ne yapar? • a • b")).toEqual([
      { type: "p", text: "Ne yapar?" },
      { type: "ul", items: ["a", "b"] },
    ]);
  });
});

describe("descriptionSummary", () => {
  it("ilk cümleyi döner", () => {
    expect(descriptionSummary("Bir platform. Ayrıntı. • madde")).toBe("Bir platform.");
  });

  it("uzun cümleyi kelime sınırında keser", () => {
    const out = descriptionSummary("kelime ".repeat(60).trim(), 50);
    expect(out.endsWith("…")).toBe(true);
    expect(out.length).toBeLessThanOrEqual(51);
  });
});
