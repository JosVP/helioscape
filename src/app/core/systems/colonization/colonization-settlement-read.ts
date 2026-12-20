import type {
  CloudSettlementOperatingState, PlanetColonizationState, RegionalOrCloudSettlementRecord,
  SettlementFocus, SettlementType, VenusSettlementTransitionState,
} from '@app/core/models';
import type { SettlementTier } from '../../models/colonization-settlement.model';

export interface ColonizationSettlementRead {
  readonly record: RegionalOrCloudSettlementRecord;
  readonly id: string;
  readonly name: string;
  readonly population: number;
  readonly foundedYear: number;
  readonly primaryFocus: SettlementFocus;
  readonly type: Exclude<SettlementType, 'terminator'>;
  readonly tier: SettlementTier | null;
  readonly regionId: string | null;
  readonly plannedRegionId: string | null;
  readonly isCapital: boolean;
  readonly cloudSettlementState: CloudSettlementOperatingState | null;
  readonly transitionState: VenusSettlementTransitionState | null;
}

export function getColonizationSettlementType(
  record: RegionalOrCloudSettlementRecord): Exclude<SettlementType, 'terminator'> {
  return record.kind === 'cloud' ? 'cloud'
    : record.environment === 'underwater' ? 'marine' : 'surface';
}

export function getColonizationSettlementRegionId(
  record: RegionalOrCloudSettlementRecord): string | null {
  return record.kind === 'ordinary' ? record.regionId : null;
}

/** Combines state-owned facts for presentation; never serialize this derived read. */
export function getColonizationSettlementRead(state: PlanetColonizationState,
  record: RegionalOrCloudSettlementRecord, tier: SettlementTier | null): ColonizationSettlementRead {
  const transitionState = state.venusTransitions[record.id] ?? null;
  return {
    record,
    id: record.id,
    name: record.name,
    population: record.population,
    foundedYear: record.foundedYear,
    primaryFocus: record.primaryFocus,
    type: getColonizationSettlementType(record),
    tier,
    regionId: getColonizationSettlementRegionId(record),
    plannedRegionId: transitionState?.destinationRegionId ?? null,
    isCapital: state.capitalSettlementId === record.id,
    cloudSettlementState: record.kind === 'cloud'
      ? state.cloudSettlementOperatingStates[record.id] ?? 'natural_buoyancy' : null,
    transitionState,
  };
}
