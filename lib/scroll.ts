/** Scrolls smoothly, or at once where the device asks for less motion. */
export function bringIntoView(element: Element | null | undefined, block: ScrollLogicalPosition) {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  element?.scrollIntoView({ block, behavior: calm ? "auto" : "smooth" });
}
