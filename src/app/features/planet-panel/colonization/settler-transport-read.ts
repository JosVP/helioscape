import type {
  ColonizationState, ColonizationPlanetId, InvestmentPresetId, OrdinarySettlementEnvironment,
  SettlementFocus, SettlementType,
} from '@app/core/models';
import type { PreparedSettlerTarget } from '@app/core/models/colonization-settler.model';
import type { FundedSettlerAllocation } from '@app/core/models/colonization-settler-pool.model';
import type { RegionalOrCloudSettlementRecord } from '@app/core/models/colonization-settlement.model';
import type { ColonizationService } from '@app/core/systems/colonization.service';

const VENUS_ENVIRONMENTS: readonly OrdinarySettlementEnvironment[] =
  ['surface', 'coastal', 'underwater'];

export function getSettlerTransportLandingEnvironments(planetId: ColonizationPlanetId,
  regionId: string | null, unlockedTypes: readonly SettlementType[],
  colonization: Pick<ColonizationService, 'getVenusLandingEligibility'>):
  readonly OrdinarySettlementEnvironment[] {
  if (planetId !== 'venus' || !regionId) return [];
  return VENUS_ENVIRONMENTS.filter(environment => {
    const type = environment === 'underwater' ? 'marine' : 'surface';
    return unlockedTypes.includes(type) &&
      colonization.getVenusLandingEligibility(regionId, environment).status === 'eligible';
  });
}

export function getSettlerTransportFoundingEnvironment(input: {
  readonly planetId: ColonizationPlanetId;
  readonly selectedRegionId: string | null;
  readonly editedEnvironment: OrdinarySettlementEnvironment | null;
  readonly preparedEnvironment: OrdinarySettlementEnvironment | 'cloud' | null;
  readonly projectedSurfaceState: string | null;
  readonly selectedEnvironment: OrdinarySettlementEnvironment | null;
  readonly landingEnvironments: readonly OrdinarySettlementEnvironment[];
}): OrdinarySettlementEnvironment | null {
  if (input.editedEnvironment) return input.editedEnvironment;
  if (input.preparedEnvironment) {
    return input.preparedEnvironment === 'cloud' ? null : input.preparedEnvironment;
  }
  if (!input.selectedRegionId) return null;
  const projected = input.projectedSurfaceState === 'submerged' ? 'underwater'
    : input.projectedSurfaceState === 'coastal' ? 'coastal'
      : input.projectedSurfaceState === 'land' ? 'surface' : null;
  if (input.planetId !== 'venus') return projected;
  return input.selectedEnvironment && input.landingEnvironments.includes(input.selectedEnvironment)
    ? input.selectedEnvironment
    : projected && input.landingEnvironments.includes(projected) ? projected
      : input.landingEnvironments[0] ?? null;
}

export function buildSettlerTransportTarget(input: {
  readonly edited: FundedSettlerAllocation | null;
  readonly editedTargetSupported: boolean;
  readonly hasSelectionChanged: boolean;
  readonly settlement: RegionalOrCloudSettlementRecord | null;
  readonly planetId: ColonizationPlanetId;
  readonly selectedRegionId: string | null;
  readonly environment: OrdinarySettlementEnvironment | null;
  readonly focus: SettlementFocus | null;
  readonly focusPermitted: boolean;
  readonly preset: InvestmentPresetId | null;
  readonly name: string;
  readonly draftId: string;
}): PreparedSettlerTarget | null {
  const edited = input.edited?.target;
  if (edited && !input.hasSelectionChanged) {
    if (edited.kind === 'existing_settlement') return input.editedTargetSupported ? edited : null;
    if (edited.kind === 'ordinary_founding') return buildFoundingTarget(edited, input, false);
    return null;
  }
  if (input.settlement) return { kind: 'existing_settlement', planetId: input.planetId,
    settlementId: input.settlement.id };
  if (edited?.kind === 'ordinary_founding') return buildFoundingTarget(edited, input, true);
  if (!input.selectedRegionId || !input.environment || !input.focus || !input.focusPermitted ||
      !input.preset || !input.name.trim()) return null;
  return { kind: 'ordinary_founding', planetId: input.planetId,
    projectId: `${input.draftId}:project`, settlementId: `${input.draftId}:settlement`,
    settlementName: input.name.trim(), regionId: input.selectedRegionId,
    environment: input.environment, primaryFocus: input.focus, investmentPresetId: input.preset };
}

function buildFoundingTarget(target: Extract<PreparedSettlerTarget, { kind: 'ordinary_founding' }>,
  input: Parameters<typeof buildSettlerTransportTarget>[0], useSelectedRegion: boolean):
  PreparedSettlerTarget | null {
  const regionId = useSelectedRegion ? input.selectedRegionId : target.regionId;
  if (!regionId || !input.focus || !input.focusPermitted || !input.preset ||
      !input.environment || !input.name.trim()) return null;
  return { ...target, regionId, environment: input.environment, primaryFocus: input.focus,
    investmentPresetId: input.preset, settlementName: input.name.trim() };
}

export function isCloudProjectReady(target: PreparedSettlerTarget,
  state: ColonizationState): boolean {
  if (target.kind !== 'cloud_project') return false;
  const project = state.venus.cloudSettlementProjects[target.projectId];
  return !!project && project.requiredComponentIds.length > 0 &&
    project.requiredComponentIds.every(id => project.completedComponentIds.includes(id));
}

export function isSupportedSettlerTarget(target: PreparedSettlerTarget,
  state: ColonizationState): boolean {
  if (target.kind === 'ordinary_founding') return true;
  if (target.kind === 'existing_settlement') {
    return !!state[target.planetId].settlements[target.settlementId];
  }
  const project = state.venus.cloudSettlementProjects[target.projectId];
  return !!project && project.id === target.settlementId && project.name === target.name
    && project.siteId === target.siteId && project.primaryFocus === target.primaryFocus
    && project.investmentPresetId === target.investmentPresetId
    && project.settlersCommitted > 0;
}

export function getSettlerTransportTargetName(target: PreparedSettlerTarget,
  state: ColonizationState): string {
  return target.kind === 'ordinary_founding' ? target.settlementName
    : target.kind === 'cloud_project' ? target.name
      : state[target.planetId].settlements[target.settlementId]?.name ?? target.settlementId;
}
