import type { CSSProperties } from "react";
import { Shadow, Volume, ground } from "./iso";
import { ROUTE, SCENE, STRETCHES, type PlaceId } from "./route";

/** The city around the route: low white blocks, placed by where their centre lands in the drawing. */
const BLOCKS = [
  { sx: 70, sy: 150, w: 90, d: 70, h: 26 },
  { sx: 300, sy: 90, w: 110, d: 80, h: 20 },
  { sx: 345, sy: 300, w: 70, d: 70, h: 30 },
  { sx: 590, sy: 150, w: 100, d: 70, h: 24 },
  { sx: 930, sy: 110, w: 90, d: 110, h: 32 },
  { sx: 1150, sy: 250, w: 80, d: 80, h: 22 },
  { sx: 330, sy: 575, w: 110, d: 80, h: 24 },
  { sx: 590, sy: 520, w: 80, d: 90, h: 34 },
  { sx: 860, sy: 535, w: 100, d: 70, h: 20 },
  { sx: 1140, sy: 540, w: 90, d: 90, h: 28 },
].map(({ sx, sy, ...size }) => {
  const [gx, gy] = ground(sx, sy);
  return { x: gx - size.w / 2, y: gy - size.d / 2, ...size };
});

/** Pale streets, along the two directions of the ground. */
const STREETS = ["M-80 330L640 -86", "M120 760L1300 79", "M620 780L1300 387", "M-40 140L760 602", "M520 60L1300 510", "M-60 420L420 697"];

const CHEVRONS = 16;

/**
 * The model behind the four ways in: a pale city, and one thick blue route across it.
 * Decoration only: the links, with their places and bubbles, are laid over it by <Doors>.
 */
export function Scene({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox={`0 0 ${SCENE.width} ${SCENE.height}`} className={`fill-none [mask-image:radial-gradient(ellipse_62%_58%_at_50%_50%,#000_62%,transparent_100%)] ${className}`} strokeLinecap="round" strokeLinejoin="round">
      <g className="stroke-page/80" strokeWidth={26}>
        {STREETS.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
      {BLOCKS.map((block) => (
        <g key={`${block.x}-${block.y}`}>
          <Shadow {...block} reach={8} />
          <Volume {...block} quiet />
        </g>
      ))}
      <path d={ROUTE} className="stroke-page" strokeWidth={40} />
      <path d={ROUTE} className="stroke-live" strokeWidth={24} />
      {(Object.keys(STRETCHES) as PlaceId[]).map((id) => (
        <path key={id} d={STRETCHES[id]} data-stretch={id} className="entrance-stretch stroke-live" strokeWidth={24} />
      ))}
      <g className="stroke-page" strokeWidth={3.2}>
        {Array.from({ length: CHEVRONS }, (_, i) => (
          <path key={i} d="M-4 -5.5l6 5.5-6 5.5" className="entrance-chevron" style={{ "--from": `${(i * 100) / CHEVRONS}%`, "--to": `${((i + 1) * 100) / CHEVRONS}%` } as CSSProperties} />
        ))}
      </g>
    </svg>
  );
}

/** The scene's own motion: chevrons slide along the route, and a stretch thickens under the place that is pointed at. */
export const SCENE_STYLES = `
.entrance-chevron{offset-path:path("${ROUTE}");offset-distance:var(--from);offset-rotate:auto;animation:entrance-slide 1.5s linear infinite}
@keyframes entrance-slide{from{offset-distance:var(--from)}to{offset-distance:var(--to)}}
.entrance-stretch{transition:stroke-width 200ms}
${(Object.keys(STRETCHES) as PlaceId[]).map((id) => `.entrance:has([data-door="${id}"]:is(:hover,:focus-visible)) [data-stretch="${id}"]{stroke-width:34px}`).join("\n")}
@media (prefers-reduced-motion:reduce){.entrance-chevron{animation:none}}
`;
