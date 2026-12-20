import type { OrdinarySettlementEnvironment } from './colonization-settlement.model';

export type PocVenusPath = 'wild_venus' | 'europa_impact';

export interface PocVenusLandingPhase {
  readonly phaseId: string;
  readonly safe: boolean;
  readonly environment: OrdinarySettlementEnvironment;
  readonly localWaterPresent: boolean;
}

export interface PocVenusLandingPath {
  readonly variant: PocVenusPath;
  readonly stabilizationPhaseId: string;
  readonly phases: readonly PocVenusLandingPhase[];
}

/** Placeholder site facts are not production geography or a funded landing authorization. */
export interface PocVenusLandingSite {
  readonly id: string;
  readonly regionId: string;
  readonly environment: OrdinarySettlementEnvironment;
  readonly paths: readonly PocVenusLandingPath[];
}
