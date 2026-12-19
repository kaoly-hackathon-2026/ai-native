import { readFile } from "node:fs/promises";
import { join } from "node:path";

/**
 * The map's background worker, served from our own address.
 * Bundled, MapLibre looks for it next to its own chunk and does not find it, so the page points it here (see ActivityMap).
 * The file is listed in next.config.ts so that it ships with this route.
 */
export const GET = async () =>
  new Response(await readFile(join(process.cwd(), "node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs")), {
    headers: { "Content-Type": "text/javascript; charset=utf-8", "Cache-Control": "public, max-age=31536000, immutable" },
  });
