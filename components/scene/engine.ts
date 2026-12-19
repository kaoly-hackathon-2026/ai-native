import {
  BackSide, BufferGeometry, CanvasTexture, CircleGeometry, Color, CylinderGeometry, DirectionalLight, DoubleSide, Float32BufferAttribute, Group, HemisphereLight, InstancedMesh,
  Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, NotEqualStencilFunc, Object3D, OrthographicCamera, PlaneGeometry, Quaternion, ReplaceStencilOp, RingGeometry,
  Scene, ShaderMaterial, SRGBColorSpace, BoxGeometry, Vector3, WebGLRenderer, type Material,
} from "three";
import {
  blockHeight, cameraFor, cityBlocks, growth, LIFTED, liftedSpot, liftedTop, lengths, makeLocal, PARKED_HEADING, pixelOf, placeVans, sceneCentre, SIZE, type Camera, type Local, type Point, type SceneFrame, type SceneStop,
  type SceneView, type Tone,
} from "./geo";
import { makeBuilding, makeDepot, makeVan, scenePalette } from "./models";
import { ribbonGeometry, ribbonMaterial } from "./ribbon";

export interface DrawnVan {
  id: string;
  label?: string;
  /** The top of the van, in CSS pixels. */
  x: number;
  y: number;
}

/** Pins HTML to the table: a point, or the top of a stop (its building's roof when it is lifted). In CSS pixels. */
export interface Pins {
  point: (p: Point, upPixels?: number) => [number, number];
  stop: (id: string) => [number, number] | null;
}

export interface EngineInput {
  canvas: HTMLCanvasElement;
  streets: Point[][];
  depots: Point[];
  stops: SceneStop[];
  /** The latest moving things and view, read on every drawn image. */
  read: () => { frame: SceneFrame; view: SceneView; animated: boolean };
  onDraw: (camera: Camera, width: number, height: number, local: (p: Point) => Local, bubble: DrawnVan | null, vans: [number, number][], pins: Pins) => void;
  onReady: () => void;
}

export interface Engine {
  /** Something changed: draw again. */
  invalidate: () => void;
  setStops: (stops: SceneStop[]) => void;
  setView: (view: SceneView) => void;
  setVisible: (visible: boolean) => void;
  pick: (x: number, y: number) => string | null;
  dispose: () => void;
}

const GLIDE = 1200;
const LOOK = new Vector3(1, Math.tan(Math.asin(Math.tan(Math.PI / 6))) * Math.SQRT2, 1).normalize();
const DISTANCE = 60_000;
/** A device that draws clearly under 30 images a second for two seconds gets fewer pixels. Phones saving their battery hold 30: they keep theirs. */
const SLOW = { frame: 1 / 27, window: 2, ratio: 0.75 };

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/** A soft round spot, white with its alpha: tinted by its material for shadows and halos. */
function softSpot(stops: [number, number][]): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const pen = canvas.getContext("2d");
  if (pen) {
    const fade = pen.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [at, alpha] of stops) fade.addColorStop(at, `rgba(255,255,255,${alpha})`);
    pen.fillStyle = fade;
    pen.fillRect(0, 0, 128, 128);
  }
  return new CanvasTexture(canvas);
}

/** A flat shape lying on the ground. */
const lying = <T extends BufferGeometry>(geometry: T) => geometry.rotateX(-Math.PI / 2);

/** A check drawn flat on a puck's top, upright for the viewer. */
function checkGeometry(): BufferGeometry {
  // Screen right and screen up, on the ground.
  const right = [Math.SQRT1_2, -Math.SQRT1_2];
  const up = [-Math.SQRT1_2, -Math.SQRT1_2];
  const at = (u: number, v: number) => [u * right[0]! + v * 1.5 * up[0]!, u * right[1]! + v * 1.5 * up[1]!] as const;
  const position: number[] = [];
  const stroke = (a: [number, number], b: [number, number], width: number) => {
    const [ax, az] = at(...a);
    const [bx, bz] = at(...b);
    const length = Math.hypot(bx - ax, bz - az);
    const [nx, nz] = [(-(bz - az) / length) * width, ((bx - ax) / length) * width];
    const [ex, ez] = [((bx - ax) / length) * width, ((bz - az) / length) * width];
    const p = [[ax - nx - ex, az - nz - ez], [ax + nx - ex, az + nz - ez], [bx + nx + ex, bz + nz + ez], [bx - nx + ex, bz - nz + ez]];
    for (const i of [0, 1, 2, 0, 2, 3]) position.push(p[i]![0]!, 0, p[i]![1]!);
  };
  stroke([-0.42, 0.04], [-0.12, -0.22], 0.12);
  stroke([-0.12, -0.22], [0.44, 0.3], 0.12);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(position, 3));
  return geometry;
}

