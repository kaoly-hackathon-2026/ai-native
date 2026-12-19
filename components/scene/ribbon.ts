import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, ShaderMaterial, Vector2 } from "three";
import { lengths, type Local } from "./geo";

/** Corners drawn around each point of a path: enough for a round join at any width we use. */
const ROUND = 14;

/**
 * Paths lying on the ground, drawn as ribbons whose width is set in the shader:
 * a street keeps its width in pixels whatever the camera's distance. Every point of a path carries a disc, so joins and caps are round.
 * World axes: x east, z south, y up.
 */
export function ribbonGeometry(paths: Local[][]): BufferGeometry {
  const position: number[] = [];
  const offset: number[] = [];
  const dist: number[] = [];
  const edge: number[] = [];
  const cap: number[] = [];
  const index: number[] = [];
  const vertex = (p: Local, o: [number, number], d: number, e: number, c: number) => {
    position.push(p[0], 0, -p[1]);
    offset.push(o[0], o[1]);
    dist.push(d);
    edge.push(e);
    cap.push(c);
    return position.length / 3 - 1;
  };

  for (const path of paths) {
    if (path.length === 0) continue;
    const along = lengths(path);
    path.forEach((p, i) => {
      const centre = vertex(p, [0, 0], along[i]!, 0, 1);
      const first = position.length / 3;
      for (let k = 0; k < ROUND; k++) {
        const angle = (k / ROUND) * Math.PI * 2;
        vertex(p, [Math.cos(angle), Math.sin(angle)], along[i]!, 0, 1);
      }
      for (let k = 0; k < ROUND; k++) index.push(centre, first + k, first + ((k + 1) % ROUND));

      const b = path[i + 1];
      if (!b) return;
      const dx = b[0] - p[0];
      const dz = -(b[1] - p[1]);
      const length = Math.hypot(dx, dz);
      if (length === 0) return;
      const normal: [number, number] = [-dz / length, dx / length];
      const minus: [number, number] = [-normal[0], -normal[1]];
      const a0 = vertex(p, normal, along[i]!, 1, 0);
      const a1 = vertex(p, minus, along[i]!, -1, 0);
      const b0 = vertex(b, normal, along[i + 1]!, 1, 0);
      const b1 = vertex(b, minus, along[i + 1]!, -1, 0);
      index.push(a0, a1, b0, a1, b1, b0);
    });
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(position, 3));
  geometry.setAttribute("aOffset", new Float32BufferAttribute(offset, 2));
  geometry.setAttribute("aDist", new Float32BufferAttribute(dist, 1));
  geometry.setAttribute("aEdge", new Float32BufferAttribute(edge, 1));
  geometry.setAttribute("aCap", new Float32BufferAttribute(cap, 1));
  geometry.setIndex(index);
  return geometry;
}

const VERTEX = /* glsl */ `
attribute vec2 aOffset;
attribute float aDist;
attribute float aEdge;
attribute float aCap;
uniform float uHalf;
uniform float uLift;
uniform vec2 uShift;
varying float vDist;
varying float vEdge;
varying float vCap;
varying float vRim;
void main() {
  vec3 p = position + vec3(aOffset.x, 0.0, aOffset.y) * uHalf + vec3(uShift.x, uLift, uShift.y);
  vDist = aDist;
  vEdge = aEdge;
  vCap = aCap;
  vRim = length(aOffset);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;

const FRAGMENT = /* glsl */ `
uniform vec3 uDoneColor;
uniform vec3 uAheadColor;
uniform float uDone;
uniform float uHalf;
uniform float uTime;
uniform float uChevrons;
uniform float uOpacity;
uniform float uSoft;
varying float vDist;
varying float vEdge;
varying float vCap;
varying float vRim;
void main() {
  vec3 colour = vDist <= uDone ? uDoneColor : uAheadColor;
  float alpha = uOpacity;
  if (uSoft > 0.0) {
    float r = vCap > 0.5 ? vRim : abs(vEdge);
    alpha *= 1.0 - smoothstep(1.0 - uSoft, 1.0, r);
  }
  // Small white chevrons slide forward on the part ahead.
  if (uChevrons > 0.5 && vCap < 0.5 && vDist > uDone + uHalf * 2.5) {
    float along = (vDist - uTime) / uHalf;
    float period = 3.4;
    float m = mod(along, period);
    float v = abs(vEdge);
    float d = abs(m - 1.9 + v * 0.95);
    float w = fwidth(along) * 0.8;
    float chevron = (1.0 - smoothstep(0.26 - w, 0.26 + w, d)) * (1.0 - smoothstep(0.5, 0.5 + w * 2.0, v));
    colour = mix(colour, vec3(1.0), chevron * 0.95);
  }
  gl_FragColor = vec4(colour, alpha);
  #include <colorspace_fragment>
}`;

export interface RibbonLook {
  done: Color;
  ahead?: Color;
  opacity?: number;
  /** Share of the half width that fades out: a soft shadow. */
  soft?: number;
  chevrons?: boolean;
  transparent?: boolean;
}

export function ribbonMaterial(look: RibbonLook): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: {
      uDoneColor: { value: look.done },
      uAheadColor: { value: look.ahead ?? look.done },
      uDone: { value: 1e9 },
      uHalf: { value: 1 },
      uLift: { value: 0 },
      uShift: { value: new Vector2() },
      uTime: { value: 0 },
      uChevrons: { value: look.chevrons ? 1 : 0 },
      uOpacity: { value: look.opacity ?? 1 },
      uSoft: { value: look.soft ?? 0 },
    },
    transparent: look.transparent ?? false,
    depthWrite: false,
    depthTest: false,
    side: DoubleSide,
  });
}
