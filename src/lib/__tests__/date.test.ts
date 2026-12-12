import { describe, expect, it } from "vitest";
import { addDaysISO, addMonthsISO, monthStartISO, monthWeeksISO } from "../date";

describe("tarih yardımcıları", () => {
  it("addDaysISO ay ve yıl sınırını geçer", () => {
    expect(addDaysISO("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDaysISO("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("monthStartISO ve addMonthsISO", () => {
    expect(monthStartISO("2026-12-17")).toBe("2026-12-01");
    expect(addMonthsISO("2026-12-01", 1)).toBe("2027-01-01");
    expect(addMonthsISO("2027-01-01", -1)).toBe("2026-12-01");
  });

  it("monthWeeksISO pazartesi başlar ve ayı tam kapsar", () => {
    const weeks = monthWeeksISO("2026-12-01");
    expect(weeks[0][0]).toBe("2026-11-30"); // 1 Aralık 2026 salı
    expect(weeks.every((w) => w.length === 7)).toBe(true);
    expect(weeks.flat()).toContain("2026-12-31");
    expect(weeks.at(-1)?.[6]).toBe("2027-01-03");
  });
});
