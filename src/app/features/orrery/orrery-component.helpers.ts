import type { DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import type { EventBusService } from '@app/core/services/event-bus.service';
import type { OrreryInteractionController } from './orrery-interaction-controller';
import type { OrreryShipmentVisualConfig } from './orrery-scene.types';
import type { OrreryCanvasHandlers } from './orrery-dom';

export const DEFAULT_ORRERY_SHIPMENT_VISUAL_CONFIG: OrreryShipmentVisualConfig = {
  dotSizePx: 7,
  trailOpacity: 0.65,
  trailLength: 0.12,
  colors: { ship: '#ffffff', ice: '#6cb8ff', materials: '#9ea4ad', cargo: '#78b85a' },
};

export function createOrreryCanvasHandlers(
  interaction: OrreryInteractionController,
): OrreryCanvasHandlers {
  return {
    click: (event: MouseEvent): void => interaction.handleClick(event),
    pointerDown: (event): void => interaction.handlePointerDown(event),
    pointerMove: (event): void => interaction.handlePointerMove(event),
    pointerUp: (event): void => interaction.handlePointerUp(event),
    pointerCancel: (event): void => interaction.handlePointerCancel(event),
    pointerLeave: (): void => interaction.handlePointerLeave(),
  };
}

export function subscribeToOrreryHoverSync(
  eventBus: EventBusService,
  destroyRef: DestroyRef,
  interaction: OrreryInteractionController,
): void {
  eventBus.planetHovered$
    .pipe(takeUntilDestroyed(destroyRef))
    .subscribe((planetId) => interaction.setExternalHoveredPlanetId(planetId));
}
