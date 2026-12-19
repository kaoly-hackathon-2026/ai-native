export interface Candidate {
  technicianId: string;
  units: number;
  postcode: string;
  city: string;
}

/** "the 11th" for 75011, otherwise the town. */
export function areaOf(postcode: string, city: string): string {
  const district = /^750(\d\d)$/.exec(postcode) ?? /^6900(\d)$/.exec(postcode);
  if (!district) return city;
  const n = Number(district[1]);
  const suffix = n % 10 === 1 && n !== 11 ? "st" : n % 10 === 2 && n !== 12 ? "nd" : n % 10 === 3 && n !== 13 ? "rd" : "th";
  return `the ${n}${suffix}`;
}

/** Postcodes as a rough distance: same département first, then the closest number. Ties go to the technician ID, so the answer is stable. */
const distance = (a: string, b: string) => (a.slice(0, 2) === b.slice(0, 2) ? 0 : 1_000_000) + Math.abs(Number(a) - Number(b));

export function nearestColleague(postcode: string, candidates: readonly Candidate[]) {
  const sorted = [...candidates].sort((x, y) => distance(postcode, x.postcode) - distance(postcode, y.postcode) || x.technicianId.localeCompare(y.technicianId));
  const best = sorted[0];
  return best ? { technicianId: best.technicianId, units: best.units, area: areaOf(best.postcode, best.city) } : null;
}
