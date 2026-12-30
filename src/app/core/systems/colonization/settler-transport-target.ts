import type { ColonizationState, ResourceStore } from '@app/core/models';
import type { OrdinaryFoundingSettlerTarget, PreparedSettlerTarget } from '../../models/colonization-settler.model';
import type { OrdinaryReachReservation } from '../../models/colonization-reach.model';
import type { FundedCommandContext } from '../../services/game-state/colonization-funded-command';
import { isPreparedSettlerTarget, getSettlerTargetIdentity } from '../../models/colonization-settler.validation';
import { isSettlementFocusPermitted } from '../../models/colonization-focus.validation';
import { getCurrentOrdinaryRegionEligibility } from './colonization-current-reach';
import { getCurrentColonizationProjection } from './colonization-service-lookups';
import { getCurrentSettlementTier } from './colonization-current-tier';
import { getCloudSettlementTier } from './colonization-tier';
import { createFoundingSupportCandidate, getFundedFoundingCost } from './colonization-founding-support';
import type { FoundingSupportQuoteInput } from './colonization-founding-support';
import { validateSettlementName } from './settlement-name';
import { getVenusLandingEligibility } from './colonization-venus-landing';
import { getTerminatorReservedRouteRegionIds } from './colonization-terminator-route-reservation';
import { getPreparedTerminatorCapacity } from './colonization-prepared-terminator-capacity';
import { getReservedIncomingResidents } from './colonization-cloud-growth-reservations';
import { isTerminatorConstructionProject } from '../../models/colonization-terminator-construction.validation';
import { isResearchOutpostIdentityReserved } from '../../models/colonization-outpost-world';
import { deriveOceanRegionGeography, getOceanGeographyInput } from './colonization-ocean-geography';
import { molecularFabricationMultiplier } from '../../models/mercury-payment';

export function transportClaims(state: ColonizationState, planetId: 'mars' | 'venus',
  excludedId?: string): OrdinaryReachReservation[] {
  const contracts = [
    ...state.earthSettlerPool.allocations.map(item => ({ id: item.id, target: item.target })),
    ...state[planetId].earthSettlerTransits.map(item => ({ id: item.allocationId, target: item.target })),
    ...(planetId === 'venus' && state.venus.terminatorRelocation?.completedYear === null
      ? state.venus.terminatorRelocation.allocations.map((item, index) => ({
        id: `terminator-relocation:${state.venus.terminatorRelocation?.id}:${index}`,
        target: item.target,
      })) : []),
  ];
  return contracts.flatMap(({ id, target }) =>
    id !== excludedId && target.kind === 'ordinary_founding' && target.planetId === planetId
      ? [{ id: `transport:${id}`, kind: 'ordinary_founding' as const, planetId, regionId: target.regionId }]
      : []);
}

