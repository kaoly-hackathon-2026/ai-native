import type { CustomLayerInterface, Map as MapLibreMap } from "maplibre-gl";
import { MercatorCoordinate } from "maplibre-gl";
import { AmbientLight, Camera, CircleGeometry, Color, DirectionalLight, type Group, Matrix4, Mesh, MeshBasicMaterial, Scene, WebGLRenderer } from "three";
import type { ReplayVisit } from "@/lib/replay/day";
import { vanAt, type Point, type Van } from "@/lib/replay/timeline";
import type { ReplayClock } from "./clock";
import type { StopLook } from "./map-props";
import { makeVanModel } from "./van-model";

/**
 * Length of a van and radius of a stop on screen, in pixels, on a large map with the whole branch in view.
 * They shrink on a small map, and grow a little up close.
 */
const VAN_LENGTH = 32;
const STOP_RADIUS: Record<StopLook, number> = { waiting: 3.5, done: 4.5, lost: 11, kept: 11 };
const LARGE_MAP = 440;
const EARTH = 40_075_016.686;

export interface LiveLayer extends CustomLayerInterface {
  paintStops: (look: (visit: ReplayVisit) => StopLook) => void;
}

/** Stops and vans drawn with three.js inside the map's own canvas. */
export function makeLiveLayer({ map, centre, farZoom, visits, vans, clock }: { map: MapLibreMap; centre: Point; farZoom: () => number; visits: ReplayVisit[]; vans: Van[]; clock: ReplayClock }): LiveLayer {
  const token = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(`--color-${name}`).trim();
  const colours: Record<StopLook, Color> = { waiting: new Color(token("muted")), done: new Color(token("ink")), lost: new Color(token("alert")), kept: new Color(token("glow-high")) };
  // Kept work is pale green: an Ink ring keeps it readable on the pale map.
  const rings: Record<StopLook, Color> = { waiting: new Color(token("page")), done: new Color(token("page")), lost: new Color(token("page")), kept: new Color(token("ink")) };

  // Everything is placed in metres around the centre: close numbers keep their precision on the GPU.
  const origin = MercatorCoordinate.fromLngLat(centre);
  const metre = origin.meterInMercatorCoordinateUnits();
  const toWorld = new Matrix4().makeScale(metre, -metre, metre).setPosition(origin.x, origin.y, 0);
  const local = ([lon, lat]: Point): Point => {
    const p = MercatorCoordinate.fromLngLat([lon, lat]);
    return [(p.x - origin.x) / metre, (origin.y - p.y) / metre];
  };

  const scene = new Scene();
  scene.add(new AmbientLight(0xffffff, 1.6));
  const sun = new DirectionalLight(0xffffff, 2);
  sun.position.set(-0.6, -0.8, 1.4);
  scene.add(sun);
  const camera = new Camera();

  const disc = new CircleGeometry(1, 32);
  const stops = visits.map((visit) => {
    const halo = new Mesh(disc, new MeshBasicMaterial({ color: token("page"), depthTest: false }));
    const mark = new Mesh(disc, new MeshBasicMaterial({ depthTest: false }));
    const [x, y] = local([visit.lon, visit.lat]);
    halo.position.set(x, y, 0);
    mark.position.set(x, y, 0);
    scene.add(halo, mark);
    return { visit, halo, mark, look: "waiting" as StopLook };
  });

  const model = makeVanModel({ body: token("accent"), glass: token("ink"), light: token("page") });
  model.traverse((part) => (part.renderOrder = 100)); // above every stop
  const perRow = 5;
  const fleet = vans.map((van, i) => {
    const mesh: Group = model.clone();
    scene.add(mesh);
    // Vans leave from the same yard: park them in rows instead of on top of each other.
    return { van, mesh, spot: [((i % perRow) - (perRow - 1) / 2) * 0.75, Math.floor(i / perRow) * 1.25] as Point, heading: 0 };
  });

  let renderer: WebGLRenderer | null = null;

  return {
    id: "replay",
    type: "custom",
    renderingMode: "3d",
    onAdd(_, gl) {
      renderer = new WebGLRenderer({ canvas: map.getCanvas(), context: gl, antialias: true });
      renderer.autoClear = false;
    },
    onRemove() {
      renderer?.dispose();
    },
    paintStops(look) {
      for (const stop of stops) {
        stop.look = look(stop.visit);
        stop.mark.material.color = colours[stop.look];
        stop.halo.material.color = rings[stop.look];
        const order = { waiting: 1, done: 2, lost: 4, kept: 4 }[stop.look];
        stop.halo.renderOrder = order * 2;
        stop.mark.renderOrder = order * 2 + 1;
      }
    },
    render(_, { defaultProjectionData }) {
      if (!renderer) return;
      const { clientWidth, clientHeight } = map.getCanvas();
      const room = Math.min(Math.max(Math.min(clientWidth, clientHeight) / LARGE_MAP, 0.55), 1);
      const closeness = Math.min(Math.max(map.getZoom() - farZoom(), 0), 2);
      const pixel = ((EARTH * Math.cos((centre[1] * Math.PI) / 180)) / (512 * 2 ** map.getZoom())) * room * (1 + closeness * 0.4);
      for (const { halo, mark, look } of stops) {
        const radius = STOP_RADIUS[look] * pixel;
        mark.scale.setScalar(radius);
        halo.scale.setScalar(radius + 2 * pixel);
      }
      const length = VAN_LENGTH * pixel;
      for (const item of fleet) {
        const { at, heading, moving, parked } = vanAt(item.van, clock.minute);
        const [x, y] = local(at);
        const [dx, dy] = parked ? item.spot : [0, 0];
        item.mesh.position.set(x + dx * length, y + dy * length, 0);
        // Turn smoothly: roads are simplified, so their corners are sharp.
        const turn = ((((parked ? 0 : heading) - item.heading + 540) % 360) + 360) % 360 - 180;
        item.heading += moving || parked ? turn * 0.2 : turn;
        item.mesh.rotation.z = (-item.heading * Math.PI) / 180;
        item.mesh.scale.setScalar(length);
      }
      camera.projectionMatrix.fromArray(defaultProjectionData.mainMatrix as unknown as number[]).multiply(toWorld);
      renderer.resetState();
      renderer.render(scene, camera);
    },
  };
}
