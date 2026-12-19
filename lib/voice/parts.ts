import "server-only";
import { allParts, getPart, vanStock } from "@/lib/data";
import type { Machine, Part, Stop } from "@/lib/types";

/** Part families of the catalogue, with the words technicians use. The model picks a family, never a reference. */
export const FAMILIES = {
  COMP: { en: "compressor", fr: "compresseur", words: "compresseur, compresso, groupe" },
  VEVAP: { en: "evaporator fan", fr: "ventilateur d'évaporateur", words: "ventilo évapo, ventilateur dans la chambre" },
  VCOND: { en: "condenser fan", fr: "ventilateur de condenseur", words: "ventilo condenseur, ventilo du groupe" },
  REGUL: { en: "electronic controller", fr: "régulateur électronique", words: "régul, régulateur, carte, carte de commande, afficheur" },
  SONDE: { en: "temperature probe", fr: "sonde de température", words: "sonde, NTC" },
  THERM: { en: "thermostat", fr: "thermostat", words: "thermostat mécanique" },
  JOINT: { en: "door gasket", fr: "joint de porte", words: "joint, joint magnétique" },
  RESIS: { en: "defrost heater", fr: "résistance de dégivrage", words: "résistance, résistance de dégivrage" },
  DETEN: { en: "expansion valve", fr: "détendeur", words: "détendeur" },
  FILTR: { en: "filter drier", fr: "filtre déshydrateur", words: "filtre, déshydrateur, déshy" },
  FLUID: { en: "refrigerant", fr: "fluide frigorigène", words: "gaz, fluide, recharge, R404, R452" },
  POMPE: { en: "drain pump", fr: "pompe de vidange", words: "pompe, pompe de vidange" },
  ELECV: { en: "water inlet valve", fr: "électrovanne d'arrivée d'eau", words: "électrovanne, EV, vanne d'eau" },
  CONTA: { en: "contactor", fr: "contacteur", words: "contacteur, relais" },
  CONDO: { en: "start capacitor", fr: "condensateur de démarrage", words: "condo, condensateur" },
  BRAS: { en: "wash arm", fr: "bras de lavage", words: "bras de lavage, bras de rinçage" },
  SURCH: { en: "boiler", fr: "surchauffeur", words: "surchauffeur, chaudière, boiler" },
  GENVA: { en: "steam generator", fr: "générateur de vapeur", words: "générateur de vapeur, résistance du four" },
  CHARN: { en: "door hinge", fr: "charnière de porte", words: "charnière, ferme-porte" },
  MOTEX: { en: "extraction motor", fr: "moteur d'extraction", words: "moteur de hotte, moteur d'extraction" },
} as const;

export type Family = keyof typeof FAMILIES;
export const FAMILY_CODES = Object.keys(FAMILIES) as [Family, ...Family[]];

/** "unnamed": a part with no more detail ("la pièce"). "other": a part that is not in the catalogue. */
export type SpokenFamily = Family | "unnamed" | "other";

export const fits = (part: Part, machine: Machine) => part.brand === null || part.brand === machine.brand;
const modelNumber = (part: Part) => Number(part.ref.split("-").at(-1));

/**
 * Finds the catalogue reference behind a spoken part, or null when several are possible.
 * In order: the number said aloud, the part ordered for this visit, the only one of its kind in the van.
 */
export function resolvePart(spoken: { family: SpokenFamily; number: number | null }, stop: Stop, machine: Machine | null): Part | null {
  if (!machine || spoken.family === "other") return null;
  const expected = stop.expectedPart ? getPart(stop.expectedPart) : null;
  const ordered = expected && fits(expected, machine) ? expected : null;
  if (spoken.family === "unnamed") return ordered;

  const candidates = allParts().filter((p) => p.family === spoken.family && fits(p, machine));
  if (spoken.number !== null) return candidates.find((p) => modelNumber(p) === spoken.number) ?? null;
  if (ordered?.family === spoken.family) return ordered;
  const inVan = candidates.filter((p) => vanStock(stop.technicianId, p.ref) > 0);
  return inVan.length === 1 ? inVan[0]! : null;
}

/** Numbers of the matching parts in the van, to ask "the 100 or the 107?" instead of an open question. */
export function numbersInVan(family: SpokenFamily, stop: Stop, machine: Machine): number[] {
  return allParts()
    .filter((p) => p.family === family && fits(p, machine) && vanStock(stop.technicianId, p.ref) > 0)
    .map(modelNumber)
    .sort((a, b) => a - b);
}