export function quoteTransport(context: FundedCommandContext, target: PreparedSettlerTarget,
  settlers: number, excludedId?: string, terminatorRelocation = false,
  captureSupport?: (input: FoundingSupportQuoteInput) => void): Readonly<ResourceStore> | null {
  if (!isPreparedSettlerTarget(target)) return null;
  const { state, data } = context;
  const planet = state[target.planetId];
  const shared = data.getColonizationShared();
  if (!planet.isUnlocked || !Number.isSafeInteger(settlers) || settlers <= 0 ||
      !terminatorRelocation && settlers % shared.settlerStep !== 0 ||
      target.kind !== 'existing_settlement' && settlers < shared.minimumFoundingSettlers) return null;
  const others = [
    ...state.earthSettlerPool.allocations.filter(item => item.id !== excludedId).map(item => item.target),
    ...(['mars', 'venus'] as const).flatMap(id =>
      state[id].earthSettlerTransits.filter(item => item.allocationId !== excludedId).map(item => item.target)),
  ];
  if (others.some(other => getSettlerTargetIdentity(other) === getSettlerTargetIdentity(target))) return null;
  const terminator = target.kind === 'existing_settlement'
    ? planet.terminatorCities[target.settlementId] : undefined;
  if (terminator && state.venus.terminatorRelocation?.completedYear === null) return null;
  if (terminator) return quoteTerminatorTransport(context, terminator, settlers, excludedId);
  if (target.kind === 'cloud_project') {
    const project = state.venus.cloudSettlementProjects[target.projectId];
    const site = data.getColonizationContractDefinitions().cloudSites
      .find(item => item.definition.id === target.siteId);
    const config = data.getColonizationPlanet('venus').cloudSettlements;
    if (!project || !config || !site || project.id !== target.projectId ||
        project.id !== target.settlementId || project.name !== target.name ||
        project.siteId !== target.siteId || project.primaryFocus !== target.primaryFocus ||
        project.investmentPresetId !== target.investmentPresetId ||
        project.settlersCommitted !== settlers || !site.definition.allowedFocuses.includes(target.primaryFocus) ||
        settlers > config.population.hardCapacity) return null;
    const tier = getCloudSettlementTier({ population: settlers, populationConfig: config.population });
    if (tier.status !== 'ready') return null;
    const contracts = data.getColonizationContractDefinitions();
    return supportCost({ residentCount: settlers, settlementTier: tier.tier,
      supportTuning: contracts.foundingSupport, importConversions: contracts.importConversions,
      fusionDrivesUnlocked: context.completedTechs.includes('earth_fusion_drives'),
      paymentMultiplier: molecularFabricationMultiplier(context.completedTechs, context.data) });
  }

  function quoteTerminatorTransport(context: FundedCommandContext,
    city: ColonizationState['venus']['terminatorCities'][string], settlers: number,
    excludedId?: string): Readonly<ResourceStore> | null {
    if (city.planetId !== 'venus' || city.id.length === 0) return null;
    const contracts = context.data.getColonizationContractDefinitions();
    const projects = Object.values(context.state.venus.terminatorProjects)
      .filter(item => item.kind === 'terminator_commission' && item.cityId === city.id);
    const project = projects.length === 1 ? projects[0] : undefined;
    if (!project || !isTerminatorConstructionProject(project, contracts.terminator?.definition)
      || project.completedYear !== city.commissionedYear || project.name !== city.name
      || project.routeId !== city.routeId) return null;
    const capacity = getPreparedTerminatorCapacity({
      definition: contracts.terminator?.definition ?? null, city, pendingExpansions: [],
    });
    const incoming = getReservedIncomingResidents(context.state, 'venus', city.id, excludedId);
    if (capacity.status !== 'ready' || incoming === null || city.population > capacity.value
      || incoming > capacity.value - city.population
      || settlers > capacity.value - city.population - incoming) return null;
    // The approved arrival price mirrors the base first-year invoice once, without a routine receipt.
    return supportCost({
      residentCount: settlers, settlementTier: 'pioneer',
      supportTuning: contracts.foundingSupport, importConversions: contracts.importConversions,
      fusionDrivesUnlocked: context.completedTechs.includes('earth_fusion_drives'),
      paymentMultiplier: molecularFabricationMultiplier(context.completedTechs, context.data),
    });
  }
  const settlement = target.kind === 'existing_settlement' ? planet.settlements[target.settlementId]
    : createFoundingSupportCandidate({ id: target.settlementId, name: target.settlementName,
      planetId: target.planetId, regionId: target.regionId, environment: target.environment,
      primaryFocus: target.primaryFocus, population: settlers, foundedYear: context.year });
  if (!settlement ||
      !Number.isSafeInteger(settlement.population + (target.kind === 'existing_settlement' ? settlers : 0))) return null;
  if (settlement.kind === 'cloud') {
    const config = data.getColonizationPlanet('venus').cloudSettlements?.population;
    const transition = state.venus.venusTransitions[settlement.id];
    if (!config || state.venus.cloudSettlementOperatingStates[settlement.id] === 'lost' ||
        settlement.population + settlers > config.hardCapacity ||
        transition?.status === 'committed' && transition.path !== 'remain_aloft') return null;
  }
  if (target.kind === 'ordinary_founding') {
    if (!data.getColonizationRegion(target.planetId, target.regionId)) return null;
    const ocean = context.oceanWorld
      ? getOceanGeographyInput(data, target.planetId, context.terraforming[target.planetId], context.oceanWorld)
      : undefined;
    const geography = ocean ? deriveOceanRegionGeography(ocean, target.regionId) : undefined;
    if (geography && target.environment !== 'underwater' && !geography.safeFromFutureFlooding) return null;
    if (geography && target.environment === 'underwater' && !geography.localWaterPresent) return null;
    if (isResearchOutpostIdentityReserved(state, target.settlementId)
      || isResearchOutpostIdentityReserved(state, target.projectId)) return null;
    if (target.planetId === 'venus') {
      const map = data.getColonizationPocGeography('venus');
      const landing = getVenusLandingEligibility({
        sites: map.venusLandingSites, regionId: target.regionId,
        ocean,
        environment: target.environment,
        access: target.environment === 'underwater' ? 'marine' : 'surface',
        terraforming: context.terraforming['venus'],
        europaImpacted: context.europaImpacted, completedTechs: context.completedTechs,
        phases: data.getTerraformingPlanet('venus').phases,
        reservedTerminatorRouteRegionIds: getTerminatorReservedRouteRegionIds(
          data.getColonizationContractDefinitions().terminator?.routeRegionIds ?? null, state.venus,
          context.terraforming['venus']?.activeAlwaysAvailableIds.includes('venus_aa_daynight_mirrors') ?? false,
          context.europaImpacted),
      });
      if (landing.status !== 'eligible') return null;
    }
    const type = target.environment === 'underwater' ? 'marine' : 'surface';
    const focus = data.getColonizationSettlementFocuses().find(item => item.id === target.primaryFocus);
    const projection = getCurrentColonizationProjection(data, context.terraforming[target.planetId],
      target.planetId, target.regionId, ocean);
    const environment = projection?.surfaceState === 'submerged' ? 'underwater'
      : projection?.surfaceState === 'coastal' ? 'coastal' : 'surface';
    const environmentMatchesProjection = target.planetId === 'venus' || environment === target.environment ||
      environment === 'coastal' && target.environment === 'surface';
    if (!projection || !environmentMatchesProjection || !planet.unlockedSettlementTypes.includes(type) ||
        !focus || !isSettlementFocusPermitted(focus, target.planetId, target.environment) ||
        !shared.investmentPresets.some(item => item.id === target.investmentPresetId) ||
        planet.commitments.some(item => item.id === target.projectId || item.settlementId === target.settlementId) ||
        Object.hasOwn(planet.settlements, target.settlementId) ||
        Object.hasOwn(planet.terminatorCities, target.settlementId) ||
        Object.hasOwn(planet.researchOutposts, target.settlementId)) return null;
    const otherFoundings = others.filter((item): item is OrdinaryFoundingSettlerTarget =>
      item.kind === 'ordinary_founding' && item.planetId === target.planetId);
    if (otherFoundings.some(item => item.settlementId === target.settlementId || item.projectId === target.projectId)) return null;
    const names = [...Object.values(planet.settlements).map(item => item.name),
      ...planet.commitments.flatMap(item => item.kind === 'founding' ? [item.settlementName] : []),
      ...otherFoundings.map(item => item.settlementName)];
    if (!validateSettlementName(target.settlementName, shared.identity, names).isValid) return null;
    const map = data.getColonizationPocGeography(target.planetId);
    if (!getCurrentOrdinaryRegionEligibility({ planetId: map.planetId, regions: map.regions },
      planet, target.regionId, undefined, transportClaims(state, target.planetId, excludedId)).eligible) return null;
  }
  const definition = data.getColonizationPlanet(target.planetId);
  const tier = settlement.kind === 'cloud' && definition.cloudSettlements
    ? getCloudSettlementTier({ population: settlement.population,
      populationConfig: definition.cloudSettlements.population })
    : getCurrentSettlementTier(settlement, definition, context.terraforming[target.planetId], data,
      context.oceanWorld ? getOceanGeographyInput(data, target.planetId,
        context.terraforming[target.planetId], context.oceanWorld) : undefined);
  if (!tier || tier.status !== 'ready') return null;
  const contracts = data.getColonizationContractDefinitions();
  return supportCost({ residentCount: settlers, settlementTier: tier.tier,
    supportTuning: contracts.foundingSupport, importConversions: contracts.importConversions,
    fusionDrivesUnlocked: context.completedTechs.includes('earth_fusion_drives'),
    paymentMultiplier: molecularFabricationMultiplier(context.completedTechs, context.data) });

  function supportCost(input: FoundingSupportQuoteInput): Readonly<ResourceStore> | null {
    const quote = getFundedFoundingCost(input);
    if (quote) captureSupport?.(input);
    return quote;
  }
}
