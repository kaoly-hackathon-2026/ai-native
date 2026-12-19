import type { NextConfig } from "next";

const development = process.env.NODE_ENV === "development";
/** The only other address our pages talk to: the free base map of the activity view. */
const MAP = "https://tiles.openfreemap.org";

const contentSecurityPolicy = [
  "default-src 'self'",
  // Pages are built ahead of time, so their inline scripts cannot carry a one-time code.
  `script-src 'self' 'unsafe-inline'${development ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${MAP}`,
  "font-src 'self'",
  `connect-src 'self' ${MAP}${development ? " ws:" : ""}`,
  "worker-src 'self' blob:",
  "media-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  // The hackathon's own site may preview the demo; nobody else may put it in a frame.
  "frame-ancestors 'self' https://builderbase.com https://*.builderbase.com",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "Strict-Transport-Security", value: "max-age=63072000" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(self), microphone=(self), geolocation=(), payment=(), usb=()" },
];

const config: NextConfig = {
  // Data files are read from disk on the server, so they must ship with the functions.
  outputFileTracingIncludes: { "/**": ["./app-data/**/*"], "/activity/worker": ["./node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs"] },
  outputFileTracingExcludes: { "/**": ["./data/**/*", "./docs/**/*"] },
  poweredByHeader: false,
  // The app used to live at /app and the film at /: old links, the video and the README keep working.
  redirects: async () => [
    { source: "/app", destination: "/", permanent: false },
    { source: "/video", destination: "https://www.youtube.com/watch?v=FLPnJmDIgxM", permanent: false },
  ],
  headers: async () => [
    { source: "/:path*", headers: securityHeaders },
    { source: "/brand/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }] },
  ],
};

export default config;
