/**
 * The route of the entrance's model, in the drawing's own units (1200 by 640).
 * It climbs from the customer's street to Marion's desk: up to the right along the ground's two directions, with three short turns.
 */
export const SCENE = { width: 1200, height: 640 };

type Corner = readonly [number, number];

const A: Corner = [-60, 640];
const B: Corner = [265, 453];
const C: Corner = [360, 508];
const D: Corner = [620, 358];
const E: Corner = [750, 433];
const F: Corner = [940, 323];
const G: Corner = [1036, 378];

const line = (...corners: Corner[]) => "M" + corners.map((corner) => corner.join(" ")).join("L");

export const ROUTE = line(A, B, C, D, E, F, G);

/** The stretch of route under each place: it thickens when the place is pointed at. */
export const STRETCHES = {
  customer: line(A, B),
  technician: line(C, D),
  office: line(E, F),
  ceo: line(F, G),
};

export type PlaceId = keyof typeof STRETCHES;

/** Where each place stands: the bottom centre of its drawing, and its width, in the same units. */
export const SPOTS: Record<PlaceId, { x: number; y: number; width: number }> = {
  customer: { x: 154, y: 494, width: 180 },
  technician: { x: 462, y: 502, width: 192 },
  office: { x: 772, y: 399, width: 156 },
  ceo: { x: 1066, y: 442, width: 180 },
};
