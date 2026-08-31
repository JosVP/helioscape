import type {
  AlwaysAvailableOption,
  TerraformingBoost,
} from '@app/core/models';

export interface BoostVM {
  readonly boost: TerraformingBoost;
  readonly isActive: boolean;
  readonly affordable: boolean;
  readonly phaseId: string;
  readonly deliveryProgress: number | null;
}

export interface AlwaysAvailableVM {
  readonly option: AlwaysAvailableOption;
  readonly count: number;
  readonly lockedReason: string | null;
  readonly affordable: boolean;
  readonly canQueueRequirements: boolean;
  readonly isDysonShade: boolean;
  readonly isActive: boolean;
  readonly deliveryProgress: number | null;
}

export function getAlwaysAvailableLockedReason(
  option: AlwaysAvailableOption,
  completedPhaseIds: string[],
  activeChoiceIds: string[],
  allCrossFlags: Set<string>,
  solarDayEarthDays?: number,
): string | null {
  if (
    option.minimumSolarDayEarthDays !== undefined &&
    (solarDayEarthDays ?? 0) < option.minimumSolarDayEarthDays
  ) {
    return 'Available only while the planet retains a long solar day';
  }
  const missingPhases = (option.prerequisitePhaseIds ?? []).filter(
    (id) => !completedPhaseIds.includes(id),
  );
  if (missingPhases.length > 0) {
    return `Requires phase${missingPhases.length > 1 ? 's' : ''}: ${missingPhases.join(', ')}`;
  }
  const missingChoices = (option.prerequisiteChoiceIds ?? []).filter(
    (id) => !activeChoiceIds.includes(id),
  );
  if (missingChoices.length > 0) {
    return `Requires choice${missingChoices.length > 1 ? 's' : ''}: ${missingChoices.join(', ')}`;
  }
  const missingFlags = (option.prerequisiteCrossFlags ?? []).filter(
    (flag) => !allCrossFlags.has(flag),
  );
  return missingFlags.length > 0 ? 'Prerequisite conditions not met' : null;
}
