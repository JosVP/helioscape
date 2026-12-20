import type { OrdinarySettlementEnvironment } from '../../models/colonization-settlement.model';
import type { PlanetTerraformingState } from '../../models/terraforming-state.model';

export type VenusSpinState = 'spun' | 'unspun' | 'unresolved';

export function getVenusSpinState(impacted: unknown): VenusSpinState {
  if (typeof impacted !== 'boolean') return 'unresolved';
  return impacted ? 'spun' : 'unspun';
}

export function permitsVenusSurfaceFounding(environment: OrdinarySettlementEnvironment,
  impacted: boolean, terraforming: PlanetTerraformingState | undefined): boolean {
  return environment === 'underwater' || impacted ||
    (terraforming?.activeAlwaysAvailableIds.includes('venus_aa_daynight_mirrors') ?? false);
}
