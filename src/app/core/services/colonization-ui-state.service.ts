import { Injectable, signal } from '@angular/core';
import type { Signal } from '@angular/core';
import type { ColonizationPlanetId, PhasePathVariant } from '@app/core/models';

/** Transient cross-feature state shared by planet panel and the existing orrery scene. */
@Injectable({ providedIn: 'root' })
export class ColonizationUiStateService {
  private readonly activePlanetIdValue = signal<ColonizationPlanetId | null>(null);
  private readonly selectedRegionIdValue = signal<string | null>(null);
  private readonly selectedSettlementIdValue = signal<string | null>(null);
  private readonly selectedProjectionPhaseIdValue = signal<string | null>(null);
  private readonly projectionPathVariantValue = signal<PhasePathVariant>('default');

  readonly activePlanetId: Signal<ColonizationPlanetId | null> =
    this.activePlanetIdValue.asReadonly();
  readonly selectedRegionId: Signal<string | null> = this.selectedRegionIdValue.asReadonly();
  readonly selectedSettlementId: Signal<string | null> = this.selectedSettlementIdValue.asReadonly();
  readonly selectedProjectionPhaseId: Signal<string | null> =
    this.selectedProjectionPhaseIdValue.asReadonly();
  readonly projectionPathVariant: Signal<PhasePathVariant> =
    this.projectionPathVariantValue.asReadonly();

  activate(planetId: ColonizationPlanetId): void {
    if (this.activePlanetIdValue() !== planetId) {
      this.selectedRegionIdValue.set(null);
      this.selectedSettlementIdValue.set(null);
      this.selectedProjectionPhaseIdValue.set(null);
    }
    this.activePlanetIdValue.set(planetId);
  }

  deactivate(): void {
    this.activePlanetIdValue.set(null);
    this.selectedRegionIdValue.set(null);
    this.selectedSettlementIdValue.set(null);
    this.selectedProjectionPhaseIdValue.set(null);
  }

  selectRegion(planetId: ColonizationPlanetId, regionId: string): void {
    if (this.activePlanetIdValue() !== planetId) return;
    if (this.selectedRegionIdValue() !== regionId) this.selectedProjectionPhaseIdValue.set(null);
    this.selectedRegionIdValue.set(regionId);
    this.selectedSettlementIdValue.set(null);
  }

  selectSettlement(planetId: ColonizationPlanetId, settlementId: string): void {
    if (this.activePlanetIdValue() !== planetId) return;
    this.selectedRegionIdValue.set(null);
    this.selectedProjectionPhaseIdValue.set(null);
    this.selectedSettlementIdValue.set(settlementId);
  }

  selectPlannedRegion(planetId: ColonizationPlanetId, regionId: string): void {
    if (this.activePlanetIdValue() !== planetId || !this.selectedSettlementIdValue()) return;
    if (this.selectedRegionIdValue() !== regionId) this.selectedProjectionPhaseIdValue.set(null);
    this.selectedRegionIdValue.set(regionId);
  }

  clearSelection(): void {
    this.selectedRegionIdValue.set(null);
    this.selectedSettlementIdValue.set(null);
    this.selectedProjectionPhaseIdValue.set(null);
  }

  selectProjectionPhase(phaseId: string | null): void {
    if (this.activePlanetIdValue()) this.selectedProjectionPhaseIdValue.set(phaseId);
  }

  syncProjectionPath(variant: PhasePathVariant): void {
    if (this.projectionPathVariantValue() === variant) return;
    this.projectionPathVariantValue.set(variant);
    this.selectedProjectionPhaseIdValue.set(null);
  }
}
