import { Injectable, inject } from '@angular/core';
import type {
  LogisticsSectionId,
  LogisticsSectionStatus,
  PlanetLogisticsStatus,
} from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { completedInfrastructureFlag } from './terraforming/terraforming-infrastructure';
import { MercuryLogisticsCatalogService } from './mercury-logistics-catalog.service';

const SECTION_ORDER: readonly LogisticsSectionId[] = ['orbital', 'surface'];
const SECTION_NAMES: Readonly<Record<LogisticsSectionId, string>> = {
  orbital: 'Orbital infrastructure',
  surface: 'Surface infrastructure',
};

/** Reads save-safe Mercury arrival flags as per-planet logistics state. */
@Injectable({ providedIn: 'root' })
export class LogisticsService {
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly catalog = inject(MercuryLogisticsCatalogService);

  getPlanetStatus(planetId: string): PlanetLogisticsStatus {
    const destination = this.data.getMercuryDestination(planetId);
    const definitions = destination
      ? this.catalog.getEligibleComponents(destination.id)
        .filter((component) => component.logistics !== undefined)
      : [];
    const sections: LogisticsSectionStatus[] = SECTION_ORDER.map((sectionId) => ({
      id: sectionId,
      displayName: SECTION_NAMES[sectionId],
      items: definitions
        .filter((component) => component.logistics?.section === sectionId)
        .sort((left, right) => (left.logistics?.order ?? 0) - (right.logistics?.order ?? 0))
        .map((component) => {
          const operational = this.isOperational(planetId, component.id);
          return {
            id: component.id,
            displayName: component.displayName,
            operational,
            statusLabel: operational
              ? (component.logistics?.operationalLabel ?? 'Operational')
              : 'Not built',
          };
        }),
    }));
    return { planetId, sections };
  }

  isOperational(planetId: string, componentId: string): boolean {
    return this.gameState.earthFlags()[completedInfrastructureFlag(planetId, componentId)] === true;
  }
}
