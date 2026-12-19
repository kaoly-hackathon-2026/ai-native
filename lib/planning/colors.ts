/** One colour per technician on the map. Hues are spread by the golden angle so neighbours in the list never look alike. */
export function technicianColors(ids: readonly string[]): Map<string, string> {
  return new Map([...ids].sort().map((id, index) => [id, `hsl(${Math.round((index * 137.508) % 360)} 62% ${index % 2 ? 38 : 46}%)`]));
}
