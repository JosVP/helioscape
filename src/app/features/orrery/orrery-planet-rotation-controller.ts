import { resolveStandardMotionEasing, STANDARD_MOTION_DURATION_MS }
  from '@app/shared/config/motion.config';

const DRAG_RADIANS_PER_PIXEL = 0.008;
const MAX_X_ROTATION = Math.PI / 2;

export interface OrreryPlanetPresentation {
  readonly rotationX: number;
  readonly rotationY: number;
  readonly cloudTextureOffset: number;
}

interface OrreryPlanetReturnTransition {
  readonly planetId: string;
  readonly startMs: number;
  readonly rotationX: number;
  readonly rotationY: number;
}

interface OrreryPlanetAimTransition {
  readonly startMs: number;
  readonly fromX: number;
  readonly fromY: number;
  readonly toX: number;
  readonly toY: number;
}

/** Owns transient, colonization-only globe rotation without changing game state. */
export class OrreryPlanetRotationController {
  private activePlanetId: string | null = null;
  private readonly lastAutomaticRotations = new Map<string, number>();
  private frozenRotationY = 0;
  private hasManualPresentation = false;
  private rotationX = 0;
  private rotationYOffset = 0;
  private pointerId: number | null = null;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private returnTransition: OrreryPlanetReturnTransition | null = null;
  private aimTransition: OrreryPlanetAimTransition | null = null;
  private instantReturn = false;
  private reducedMotion = (): boolean => false;

  get isDragging(): boolean {
    return this.pointerId !== null;
  }

  syncMode(planetId: string | null, timestampMs: number): void {
    if (planetId === this.activePlanetId) return;
    if (this.activePlanetId && this.hasManualPresentation && !this.instantReturn && !this.reducedMotion()) {
      this.returnTransition = {
        planetId: this.activePlanetId,
        startMs: timestampMs,
        rotationX: this.rotationX,
        rotationY: this.frozenRotationY + this.rotationYOffset,
      };
    } else {
      this.returnTransition = null;
    }
    this.activePlanetId = planetId;
    this.hasManualPresentation = false;
    this.rotationX = 0;
    this.rotationYOffset = 0;
    this.pointerId = null;
    this.aimTransition = null;
    this.instantReturn = false;
  }

  setReducedMotionReader(reader: () => boolean): void { this.reducedMotion = reader; }

  aimAt(planetId: string, fromX: number, fromY: number, toX: number, toY: number,
    timestampMs: number, reducedMotion: boolean): void {
    if (planetId !== this.activePlanetId || this.pointerId !== null) return;
    this.hasManualPresentation = true;
    this.instantReturn = reducedMotion;
    this.frozenRotationY = 0;
    this.rotationX = reducedMotion ? toX : fromX;
    this.rotationYOffset = reducedMotion ? toY : fromY;
    this.aimTransition = reducedMotion ? null : { startMs: timestampMs, fromX, fromY, toX, toY };
  }

  resolvePresentation(
    planetId: string,
    automaticRotationY: number,
    automaticCloudTextureOffset: number,
    timestampMs: number,
  ): OrreryPlanetPresentation {
    this.lastAutomaticRotations.set(planetId, automaticRotationY);
    if (planetId === this.activePlanetId) {
      if (this.aimTransition) {
        const transition = this.aimTransition;
        const progress = this.reducedMotion() ? 1 : Math.min(1, Math.max(0,
          (timestampMs - transition.startMs) / STANDARD_MOTION_DURATION_MS));
        const eased = resolveStandardMotionEasing(progress);
        this.rotationX = transition.fromX + (transition.toX - transition.fromX) * eased;
        this.rotationYOffset = interpolateAngle(transition.fromY, transition.toY, eased);
        if (progress === 1) this.aimTransition = null;
      }
      if (!this.hasManualPresentation) {
        if (this.pointerId !== null) {
          this.frozenRotationY = automaticRotationY;
          this.hasManualPresentation = true;
          return this.resolveManualPresentation(automaticCloudTextureOffset);
        }
        return automaticPresentation(automaticRotationY, automaticCloudTextureOffset);
      }
      return this.resolveManualPresentation(automaticCloudTextureOffset);
    }
    const transition = this.returnTransition;
    if (!transition || transition.planetId !== planetId) {
      return automaticPresentation(automaticRotationY, automaticCloudTextureOffset);
    }
    const progress = Math.min(
      1,
      Math.max(0, (timestampMs - transition.startMs) / STANDARD_MOTION_DURATION_MS),
    );
    if (progress === 1 || this.reducedMotion()) {
      this.returnTransition = null;
      return automaticPresentation(automaticRotationY, automaticCloudTextureOffset);
    }
    const easedProgress = resolveStandardMotionEasing(progress);
    return {
      rotationX: transition.rotationX * (1 - easedProgress),
      rotationY: interpolateAngle(transition.rotationY, automaticRotationY, easedProgress),
      cloudTextureOffset: automaticCloudTextureOffset,
    };
  }

  beginDrag(pointerId: number, x: number, y: number): void {
    if (!this.activePlanetId) return;
    this.aimTransition = null;
    this.pointerId = pointerId;
    this.lastPointerX = x;
    this.lastPointerY = y;
  }

  drag(pointerId: number, x: number, y: number): boolean {
    if (pointerId !== this.pointerId) return false;
    const deltaX = x - this.lastPointerX;
    const deltaY = y - this.lastPointerY;
    this.lastPointerX = x;
    this.lastPointerY = y;
    if (!this.hasManualPresentation && (deltaX !== 0 || deltaY !== 0)) {
      this.frozenRotationY = this.lastAutomaticRotations.get(this.activePlanetId ?? '') ?? 0;
      this.hasManualPresentation = true;
    }
    this.rotationX = Math.max(
      -MAX_X_ROTATION,
      Math.min(MAX_X_ROTATION, this.rotationX + deltaY * DRAG_RADIANS_PER_PIXEL),
    );
    this.rotationYOffset += deltaX * DRAG_RADIANS_PER_PIXEL;
    return true;
  }

  endDrag(pointerId: number): boolean {
    if (pointerId !== this.pointerId) return false;
    this.pointerId = null;
    return true;
  }

  private resolveManualPresentation(cloudTextureOffset: number): OrreryPlanetPresentation {
    return {
      rotationX: this.rotationX,
      rotationY: this.frozenRotationY + this.rotationYOffset,
      cloudTextureOffset,
    };
  }
}

function automaticPresentation(
  rotationY: number,
  cloudTextureOffset: number,
): OrreryPlanetPresentation {
  return { rotationX: 0, rotationY, cloudTextureOffset };
}

function interpolateAngle(start: number, end: number, progress: number): number {
  return start + Math.atan2(Math.sin(end - start), Math.cos(end - start)) * progress;
}
