import { describe, expect, it } from "vitest";
import { euros, longDate, slotText } from "@/lib/format";

describe("format", () => {
  it("writes amounts, dates and slots in both languages", () => {
    expect(euros(804.11)).toBe("€804.11");
    expect(euros(86)).toBe("€86");
    expect(euros(804.11, "fr").replace(/\s/g, " ")).toBe("804,11 €");
    expect(longDate("2026-12-01")).toMatch(/^Tuesday,? 1 December$/);
    expect(longDate("2026-12-01", "fr")).toBe("mardi 1 décembre");
    expect(slotText("13:30-15:30")).toBe("13:30 to 15:30");
  });
});
