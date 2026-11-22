/** Private clock runtime metadata; never serialized into game state. */
export interface RealTimeTask {
  remainingMs: number;
  startedAt: number;
  timer: ReturnType<typeof setTimeout> | null;
  readonly callback: () => void;
}