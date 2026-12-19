import { BackSide, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, TorusGeometry, Vector3, type BufferGeometry, type Material } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/** Where a fact is pinned on a machine: its door, its technical part, its nameplate, its feet. */
export type AnchorName = "front" | "tech" | "plate" | "base";

export interface MachineModel {
  group: Group;
  anchors: Record<AnchorName, Vector3>;
}

type V3 = [number, number, number];

/** Thickness of the drawn contour, in metres of machine. */
const CONTOUR = 0.011;

/**
 * The look of every machine: smooth white volumes, shaded in frost, with a thin ink contour as if drawn by hand.
 * Colours are the brand's, read once from the page so the models follow the tokens.
 */
export function makePalette(token: (name: string) => string) {
  const flat = (color: string) => new MeshLambertMaterial({ color });
  const contour = new MeshBasicMaterial({ color: token("ink"), side: BackSide });
  // The contour is the same shape, pushed out along its normals and seen from behind.
  contour.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>\ntransformed += normalize(normal) * ${CONTOUR.toFixed(4)};`);
  };
  return {
    white: flat("#ffffff"),
    snow: flat(token("surface")),
    frost: flat(token("line")),
    steel: flat("#c3d2da"),
    slate: flat(token("muted")),
    ink: flat("#1b262c"),
    accent: new MeshLambertMaterial({ color: token("accent"), emissive: token("accent"), emissiveIntensity: 0.35 }),
    glass: new MeshLambertMaterial({ color: "#cfe6f2", transparent: true, opacity: 0.38, side: DoubleSide, depthWrite: false }),
    ice: new MeshLambertMaterial({ color: "#eaf6fc", transparent: true, opacity: 0.8 }),
    coral: flat(token("glow-low")),
    yellow: flat(token("glow-mid")),
    green: flat(token("glow-high")),
    contour,
  };
}

export type Palette = ReturnType<typeof makePalette>;
type Paint = Exclude<keyof Palette, "contour">;

interface Options {
  /** Corner radius of a box. */
  r?: number;
  /** Turn, in radians, around x, y and z. */
  turn?: V3;
  /** Small details carry no contour: handles of light, slats, seams. */
  bare?: boolean;
  /** Add to this group instead of the machine itself: a door, a hood. */
  into?: Group;
}

/**
 * One mesh per material: a machine or a van is a handful of draw calls, not a hundred.
 * See-through parts stay apart, so that they are still drawn from the back to the front.
 */
export function bake(group: Group): Group {
  group.updateMatrixWorld(true);
  const baked = new Group();
  const byMaterial = new Map<Material, BufferGeometry[]>();
  group.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    if ((object.material as Material).transparent) {
      const apart = new Mesh(object.geometry, object.material);
      apart.renderOrder = object.renderOrder;
      object.matrixWorld.decompose(apart.position, apart.quaternion, apart.scale);
      baked.add(apart);
      return;
    }
    const geometry = (object.geometry as BufferGeometry).clone().applyMatrix4(object.matrixWorld);
    const flat = geometry.index ? geometry.toNonIndexed() : geometry;
    for (const name of Object.keys(flat.attributes)) if (!["position", "normal"].includes(name)) flat.deleteAttribute(name);
    const list = byMaterial.get(object.material as Material) ?? [];
    list.push(flat);
    byMaterial.set(object.material as Material, list);
  });
  for (const [material, geometries] of byMaterial) {
    const merged = mergeGeometries(geometries, false);
    if (merged) baked.add(new Mesh(merged, material));
  }
  return baked;
}

/** A few simple shapes, enough to draw a professional kitchen. Positions are the shapes' centres, in metres, y up, front towards +z. */
export class Builder {
  readonly group = new Group();
  readonly anchors: Partial<Record<AnchorName, Vector3>> = {};

  constructor(private readonly palette: Palette) {}

  private add(mesh: Mesh, at: V3, { turn, bare, into }: Options) {
    mesh.position.set(...at);
    if (turn) mesh.rotation.set(...turn);
    const transparent = (mesh.material as Material).transparent;
    if (!bare && !transparent) mesh.add(new Mesh(mesh.geometry, this.palette.contour));
    if (transparent) mesh.renderOrder = 2;
    (into ?? this.group).add(mesh);
    return mesh;
  }

  box(size: V3, at: V3, paint: Paint, options: Options = {}) {
    const radius = Math.min(options.r ?? 0.02, Math.min(...size) / 2 - 0.001);
    return this.add(new Mesh(new RoundedBoxGeometry(size[0], size[1], size[2], 3, Math.max(radius, 0.002)), this.palette[paint]), at, options);
  }

  /** A cylinder standing along y, or lying along x or z. */
  rod(radius: number, length: number, at: V3, paint: Paint, axis: "x" | "y" | "z" = "y", options: Options = {}) {
    const turn: V3 = axis === "x" ? [0, 0, Math.PI / 2] : axis === "z" ? [Math.PI / 2, 0, 0] : [0, 0, 0];
    return this.add(new Mesh(new CylinderGeometry(radius, radius, length, 28), this.palette[paint]), at, { ...options, turn: options.turn ?? turn });
  }

  /** A ring facing the front: a fan guard, a burner, a porthole. */
  ring(radius: number, tube: number, at: V3, paint: Paint, options: Options = {}) {
    return this.add(new Mesh(new TorusGeometry(radius, tube, 10, 40), this.palette[paint]), at, { bare: true, ...options });
  }

  /** Four feet under a footprint. */
  feet(width: number, depth: number, height: number, paint: Paint = "ink", radius = 0.028) {
    for (const x of [-1, 1]) for (const z of [-1, 1]) this.rod(radius, height, [x * (width / 2 - 0.07), height / 2, z * (depth / 2 - 0.07)], paint);
  }

  /** Horizontal slats of a grille, on the front face at depth z. */
  slats(count: number, width: number, top: number, gap: number, z: number, x = 0, paint: Paint = "slate") {
    for (let i = 0; i < count; i++) this.box([width, 0.012, 0.012], [x, top - i * gap, z], paint, { bare: true, r: 0.005 });
  }

  pin(name: AnchorName, at: V3) {
    this.anchors[name] = new Vector3(...at);
  }

  done(): MachineModel {
    const { front, tech, plate, base } = this.anchors;
    if (!front || !tech || !plate || !base) throw new Error("A machine model needs its four anchors");
    return { group: bake(this.group), anchors: { front, tech, plate, base } };
  }
}
