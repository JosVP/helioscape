import { Injectable } from '@angular/core';

const MAX_VISUAL_FRAME_MS = 100;

@Injectable({ providedIn: 'root' })
export class PlanetRotationClockService {
  private elapsedMs = 0;
  private lastTimestampMs: number | null = null;

  sample(timestampMs: number, isPaused: boolean, gameSpeed: 1 | 4): number {
    const previousTimestampMs = this.lastTimestampMs;
    this.lastTimestampMs = timestampMs;
    if (previousTimestampMs === null || isPaused) return this.elapsedMs;

    const frameMs = Math.min(MAX_VISUAL_FRAME_MS, Math.max(0, timestampMs - previousTimestampMs));
    this.elapsedMs += frameMs * gameSpeed;
    return this.elapsedMs;
  }
}
