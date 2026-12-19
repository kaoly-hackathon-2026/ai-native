/** The device's own memory. Some browsers refuse it, in private windows or inside another site: the page then works without it. */
export function recall(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function remember(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Not kept for the next visit: nothing else changes.
  }
}
