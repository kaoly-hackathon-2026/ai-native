/**
 * The isometric projection of the entrance's model: the ground is seen from above at an angle,
 * x runs down to the right, y down to the left, z straight up. One unit is one pixel of the drawing.
 */
const COS = 0.866;
const SIN = 0.5;

type Point = readonly [number, number];

const round = (n: number) => Math.round(n * 10) / 10;

export const at = (x: number, y: number, z = 0): Point => [round((x - y) * COS), round((x + y) * SIN - z)];

/** The ground position that lands on a given point of the drawing. */
export const ground = (sx: number, sy: number): Point => [sy + sx / (2 * COS), sy - sx / (2 * COS)];

const points = (...list: Point[]) => list.map((p) => p.join(",")).join(" ");

/** Draw flat on a wall or a roof: inside the group, u runs along the surface and v goes up (or along y on a roof). */
export const onLeftWall = (x: number, y: number, z = 0) => `matrix(${COS} ${SIN} 0 -1 ${at(x, y, z).join(" ")})`;
export const onRightWall = (x: number, y: number, z = 0) => `matrix(${-COS} ${SIN} 0 -1 ${at(x, y, z).join(" ")})`;
export const onRoof = (x: number, y: number, z = 0) => `matrix(${COS} ${SIN} ${-COS} ${SIN} ${at(x, y, z).join(" ")})`;

interface Box {
  x: number;
  y: number;
  z?: number;
  w: number;
  d: number;
  h: number;
}

/** A white volume with frost sides, like the 3D machines: lit from the left, a thin contour. `quiet` is for the city around. */
export function Volume({ x, y, z = 0, w, d, h, quiet = false }: Box & { quiet?: boolean }) {
  const top = points(at(x, y, z + h), at(x + w, y, z + h), at(x + w, y + d, z + h), at(x, y + d, z + h));
  const left = points(at(x, y + d, z + h), at(x + w, y + d, z + h), at(x + w, y + d, z), at(x, y + d, z));
  const right = points(at(x + w, y, z + h), at(x + w, y + d, z + h), at(x + w, y + d, z), at(x + w, y, z));
  return (
    <g className={quiet ? "stroke-ink/15" : "stroke-ink"} strokeLinejoin="round">
      <polygon points={left} className="fill-page" />
      <polygon points={left} className="fill-line/45" />
      <polygon points={right} className="fill-line" />
      <polygon points={top} className="fill-page" />
    </g>
  );
}

/** The soft shadow a volume leaves on the ground, to its right. */
export function Shadow({ x, y, w, d, reach = 10 }: Omit<Box, "h" | "z"> & { reach?: number }) {
  const shift = ([sx, sy]: Point): Point => [sx + reach, sy + reach * 0.6];
  return <polygon points={points(shift(at(x, y)), shift(at(x + w, y)), shift(at(x + w, y + d)), shift(at(x, y + d)))} className="fill-ink/12 blur-[5px]" stroke="none" />;
}
