import { BackSide, Group, Mesh, MeshBasicMaterial, type BufferGeometry, type Material } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Builder, makePalette, type Palette } from "@/components/machine/kit";

/** The machines' look, with a contour thick enough for things a few dozen pixels long. */
export function scenePalette(token: (name: string) => string, contour: number): Palette {
  const line = new MeshBasicMaterial({ color: token("ink"), side: BackSide });
  line.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>\ntransformed += normalize(normal) * ${contour.toFixed(4)};`);
  };
  return { ...makePalette(token), contour: line };
}

/** One mesh per material: a van is a handful of draw calls, not forty. */
function bake(group: Group): Group {
  group.updateMatrixWorld(true);
  const byMaterial = new Map<Material, BufferGeometry[]>();
  group.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    const geometry = (object.geometry as BufferGeometry).clone().applyMatrix4(object.matrixWorld);
    const flat = geometry.index ? geometry.toNonIndexed() : geometry;
    for (const name of Object.keys(flat.attributes)) if (!["position", "normal"].includes(name)) flat.deleteAttribute(name);
    const list = byMaterial.get(object.material as Material) ?? [];
    list.push(flat);
    byMaterial.set(object.material as Material, list);
  });
  const baked = new Group();
  for (const [material, geometries] of byMaterial) {
    const merged = mergeGeometries(geometries, false);
    if (merged) baked.add(new Mesh(merged, material));
  }
  return baked;
}

/** A small white van, one unit long, nose to +z, a Glacier band along its sides. */
export function makeVan(palette: Palette): Group {
  const b = new Builder(palette);
  b.box([0.46, 0.38, 0.66], [0, 0.27, -0.16], "white", { r: 0.07 });
  b.box([0.46, 0.3, 0.32], [0, 0.23, 0.32], "white", { r: 0.09 });
  b.box([0.472, 0.07, 0.86], [0, 0.2, 0.02], "accent", { bare: true, r: 0.02 });
  b.box([0.38, 0.13, 0.03], [0, 0.31, 0.475], "ink", { bare: true, r: 0.012, turn: [-0.5, 0, 0] });
  b.box([0.474, 0.1, 0.15], [0, 0.31, 0.33], "ink", { bare: true, r: 0.02 });
  for (const x of [-0.215, 0.215]) for (const z of [-0.3, 0.3]) b.rod(0.085, 0.07, [x, 0.085, z], "ink", "x", { bare: true });
  return bake(b.group);
}

/** A customer's building: three storeys, a flat roof with its condensing unit, an awning and a door. About one unit wide. */
export function makeBuilding(palette: Palette): Group {
  const b = new Builder(palette);
  const width = 0.9;
  const depth = 0.8;
  const storey = 0.42;
  b.box([width, storey * 3, depth], [0, (storey * 3) / 2, 0], "white", { r: 0.04 });
  b.box([width + 0.06, 0.06, depth + 0.06], [0, storey * 3 + 0.03, 0], "white", { r: 0.02 });
  // Windows on the two faces the camera sees.
  for (let level = 1; level < 3; level++) {
    const y = storey * level + storey * 0.52;
    for (const i of [-1, 0, 1]) {
      b.box([0.16, 0.18, 0.02], [i * 0.27, y, depth / 2 + 0.006], "frost", { bare: true, r: 0.02 });
      b.box([0.02, 0.18, 0.15], [width / 2 + 0.006, y, i * 0.24], "frost", { bare: true, r: 0.02 });
    }
  }
  b.box([0.2, 0.28, 0.02], [0.18, 0.14, depth / 2 + 0.008], "ink", { bare: true, r: 0.02 });
  b.box([0.22, 0.2, 0.02], [-0.18, 0.2, depth / 2 + 0.006], "frost", { bare: true, r: 0.02 });
  b.box([0.78, 0.035, 0.18], [0, 0.34, depth / 2 + 0.09], "frost", { r: 0.015, turn: [0.28, 0, 0] });
  // The refrigeration unit on the roof: what Brévane comes for.
  b.box([0.3, 0.16, 0.22], [0.12, storey * 3 + 0.14, -0.08], "steel", { r: 0.03 });
  b.ring(0.065, 0.012, [0.12, storey * 3 + 0.14, 0.035], "slate");
  return bake(b.group);
}

/** The snowflake of the logo, as segments in a 100 by 100 square: six arrows pointing at an empty centre. */
const SNOWFLAKE = "M50 5L50 38M61.49 17.36L50 27L38.51 17.36M88.97 27.5L60.39 44M84.01 43.63L69.92 38.5L72.52 23.73M88.97 72.5L60.39 56M72.52 76.27L69.92 61.5L84.01 56.37M50 95L50 62M38.51 82.64L50 73L61.49 82.64M11.03 72.5L39.61 56M15.99 56.37L30.08 61.5L27.48 76.27M11.03 27.5L39.61 44M27.48 23.73L30.08 38.5L15.99 43.63";

function snowflakeSegments(): [number, number, number, number][] {
  const segments: [number, number, number, number][] = [];
  for (const line of SNOWFLAKE.split("M").filter(Boolean)) {
    const points = line.split("L").map((pair) => pair.split(" ").map(Number) as [number, number]);
    for (let i = 1; i < points.length; i++) segments.push([...points[i - 1]!, ...points[i]!]);
  }
  return segments;
}

/** A branch's depot: a low, wide warehouse with the snowflake flat on its roof. About two units wide. */
export function makeDepot(palette: Palette): Group {
  const b = new Builder(palette);
  const width = 2;
  const depth = 1.2;
  const height = 0.4;
  b.box([width, height, depth], [0, height / 2, 0], "white", { r: 0.04 });
  b.box([width + 0.05, 0.05, depth + 0.05], [0, height + 0.025, 0], "white", { r: 0.02 });
  for (const i of [-1, 0, 1]) b.box([0.42, 0.28, 0.02], [i * 0.6, 0.15, depth / 2 + 0.006], "frost", { bare: true, r: 0.02 });
  b.box([0.02, 0.26, 0.5], [width / 2 + 0.006, 0.14, 0], "frost", { bare: true, r: 0.02 });
  const size = 0.95 / 100;
  for (const [x1, y1, x2, y2] of snowflakeSegments()) {
    const length = Math.hypot(x2 - x1, y2 - y1) * size;
    const angle = Math.atan2(y2 - y1, x2 - x1);
    b.box([length + 0.045, 0.012, 0.045], [((x1 + x2) / 2 - 50) * size, height + 0.056, ((y1 + y2) / 2 - 50) * size], "accent", { bare: true, r: 0.02, turn: [0, -angle, 0] });
  }
  return bake(b.group);
}
