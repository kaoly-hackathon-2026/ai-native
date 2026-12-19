import "server-only";
import { allTechnicians, getPart, vanStock } from "@/lib/data";
import type { Branch, Part, Technician } from "@/lib/types";

export interface PartLocation {
  part: Part;
  /** In the van of the technician asked about, when there is one. */
  inVan: number | null;
  /** Technicians of the branch whose van carries it. */
  carriedBy: Technician[];
  warehouse: number;
  otherBranch: number;
}

/** Where a part is on 1 December: van, the branch's warehouse, the other branch. Null for an unknown reference. */
export function locatePart(ref: string, branch: Branch, technicianId?: string): PartLocation | null {
  const part = getPart(ref);
  if (!part) return null;
  return {
    part,
    inVan: technicianId ? vanStock(technicianId, ref) : null,
    carriedBy: allTechnicians().filter((t) => t.branch === branch && vanStock(t.id, ref) > 0),
    warehouse: branch === "Paris" ? part.stockParis : part.stockLyon,
    otherBranch: branch === "Paris" ? part.stockLyon : part.stockParis,
  };
}
