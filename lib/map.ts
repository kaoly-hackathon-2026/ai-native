/** Free base map, no key needed. Light and quiet, so that our own marks stand out. */
export const MAP_STYLE = "https://tiles.openfreemap.org/styles/positron";

/** Longitude, latitude and zoom that frame each branch's customers. */
export const BRANCH_VIEW = {
  Paris: { center: [2.35, 48.86], zoom: 9.6 },
  Lyon: { center: [4.85, 45.75], zoom: 10.2 },
} as const;
