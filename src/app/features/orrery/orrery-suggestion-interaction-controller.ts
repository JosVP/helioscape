import { DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ColonizationUiStateService } from '@app/core/services/colonization-ui-state.service';
import { DataService } from '@app/core/services/data.service';
import { SettingsService } from '@app/core/services/settings.service';
import { MathUtils } from 'three';
import { OrreryInteractionController } from './orrery-interaction-controller';
import { getSuggestionOrientation } from './orrery-suggestion-orientation';

/** Connects explicit panel intents to this orrery instance; never replays old selections. */
export class OrrerySuggestionInteractionController extends OrreryInteractionController {
  constructor(...args: ConstructorParameters<typeof OrreryInteractionController>) {
    super(...args);
    const ui = inject(ColonizationUiStateService);
    const data = inject(DataService);
    const settings = inject(SettingsService);
    const systemMotion = typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    const reducedMotion = (): boolean => settings.reducedMotion() || !!systemMotion?.matches;
    this.planetRotation.setReducedMotionReader(reducedMotion);
    ui.suggestionSelected$.pipe(takeUntilDestroyed(inject(DestroyRef))).subscribe(({ planetId, regionId }) => {
      if (ui.activePlanetId() !== planetId || args[4]?.() !== planetId || args[5]?.()) return;
      const mesh = args[2].planetMeshes.get(planetId);
      const planet = args[2].planetData.get(planetId);
      const anchor = data.getColonizationPocGeography(planetId).boundaries
        .find(item => item.regionId === regionId)?.interiorAnchor;
      if (!mesh || !planet || !anchor || this.planetRotation.isDragging) return;
      const camera = args[1]();
      const tilt = MathUtils.degToRad(planet.visual.axialTiltDegrees ?? 0);
      const target = getSuggestionOrientation({ longitude: anchor[0], latitude: anchor[1] }, mesh, camera, tilt);
      const now = performance.now();
      this.planetRotation.syncMode(planetId, now);
      this.planetRotation.aimAt(planetId, mesh.rotation.x - tilt, mesh.rotation.y,
        target.rotationX, target.rotationY, now, reducedMotion());
    });
  }
}
