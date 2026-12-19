import { describe, expect, it } from "vitest";
import { getPart } from "@/lib/data";
import { locatePart } from "@/lib/parts/locate";
import { predictParts } from "@/lib/parts/predict";
import cases from "./python-top3.json";

describe("likely parts", () => {
  it("ranks the same three references as Python on 200 breakdowns", () => {
    expect(cases).toHaveLength(200);
    for (const { top3, ...known } of cases) {
      expect(predictParts(known).map((p) => p.ref), known.symptom).toEqual(top3);
    }
  });

  it("only suggests references of the catalogue, with probabilities", () => {
    const parts = predictParts({ symptom: "la machine à glaçons fait de l'eau au lieu de glaçons", type: "Ice machine", brand: "Frigonord" }, 5);
    expect(parts).toHaveLength(5);
    for (const { ref, score } of parts) {
      expect(getPart(ref)).not.toBeNull();
      expect(score).toBeGreaterThan(0);
      expect(score).toBeLessThanOrEqual(1);
    }
  });

  it("says where a part is", () => {
    const part = getPart("POMPE-FRI-128")!;
    const place = locatePart(part.ref, "Lyon", "nobody");
    expect(place).toMatchObject({ warehouse: part.stockLyon, otherBranch: part.stockParis, inVan: 0 });
    for (const technician of place!.carriedBy) expect(technician.branch).toBe("Lyon");
    expect(locatePart("NOT-A-PART", "Lyon")).toBeNull();
  });
});
