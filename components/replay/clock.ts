/** The film's clock. Maps read it on every frame without going through React. */
export interface ReplayClock {
  minute: number;
  listeners: Set<() => void>;
}

export const makeClock = (minute: number): ReplayClock => ({ minute, listeners: new Set() });

export function setClock(clock: ReplayClock, minute: number) {
  clock.minute = minute;
  for (const tell of clock.listeners) tell();
}
