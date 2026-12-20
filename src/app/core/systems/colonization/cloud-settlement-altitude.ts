import type {
  CloudSettlementConfig, CloudSettlementOperatingState, CloudSettlementRecord, PlanetTerraformingState,
} from '@app/core/models';
import { clamp } from '@app/shared/utils/math.utils';

export function getCloudSettlementAltitudeKm(settlement: CloudSettlementRecord,
  gameYear: number, terraforming: PlanetTerraformingState | undefined,
  config: CloudSettlementConfig, operatingState?: CloudSettlementOperatingState): number {
  if (operatingState === 'grounded') return 0;
  if (operatingState === 'submerged') return -1;
  if (!terraforming || terraforming.currentPhaseId !== 'venus_phase_2_co2_removal') {
    return config.altitude.initialKm;
  }
  const duration = Math.max(1, terraforming.effectivePhaseDuration);
  const progress = clamp((gameYear - terraforming.phaseStartYear) / duration, 0, 1);
  const altitude = config.altitude;
  const descentProgress = clamp(
    (progress - altitude.descentStartPhaseProgress) /
      Math.max(0.01, altitude.descentEndPhaseProgress - altitude.descentStartPhaseProgress),
    0, 1,
  );
  return altitude.initialKm
    + (altitude.minimumNaturalKm - altitude.initialKm) * descentProgress;
}
