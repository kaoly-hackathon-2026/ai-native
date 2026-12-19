import { describe, expect, it } from "vitest";
import { getPart } from "@/lib/data";
import { describe as describeBreakdown, predictParts, rankParts, terms } from "@/lib/parts/predict";
import { whereIs } from "@/lib/parts/where";
import cases from "./python-top3.json";

describe("part prediction", () => {
  it("cuts words like scikit-learn", () => {
    expect(terms("Plus de glaçons, l'eau coule ! TYPE_Machine_à_glaçons")).toEqual([
      "plus", "de", "glacons", "eau", "coule", "type_machine_a_glacons",
      "plus de", "de glacons", "glacons eau", "eau coule", "coule type_machine_a_glacons",
    ]);
  });

  it("ranks the same three parts as Python on 200 unseen breakdowns", () => {
    expect(cases).toHaveLength(200);
    const different = cases.filter((c) => JSON.stringify(rankParts(c.input).slice(0, 3).map((p) => p.ref)) !== JSON.stringify(c.top3));
    expect(different).toEqual([]);
  });

  it("describes a machine the way the Python model was trained", () => {
    expect(describeBreakdown({ symptom: "fait de l'eau", type: "Ice machine", brand: "Frigonord" })).toBe("fait de l'eau TYPE_Machine_à_glaçons MARQUE_Frigonord");
  });

  it("only suggests parts that fit the machine's brand", () => {
    const parts = predictParts({ symptom: "la machine fait de l'eau au lieu des glaçons", type: "Ice machine", brand: "Frigonord" });
    expect(parts).toHaveLength(3);
    for (const { ref, score } of parts) {
      const brand = getPart(ref)!.brand;
      expect(brand === null || brand === "Frigonord").toBe(true);
      expect(score).toBeGreaterThan(0);
    }
  });

  it("says where a part is, nearest first", () => {
    const part = getPart("COMP-POL-100")!;
    expect(whereIs(part.ref, "Paris")).toMatchObject({ inWarehouse: part.stockParis, inOtherBranch: part.stockLyon });
    expect(whereIs(part.ref, "Paris", "nobody")).toMatchObject({ inVan: 0, place: part.stockParis > 0 ? "warehouse" : part.stockLyon > 0 ? "other_branch" : "to_order" });
    expect(whereIs("NOPE", "Paris")).toBeNull();
  });
});
