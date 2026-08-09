import type { PlanetTerraformingState } from '@app/core/models';
import {
  VENUS_SHADE_PANELS_REQUIRED,
  VENUS_TERMINATOR_MIRROR_PANELS,
} from '@app/core/systems/dyson.config';

export interface DysonAllocationSnapshot {
  readonly shadeBorrowed: boolean;
  readonly shadeDedicated: boolean;
  readonly mirrorsBorrowed: boolean;
  readonly mirrorsDedicated: boolean;
  readonly shadePanels: number;
  readonly mirrorPanels: number;
  readonly growthPanels: number;
  readonly allocatedPanels: number;
  readonly requiredAllocatedPanels: number;
}

export function buildDysonAllocationSnapshot(
  totalPanels: number,
  terraforming: Readonly<Record<string, PlanetTerraformingState>>,
): DysonAllocationSnapshot {
  const venus = terraforming['venus'];
  const choices = venus?.activeChoiceIds ?? [];
  const options = venus?.activeAlwaysAvailableIds ?? [];
  const flags = venus?.stateFlags ?? {};
  const shadeDedicated = choices.includes('venus_p1_dedicated_mirror');
  const shadeBorrowed = choices.includes('venus_p1_dyson_redeploy') && !shadeDedicated;
  const mirrorsDedicated = options.includes('venus_aa_daynight_mirrors');
  const mirrorsBorrowed = venus?.venusOpeningDecision === 'wild'
    && flags['venus_terminator_mirror_panels_borrowed'] === true
    && !mirrorsDedicated;
  const shadePanels = shadeBorrowed ? Math.min(totalPanels, VENUS_SHADE_PANELS_REQUIRED) : 0;
  const mirrorPanels = mirrorsBorrowed
    ? Math.min(Math.max(0, totalPanels - shadePanels), VENUS_TERMINATOR_MIRROR_PANELS)
    : 0;
  const allocatedPanels = shadePanels + mirrorPanels;
  return {
    shadeBorrowed, shadeDedicated, mirrorsBorrowed, mirrorsDedicated, shadePanels, mirrorPanels,
    allocatedPanels,
    growthPanels: Math.max(0, totalPanels - allocatedPanels),
    requiredAllocatedPanels:
      (shadeBorrowed ? VENUS_SHADE_PANELS_REQUIRED : 0)
      + (mirrorsBorrowed ? VENUS_TERMINATOR_MIRROR_PANELS : 0),
  };
}
