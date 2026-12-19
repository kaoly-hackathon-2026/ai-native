import "server-only";
import { getPart, vanStock } from "@/lib/data";
import type { Branch } from "@/lib/types";

export type PartPlace = "van" | "warehouse" | "other_branch" | "to_order";

export interface PartStock {
  ref: string;
  name: string;
  frenchName: string;
  /** Where to take it from, nearest first. */
  place: PartPlace;
  inVan: number;
  inWarehouse: number;
  inOtherBranch: number;
}

const OTHER: Record<Branch, Branch> = { Paris: "Lyon", Lyon: "Paris" };
const stockAt = (branch: Branch, part: { stockParis: number; stockLyon: number }) => (branch === "Paris" ? part.stockParis : part.stockLyon);

/** Where a part is, from the 1 December stock snapshot: the technician's van, the branch's warehouse, or the other branch. */
export function whereIs(ref: string, branch: Branch, technicianId: string | null = null): PartStock | null {
  const part = getPart(ref);
  if (!part) return null;
  const inVan = technicianId ? vanStock(technicianId, ref) : 0;
  const inWarehouse = stockAt(branch, part);
  const inOtherBranch = stockAt(OTHER[branch], part);
  const place: PartPlace = inVan > 0 ? "van" : inWarehouse > 0 ? "warehouse" : inOtherBranch > 0 ? "other_branch" : "to_order";
  return { ref, name: part.name, frenchName: part.frenchName, place, inVan, inWarehouse, inOtherBranch };
}