export function startEngine(input: EngineInput): Engine {
  const { canvas } = input;
  const style = getComputedStyle(document.documentElement);
  const token = (name: string) => style.getPropertyValue(`--color-${name}`).trim() || "#0b1418";
  const colour = (name: string) => new Color(token(name));
  const lite = document.documentElement.classList.contains("lite");

  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: !lite, stencil: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lite ? 1.25 : 2));
  renderer.setClearColor(0x000000, 0);
  // Asking the graphics card for its compilation notes makes the film wait: only useful while developing.
  renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production";

  const centre = sceneCentre(input.depots, input.stops);
  const local = makeLocal(centre);
  const world = (p: Local, up = 0) => new Vector3(p[0], up, -p[1]);

  const scene = new Scene();
  scene.add(new HemisphereLight(0xffffff, colour("line"), 2.3));
  const sun = new DirectionalLight(0xffffff, 1.35);
  sun.position.set(-1.2, 2.2, -0.2);
  scene.add(sun);
  const camera = new OrthographicCamera(-1, 1, 1, -1, 1, DISTANCE * 3);

  const snow = colour("surface");
  const live = colour("live");
  /** A tone laid over Snow, mixed as the page mixes colours: opaque, so overlaps never darken. */
  const mixOnSnow = (c: Color, share: number) => {
    const [a, b] = [snow.getStyle(SRGBColorSpace), c.getStyle(SRGBColorSpace)].map((css) => new Color(css).getRGB({ r: 0, g: 0, b: 0 }, SRGBColorSpace));
    return new Color().setRGB(a!.r + (b!.r - a!.r) * share, a!.g + (b!.g - a!.g) * share, a!.b + (b!.b - a!.b) * share, SRGBColorSpace);
  };
  const tones: Record<Tone, Color> = { plain: new Color(0xffffff), live, kept: colour("kept"), lost: colour("lost"), wait: colour("wait") };

  // ---------- The ground: Snow, and a very pale dot grid that gives the scale ----------
  const groundMaterial = new ShaderMaterial({
    uniforms: { uColor: { value: snow }, uDot: { value: mixOnSnow(colour("muted"), 0.2) }, uPixel: { value: 1 } },
    vertexShader: /* glsl */ `varying vec2 vWorld; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform vec3 uDot; uniform float uPixel; varying vec2 vWorld;
      float dotAt(float spacing) { vec2 q = mod(vWorld + spacing * 0.5, spacing) - spacing * 0.5; return 1.0 - smoothstep(0.6, 1.3, length(q) / uPixel); }
      void main() {
        float level = log2(uPixel * 34.0);
        float small = exp2(floor(level));
        float a = max(dotAt(small * 2.0), dotAt(small) * (1.0 - fract(level)));
        gl_FragColor = vec4(mix(uColor, uDot, a), 1.0);
        #include <colorspace_fragment>
      }`,
    depthWrite: false,
    depthTest: false,
  });
  const ground = new Mesh(lying(new PlaneGeometry(1, 1)), groundMaterial);
  ground.renderOrder = 0;
  scene.add(ground);

  // ---------- Streets: the quiet skeleton ----------
  const streetGeometry = ribbonGeometry(input.streets.map((path) => path.map(local)));
  const streetEdge = new Mesh(streetGeometry, ribbonMaterial({ done: mixOnSnow(colour("line"), 1).lerp(colour("muted"), 0.08) }));
  const streetCore = new Mesh(streetGeometry, ribbonMaterial({ done: new Color(0xffffff) }));
  streetEdge.renderOrder = 1;
  streetCore.renderOrder = 2;
  scene.add(streetEdge, streetCore);

  // ---------- City blocks: they rise as the camera comes close ----------
  const blockList = cityBlocks(input.streets.map((path) => path.map(local)), input.stops.map((s) => local(s.at)));
  const blocks = new InstancedMesh(new BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new MeshLambertMaterial({ color: 0xffffff }), Math.max(blockList.length, 1));
  blockList.forEach((block, i) => {
    const turn = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI - (block.heading * Math.PI) / 180);
    blocks.setMatrixAt(i, new Matrix4().compose(world(block.at), turn, new Vector3(block.size[1], block.size[2], block.size[0])));
  });
  blocks.count = blockList.length;
  blocks.renderOrder = 9;
  scene.add(blocks);

  // ---------- Soft spots: shadows and halos ----------
  const shadowTexture = softSpot([[0, 0.5], [0.45, 0.22], [1, 0]]);
  const haloTexture = softSpot([[0, 0.75], [0.35, 0.45], [1, 0]]);
  const shadowMaterial = new MeshBasicMaterial({ map: shadowTexture, color: new Color("#28536b"), transparent: true, depthWrite: false, opacity: 0.55 });
  const haloMaterial = new MeshBasicMaterial({ map: haloTexture, color: tones.lost, transparent: true, depthWrite: false, opacity: 0.5 });
  const spot = lying(new PlaneGeometry(1, 1));

  // ---------- Stops: pucks ----------
  const capacity = Math.max(input.stops.length, 1) + 64;
  let stops: SceneStop[] = [];
  /** Where each stop stands on the table, and its place in the list: worked out once, read on every image. */
  let spots: Local[] = [];
  let stopAt = new Map<string, number>();
  const keepStops = (next: SceneStop[]) => {
    stops = next.slice(0, capacity);
    spots = stops.map((stop) => local(stop.at));
    stopAt = new Map(stops.map((stop, i) => [stop.id, i]));
  };
  keepStops(input.stops);
  const unit = new CylinderGeometry(1, 1, 0.5, 36).translate(0, 0.25, 0);
  const contourMaterial = new MeshBasicMaterial({ color: token("ink"), side: BackSide });
  contourMaterial.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed += normalize(normal) * 0.09;");
  };
  const flat = (geometry: BufferGeometry, material: Material, order: number) => {
    const mesh = new InstancedMesh(geometry, material, capacity);
    mesh.renderOrder = order;
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  };
  const puckShadows = flat(spot, shadowMaterial, 5);
  const halos = flat(spot, haloMaterial, 4);
  const bodies = flat(unit, new MeshLambertMaterial({ color: 0xffffff }), 10);
  const contours = flat(unit, contourMaterial, 10);
  const tops = flat(lying(new CircleGeometry(0.97, 36)).translate(0, 0.505, 0), new MeshBasicMaterial({ color: 0xffffff }), 11);
  const checks = flat(checkGeometry().translate(0, 0.51, 0), new MeshBasicMaterial({ color: 0xffffff, side: DoubleSide }), 12);
  const hollows = flat(lying(new CircleGeometry(0.42, 28)).translate(0, 0.51, 0), new MeshBasicMaterial({ color: 0xffffff }), 12);
  const pulseMaterial = new MeshBasicMaterial({ color: live, transparent: true, depthWrite: false, side: DoubleSide });
  const pulses = flat(lying(new RingGeometry(0.86, 1, 48)), pulseMaterial, 6);

  // ---------- Models ----------
  const palette = scenePalette(token, 0.03);
  const vanModel = makeVan(palette);
  const buildingModel = makeBuilding(palette);
  const depotModel = makeDepot(palette);

  const depots = input.depots.map((p) => {
    const group = depotModel.clone();
    const shadow = new Mesh(spot, shadowMaterial);
    shadow.renderOrder = 5;
    scene.add(group, shadow);
    return { at: local(p), group, shadow };
  });

  const vans = new Map<string, { group: Group; shadow: Mesh; at: Local; heading: number; seen: number }>();
  const buildings = new Map<string, { group: Group; born: number; gone: number | null }>();

  // ---------- Routes ----------
  const routes = new Map<string, { path: Point[]; main: boolean; geometry: BufferGeometry; points: Local[]; along: number[]; total: number; meshes: Mesh[]; seen: number }>();
  const routeShadow = () => {
    const material = ribbonMaterial({ done: new Color("#28536b"), opacity: 0.2, soft: 0.6, transparent: true });
    Object.assign(material, { stencilWrite: true, stencilRef: 1, stencilFunc: NotEqualStencilFunc, stencilZPass: ReplaceStencilOp });
    return material;
  };
  const head = new Mesh(lying(new CircleGeometry(1, 36)), new MeshBasicMaterial({ color: live.clone().lerp(new Color(0xffffff), 0.32), transparent: true, depthWrite: false }));
  const headRing = new Mesh(lying(new RingGeometry(0.82, 1, 36)), new MeshBasicMaterial({ color: live, transparent: true, depthWrite: false }));
  head.renderOrder = 8;
  headRing.renderOrder = 8;
  scene.add(head, headRing);

  function routeFor(id: string, path: Point[], main: boolean, now: number) {
    const known = routes.get(id);
    if (known && known.path === path && known.main === main) {
      known.seen = now;
      return known;
    }
    if (known) dropRoute(id);
    const points = path.map(local);
    const geometry = ribbonGeometry([points]);
    const along = lengths(points);
    const total = along.at(-1) ?? 0;
    const meshes = main
      ? [new Mesh(geometry, routeShadow()), new Mesh(geometry, ribbonMaterial({ done: live, ahead: mixOnSnow(live, 0.36), chevrons: true, transparent: true }))]
      : [new Mesh(geometry, ribbonMaterial({ done: mixOnSnow(live, 0.25) }))];
    meshes.forEach((mesh, i) => {
      mesh.renderOrder = main ? 6 + i : 3;
      mesh.frustumCulled = false;
      if (main && i === 1) (mesh.material as ShaderMaterial).depthTest = true;
      scene.add(mesh);
    });
    const route = { path, main, geometry, points, along, total, meshes, seen: now };
    routes.set(id, route);
    return route;
  }
  function dropRoute(id: string) {
    const route = routes.get(id);
    if (!route) return;
    for (const mesh of route.meshes) {
      scene.remove(mesh);
      (mesh.material as Material).dispose();
    }
    route.geometry.dispose();
    routes.delete(id);
  }

  // What only appears later in the film is prepared now, so that its first image is not late.
  const later = new Group();
  const laterRoute = new Mesh(spot, ribbonMaterial({ done: live, transparent: true }));
  later.add(buildingModel, laterRoute);
  renderer.compile(later, camera, scene);

  // ---------- Camera ----------
  let width = 1;
  let height = 1;
  let view: SceneView = input.read().view;
  let current: Camera | null = null;
  let glide: { from: Camera; start: number } | null = null;
  const vanPlaces = new Map<string, Local>();

  const targetOf = (v: SceneView): Camera => cameraFor(v, local, vanPlaces, width, height, current ?? undefined);

  function cameraAt(now: number): Camera {
    const target = targetOf(view);
    if (!current || !glide) return target;
    const t = Math.min((now - glide.start) / GLIDE, 1);
    if (t >= 1) {
      glide = null;
      return target;
    }
    const k = ease(t);
    const { from } = glide;
    const far = Math.hypot(target.east - from.east, target.north - from.north) / (Math.max(from.scale, target.scale) * Math.min(width, height));
    const lift = far > 0.7 ? Math.log(far / 0.7) * Math.sin(Math.PI * k) : 0;
    return {
      east: from.east + (target.east - from.east) * k,
      north: from.north + (target.north - from.north) * k,
      scale: Math.exp(Math.log(from.scale) + (Math.log(target.scale) - Math.log(from.scale)) * k + lift),
    };
  }

  function placeCamera(c: Camera) {
    const target = world([c.east, c.north]);
    camera.position.copy(target).addScaledVector(LOOK, DISTANCE);
    camera.lookAt(target);
    camera.left = (-width / 2) * c.scale;
    camera.right = (width / 2) * c.scale;
    camera.top = (height / 2) * c.scale;
    camera.bottom = (-height / 2) * c.scale;
    camera.updateProjectionMatrix();
    ground.position.set(target.x, 0, target.z);
    const span = Math.max(width, height) * c.scale * 4;
    ground.scale.set(span, 1, span);
    groundMaterial.uniforms.uPixel!.value = c.scale;
    const rise = blockHeight(c.scale);
    blocks.visible = rise > 0;
    blocks.scale.set(1, Math.max(rise, 0.001), 1);
  }

  // ---------- Drawing ----------
  const matrix = new Matrix4();
  const position = new Vector3();
  const size3 = new Vector3();
  const quaternion = new Quaternion();
  const hidden = new Matrix4().makeScale(0, 0, 0);
  const put = (mesh: InstancedMesh, i: number, x: number, y: number, z: number, s: number, sy = s) => {
    matrix.compose(position.set(x, y, z), quaternion, size3.set(s, sy, s));
    mesh.setMatrixAt(i, matrix);
  };

  let ready = false;
  let visible = true;
  let running = false;
  let gone = false;
  let last = performance.now();
  let drawnSize: [number, number] = [0, 0];
  let ratio = renderer.getPixelRatio();
  const speed = { time: 0, frames: 0 };
  const pulseOne = new Object3D();

  function draw(now: number) {
    const step = Math.min((now - last) / 1000, 0.1);
    const { frame, animated } = input.read();
    width = Math.max(canvas.clientWidth, 1);
    height = Math.max(canvas.clientHeight, 1);
    if (width !== drawnSize[0] || height !== drawnSize[1]) {
      drawnSize = [width, height];
      renderer.setSize(width, height, false);
    }

    // Vans first: a followed van moves the camera.
    const vanLength = current ? SIZE.van * growth(current.scale, width, height) * current.scale : SIZE.van;
    for (const [id, at] of placeVans(frame.vans, depots.map((d) => d.at), local, vanLength)) vanPlaces.set(id, at);

    const cam = cameraAt(now);
    current = cam;
    placeCamera(cam);
    const g = growth(cam.scale, width, height);
    const px = cam.scale;
    const puckRadius = (SIZE.puck / 2) * g * px;

    // Streets and routes keep their width in pixels.
    (streetCore.material as ShaderMaterial).uniforms.uHalf!.value = (SIZE.street / 2) * g ** 0.6 * px;
    (streetEdge.material as ShaderMaterial).uniforms.uHalf!.value = (SIZE.street / 2 + 0.9) * g ** 0.6 * px;

    let mainHead: { at: Local; half: number } | null = null;
    for (const route of frame.routes) {
      if (route.path.length < 2) continue;
      const drawn = routeFor(route.id, route.path, Boolean(route.main), now);
      const half = ((route.main ? SIZE.route : SIZE.otherRoute) / 2) * g ** 0.7 * px;
      const done = (route.done ?? 1) * drawn.total;
      drawn.meshes.forEach((mesh, i) => {
        const u = (mesh.material as ShaderMaterial).uniforms;
        u.uHalf!.value = drawn.main && i === 0 ? half * 1.5 : half;
        u.uDone!.value = drawn.main && i === 0 ? 1e9 : done;
        u.uTime!.value = (now / 1000) * half * 2.2;
        u.uLift!.value = drawn.main ? (i === 0 ? 0 : 3 * px) : 0;
        if (drawn.main && i === 0) u.uShift!.value.set(1.5 * px, 1.5 * px);
      });
      if (drawn.main && (route.done ?? 1) > 0 && (route.done ?? 1) < 1) {
        const { points, along } = drawn;
        const next = Math.max(along.findIndex((d) => d >= done), 1);
        const a = points[next - 1]!;
        const b = points[next]!;
        const span = along[next]! - along[next - 1]!;
        const t = span > 0 ? (done - along[next - 1]!) / span : 0;
        mainHead = { at: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], half };
      }
    }
    for (const [id, route] of routes) if (route.seen !== now) dropRoute(id);
    head.visible = headRing.visible = mainHead !== null;
    if (mainHead) {
      head.position.copy(world(mainHead.at, 3 * px + 0.01));
      head.scale.setScalar(mainHead.half * 1.15);
      headRing.position.copy(head.position);
      headRing.scale.setScalar(mainHead.half * 1.15);
    }

    // Pucks.
    const toneOf = (stop: SceneStop) => frame.stops?.[stop.id] ?? stop.tone;
    let pulsing = false;
    stops.forEach((stop, i) => {
      const lifted = Boolean(stop.lifted);
      const [e, n] = lifted ? liftedSpot(spots[i]!, puckRadius) : spots[i]!;
      const tone = toneOf(stop);
      const r = puckRadius * (lifted ? LIFTED.plinth : 1);
      put(bodies, i, e, 0, -n, r);
      put(contours, i, e, 0, -n, r);
      put(tops, i, e, 0, -n, r);
      tops.setColorAt(i, tones[tone]);
      put(puckShadows, i, e + r * 0.45, 0.02, -n + r * 0.15, r * 3.1);
      if (tone === "lost") put(halos, i, e, 0.01, -n, r * 6.4);
      else halos.setMatrixAt(i, hidden);
      if (tone === "kept" && !lifted) put(checks, i, e, 0, -n, r);
      else checks.setMatrixAt(i, hidden);
      if (tone === "wait" && !lifted) put(hollows, i, e, 0, -n, r);
      else hollows.setMatrixAt(i, hidden);
      if (tone === "live") {
        pulsing = true;
        const phase = (now / 1000) % 1;
        pulseOne.position.set(e, 0.03, -n);
        pulseOne.scale.setScalar(r * (1.15 + phase * 1.9));
        pulseOne.updateMatrix();
        pulses.setMatrixAt(i, pulseOne.matrix);
        pulseMaterial.opacity = 0.7 * (1 - phase);
      } else pulses.setMatrixAt(i, hidden);
    });
    for (const mesh of [bodies, contours, tops, puckShadows, halos, checks, hollows, pulses]) {
      mesh.count = stops.length;
      mesh.instanceMatrix.needsUpdate = true;
    }
    if (tops.instanceColor) tops.instanceColor.needsUpdate = true;

    // Buildings rise from the stops in focus.
    let rising = false;
    for (const stop of stops) {
      if (!stop.lifted) continue;
      if (!buildings.has(stop.id)) {
        const group = buildingModel.clone();
        scene.add(group);
        buildings.set(stop.id, { group, born: now, gone: null });
      }
    }
    for (const [id, building] of buildings) {
      const i = stopAt.get(id);
      const stop = i === undefined ? undefined : stops[i];
      if (!stop?.lifted && building.gone === null) building.gone = now;
      const grown = Math.min((now - building.born) / 700, 1);
      const shrink = building.gone === null ? 1 : 1 - Math.min((now - building.gone) / 400, 1);
      const k = (1 - (1 - grown) ** 3) * shrink;
      if (grown < 1 || building.gone !== null) rising = true;
      if (!stop || i === undefined || shrink <= 0) {
        scene.remove(building.group);
        buildings.delete(id);
        continue;
      }
      const [e, n] = liftedSpot(spots[i]!, puckRadius);
      const size = puckRadius * LIFTED.building;
      building.group.position.set(e, puckRadius * LIFTED.plinth * 0.5, -n);
      building.group.scale.set(size, size * Math.max(k, 0.001), size);
    }

    // Depots.
    const depotSize = (SIZE.depot / 2) * g * px;
    for (const depot of depots) {
      depot.group.position.copy(world(depot.at));
      depot.group.scale.setScalar(depotSize);
      depot.shadow.position.copy(world([depot.at[0] + depotSize * 0.5, depot.at[1] - depotSize * 0.1], 0.02));
      depot.shadow.scale.set(depotSize * 3.4, 1, depotSize * 2.6);
    }

    // Vans: they turn smoothly and never slide sideways.
    let bubble: DrawnVan | null = null;
    const marks: [number, number][] = [];
    let moving = false;
    const smooth = 1 - Math.exp(-step * 10);
    for (const van of frame.vans) {
      const goal = vanPlaces.get(van.id)!;
      let drawn = vans.get(van.id);
      const goalHeading = van.parked ? PARKED_HEADING : van.heading;
      if (!drawn) {
        const group = vanModel.clone();
        const shadow = new Mesh(spot, shadowMaterial);
        shadow.renderOrder = 5;
        scene.add(group, shadow);
        drawn = { group, shadow, at: goal, heading: goalHeading, seen: now };
        vans.set(van.id, drawn);
      }
      drawn.seen = now;
      const length = SIZE.van * g * px * (van.followed ? 1.3 : 1);
      const gap = Math.hypot(goal[0] - drawn.at[0], goal[1] - drawn.at[1]);
      if (gap > length * 4 || gap < length * 0.002) drawn.at = goal;
      else {
        drawn.at = [drawn.at[0] + (goal[0] - drawn.at[0]) * smooth, drawn.at[1] + (goal[1] - drawn.at[1]) * smooth];
        moving = true;
      }
      const turn = ((((goalHeading - drawn.heading + 540) % 360) + 360) % 360) - 180;
      if (Math.abs(turn) > 0.5) moving = true;
      drawn.heading += turn * smooth;
      drawn.group.position.copy(world(drawn.at));
      drawn.group.rotation.y = Math.PI - (drawn.heading * Math.PI) / 180;
      drawn.group.scale.setScalar(length);
      drawn.shadow.position.copy(world([drawn.at[0] + length * 0.18, drawn.at[1] - length * 0.05], 0.02));
      drawn.shadow.scale.setScalar(length * 1.7);
      marks.push(pixelOf(cam, width, height, drawn.at[0], drawn.at[1]));
      if (van.followed && van.label) {
        const [x, y] = pixelOf(cam, width, height, drawn.at[0], drawn.at[1], length * 0.62);
        bubble = { id: van.id, label: van.label, x, y };
      }
    }
    for (const [id, van] of vans) {
      if (van.seen === now) continue;
      scene.remove(van.group, van.shadow);
      vans.delete(id);
    }

    renderer.render(scene, camera);
    const pins: Pins = {
      point: (p, up = 0) => {
        const [e, n] = local(p);
        return pixelOf(cam, width, height, e, n, up * px);
      },
      stop: (id) => {
        const i = stopAt.get(id);
        if (i === undefined) return null;
        const stop = stops[i]!;
        const r = puckRadius * (stop.lifted ? LIFTED.plinth : 1);
        const [e, n] = stop.lifted ? liftedSpot(spots[i]!, puckRadius) : spots[i]!;
        return pixelOf(cam, width, height, e, n, stop.lifted ? liftedTop(puckRadius) : r * 0.5);
      },
    };
    input.onDraw(cam, width, height, local, bubble, marks, pins);
    if (!ready) {
      ready = true;
      input.onReady();
    }
    return animated || glide !== null || pulsing || mainHead !== null || rising || moving || [...routes.values()].some((r) => r.main);
  }

  let next = 0;
  function tick(now: number) {
    const step = (now - last) / 1000;
    const again = draw(now);
    last = now;
    if (again && step < 1) {
      speed.time += step;
      speed.frames += 1;
      if (speed.time >= SLOW.window) {
        // A slow device draws fewer pixels: the film never stops half way for a still page.
        if (speed.time / speed.frames > SLOW.frame && ratio > SLOW.ratio) {
          ratio = Math.max(SLOW.ratio, ratio - 0.5);
          renderer.setPixelRatio(ratio);
          drawnSize = [0, 0];
        }
        speed.time = speed.frames = 0;
      }
    }
    if (again && visible) next = requestAnimationFrame(tick);
    else running = false;
  }

  function invalidate() {
    if (running || !visible || gone) return;
    running = true;
    last = performance.now();
    next = requestAnimationFrame(tick);
  }

  invalidate();

  return {
    invalidate,
    setStops(next) {
      keepStops(next);
      invalidate();
    },
    setView(next) {
      if (JSON.stringify(next) === JSON.stringify(view)) return;
      view = next;
      if (current) glide = { from: current, start: performance.now() };
      invalidate();
    },
    setVisible(next) {
      visible = next;
      if (visible) invalidate();
    },
    pick(x, y) {
      if (!current) return null;
      let best: string | null = null;
      let distance = 24;
      for (const [i, stop] of stops.entries()) {
        const [e, n] = spots[i]!;
        const [sx, sy] = pixelOf(current, width, height, e, n);
        const d = Math.hypot(sx - x, sy - y);
        if (d < distance) [best, distance] = [stop.id, d];
      }
      return best;
    },
    dispose() {
      gone = true;
      cancelAnimationFrame(next);
      for (const id of [...routes.keys()]) dropRoute(id);
      scene.traverse((object) => {
        if (object instanceof Mesh) {
          (object.geometry as BufferGeometry).dispose();
          const material = object.material as Material | Material[];
          for (const m of Array.isArray(material) ? material : [material]) m.dispose();
        }
      });
      laterRoute.material.dispose();
      shadowTexture.dispose();
      haloTexture.dispose();
      renderer.dispose();
      // Browsers keep few graphics contexts: give this one back as soon as its canvas has left the page.
      setTimeout(() => {
        if (!canvas.isConnected) renderer.forceContextLoss();
      });
    },
  };
}
