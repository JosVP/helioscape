import { Injectable } from '@angular/core';
import type { GameSpeed } from '@app/core/models';
import { PLANET_AXIS_SPIN_SPEED_FACTOR } from '@app/features/orrery/orrery-scene.config';

const MAX_VISUAL_FRAME_MS = 100;
const BASE_FRAME_MS = 1000 / 60;
const FULL_ROTATION_RADIANS = Math.PI * 2;

interface RotationChannel {
  elapsedMs: number;
  value: number;
}

@Injectable({ providedIn: 'root' })
export class PlanetRotationClockService {
  private elapsedMs = 0;
  private lastTimestampMs: number | null = null;
  private readonly channels = new Map<string, RotationChannel>();

  sample(timestampMs: number, isPaused: boolean, gameSpeed: GameSpeed): number {
    const previousTimestampMs = this.lastTimestampMs;
    if (previousTimestampMs === null) {
      this.lastTimestampMs = timestampMs;
      return this.elapsedMs;
    }
    if (timestampMs <= previousTimestampMs) return this.elapsedMs;

    this.lastTimestampMs = timestampMs;
    if (isPaused) return this.elapsedMs;

    const frameMs = Math.min(MAX_VISUAL_FRAME_MS, Math.max(0, timestampMs - previousTimestampMs));
    this.elapsedMs += frameMs * gameSpeed;
    return this.elapsedMs;
  }

  sampleCloudTextureOffset(
    planetId: string,
    elapsedMs: number,
    speed: number,
  ): number {
    const ratePerMs = -speed / (BASE_FRAME_MS * FULL_ROTATION_RADIANS);
    return this.sampleChannel(`cloud:${planetId}`, elapsedMs, ratePerMs);
  }

  samplePlanetRotationRadians(
    planetId: string,
    elapsedMs: number,
    speed: number,
  ): number {
    const ratePerMs = speed * PLANET_AXIS_SPIN_SPEED_FACTOR / BASE_FRAME_MS;
    return this.sampleChannel(`axis:${planetId}`, elapsedMs, ratePerMs);
  }

  private sampleChannel(key: string, elapsedMs: number, ratePerMs: number): number {
    const channel = this.channels.get(key);
    if (!channel) {
      const value = elapsedMs * ratePerMs;
      this.channels.set(key, { elapsedMs, value });
      return value;
    }

    const frameMs = Math.max(0, elapsedMs - channel.elapsedMs);
    channel.elapsedMs = elapsedMs;
    channel.value += frameMs * ratePerMs;
    return channel.value;
  }
}
