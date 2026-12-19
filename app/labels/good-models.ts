/**
 * Machine types whose 3D model looks finished at phone size, checked one by one on their machine page (390×844).
 * Left out: "Extraction hood" (a box hanging over an empty table) and "Hood dishwasher" (the rack and plates float apart).
 * The label shown on screen is drawn among these only; the printed sheet keeps every machine.
 */
export const GOOD_MODELS: ReadonlySet<string> = new Set([
  "Blast chiller",
  "Cold room",
  "Combi oven",
  "Condensing unit",
  "Freezer room",
  "Ice machine",
  "Range cooker",
  "Refrigerated cabinet",
  "Refrigerated display",
  "Refrigerated prep table",
]);
