import * as THREE from 'three';

export const VENUS_LIGHTING_TRANSITION_MS = 1_000;

export class VenusLightingTransition {
  private value = -1;
  private target = -1;
  private from = -1;
  private startMs: number | null = null;

  setTarget(target: number, timestampMs: number): void {
    if (target === this.target) return;
    const current = this.sample(timestampMs);
    this.target = target;
    if (target < 0 || current < 0) {
      this.value = target;
      this.startMs = null;
      return;
    }
    this.from = current;
    this.startMs = timestampMs;
  }

  sample(timestampMs: number): number {
    if (this.startMs === null) return this.value;
    const progress = THREE.MathUtils.clamp(
      (timestampMs - this.startMs) / VENUS_LIGHTING_TRANSITION_MS,
      0,
      1
    );
    const easedProgress = progress * progress * (3 - 2 * progress);
    this.value = THREE.MathUtils.lerp(this.from, this.target, easedProgress);
    if (progress === 1) this.startMs = null;
    return this.value;
  }
}
