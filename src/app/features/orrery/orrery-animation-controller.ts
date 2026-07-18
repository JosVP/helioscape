const ORRERY_BASE_FRAME_MS = 1000 / 60;

export type OrreryFrameRenderer = (frameMultiplier: number) => void;

export class OrreryAnimationController {
  private rafId: number | null = null;
  private lastRenderedFrameTimeMs: number | null = null;

  constructor(
    private readonly getFpsCap: () => number | null,
    private readonly renderFrame: OrreryFrameRenderer
  ) {}

  start(): void {
    if (this.rafId !== null) return;
    this.lastRenderedFrameTimeMs = null;
    this.animate();
  }

  stop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.lastRenderedFrameTimeMs = null;
  }

  private animate(timestampMs = performance.now()): void {
    this.rafId = requestAnimationFrame((nextTimestampMs) => this.animate(nextTimestampMs));
    const frameMultiplier = this.resolveFrameMultiplier(timestampMs);
    if (frameMultiplier === null) return;
    this.renderFrame(frameMultiplier);
  }

  private resolveFrameMultiplier(timestampMs: number): number | null {
    const fps = this.getFpsCap();
    if (fps === null) return 1;

    const previousFrameTimeMs = this.lastRenderedFrameTimeMs;
    const frameIntervalMs = 1000 / fps;
    if (previousFrameTimeMs !== null && timestampMs - previousFrameTimeMs < frameIntervalMs) return null;

    const visualFrameTimeMs =
      previousFrameTimeMs === null
        ? timestampMs
        : timestampMs - ((timestampMs - previousFrameTimeMs) % frameIntervalMs);
    this.lastRenderedFrameTimeMs = visualFrameTimeMs;
    return previousFrameTimeMs === null
      ? 1
      : Math.max(0, (visualFrameTimeMs - previousFrameTimeMs) / ORRERY_BASE_FRAME_MS);
  }
}
