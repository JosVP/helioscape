import { Injectable, signal } from '@angular/core';
import type { Signal } from '@angular/core';
import type { ColonizationPlanetId } from '@app/core/models';

/** Transient cross-feature state shared by planet panel and the existing orrery scene. */
@Injectable({ providedIn: 'root' })
export class ColonizationUiStateService {
  private readonly activePlanetIdValue = signal<ColonizationPlanetId | null>(null);
  private readonly selectedRegionIdValue = signal<string | null>(null);

  readonly activePlanetId: Signal<ColonizationPlanetId | null> =
    this.activePlanetIdValue.asReadonly();
  readonly selectedRegionId: Signal<string | null> = this.selectedRegionIdValue.asReadonly();

  activate(planetId: ColonizationPlanetId): void {
    if (this.activePlanetIdValue() !== planetId) this.selectedRegionIdValue.set(null);
    this.activePlanetIdValue.set(planetId);
  }

  deactivate(): void {
    this.activePlanetIdValue.set(null);
    this.selectedRegionIdValue.set(null);
  }

  selectRegion(planetId: ColonizationPlanetId, regionId: string): void {
    if (this.activePlanetIdValue() !== planetId) return;
    this.selectedRegionIdValue.set(regionId);
  }

  clearSelection(): void {
    this.selectedRegionIdValue.set(null);
  }
}
