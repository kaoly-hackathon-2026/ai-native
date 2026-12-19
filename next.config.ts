import type { NextConfig } from "next";

const config: NextConfig = {
  // Data files are read from disk on the server, so they must ship with the functions.
  outputFileTracingIncludes: { "/**": ["./app-data/**/*"], "/activity/worker": ["./node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs"] },
  outputFileTracingExcludes: { "/**": ["./data/**/*", "./docs/**/*"] },
  poweredByHeader: false,
};

export default config;
