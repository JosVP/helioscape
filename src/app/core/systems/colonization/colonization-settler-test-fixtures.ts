import focusData from '../../../../../public/data/colonization/settlement-focuses.json';
import sharedData from '../../../../../public/data/colonization/shared.json';
import type { CloudProjectSettlerTarget, HypotheticalSettlerFlight,
  OrdinaryFoundingSettlerTarget, PreparedUnfundedSettlerDraft } from '../../models/colonization-settler.model';
import type { SettlerTargetAvailabilityQuery } from '../../models/colonization-settler-target-query.model';
import type { CloudSettlementRecord, OrdinarySettlementRecord } from '../../models/colonization-settlement.model';
import type { RegionReachGraph } from '../../models/colonization-reach.model';
import { isSettlementFocusDefinitions } from '../../models/colonization-focus.validation';
import { isSettlerInvestmentPresets, isSettlerNamePolicy } from '../../models/colonization-settler-definitions.validation';

export function ordinarySettlerTarget(): OrdinaryFoundingSettlerTarget {
  return { kind: 'ordinary_founding', planetId: 'mars', projectId: 'project-b',
    settlementId: 'future-b', settlementName: 'New Horizon', regionId: 'b', environment: 'surface',
    primaryFocus: 'agriculture', investmentPresetId: 'standard' };
}

export function cloudSettlerTarget(): CloudProjectSettlerTarget {
  return { kind: 'cloud_project', planetId: 'venus', projectId: 'project-cloud',
    settlementId: 'future-cloud', name: 'Cloud Horizon', siteId: 'sky-b',
    primaryFocus: 'city', investmentPresetId: 'accelerated' };
}

export function settlerDraft(): PreparedUnfundedSettlerDraft {
  return { id: 'draft-1', target: ordinarySettlerTarget(), settlers: 7 };
}

export function settlerFlight(): HypotheticalSettlerFlight {
  return { id: 'flight-1', allocationId: 'departed-1', target: {
    kind: 'existing_settlement', planetId: 'mars', settlementId: 'home' }, settlers: 11,
  launchedYear: 2100, arrivalYear: 2102, propulsionMode: 'chemical' };
}

export function ordinarySettlerResident(): OrdinarySettlementRecord {
  return { id: 'home', kind: 'ordinary', planetId: 'mars', name: 'Home', population: 19,
    regionId: 'a', environment: 'surface', primaryFocus: 'city', foundedYear: 2000, secondaryFocus: null,
    progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } } };
}

export function cloudSettlerResident(): CloudSettlementRecord {
  return { id: 'home', kind: 'cloud', planetId: 'venus', name: 'Cloud Home', population: 23,
    siteId: 'sky-a', primaryFocus: 'agriculture', foundedYear: 2000,
    progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } } };
}

/** Synthetic chain tests reach only. Not a production geography or approval fixture. */
export function settlerReachGraph(world: 'mars' | 'venus' = 'mars'): RegionReachGraph {
  return { planetId: world, regions: ['a', 'b', 'c', 'd', 'e'].map((id, index, ids) => ({
    id, planetId: world, neighborRegionIds: ids.filter((_, other) => Math.abs(other - index) === 1),
  })) };
}

export function ordinarySettlerQuery(): SettlerTargetAvailabilityQuery {
  const focuses: unknown = structuredClone(focusData);
  const presets: unknown = structuredClone(sharedData.investmentPresets);
  const policy: unknown = structuredClone(sharedData.identity);
  if (!isSettlementFocusDefinitions(focuses) || !isSettlerInvestmentPresets(presets)
    || !isSettlerNamePolicy(policy)) throw new Error('Invalid actual definition fixture');
  const target = ordinarySettlerTarget();
  return { target, settlements: [ordinarySettlerResident()],
    pendingOrdinaryProjects: [{ target: { ...target }, reservationId: 'claim-b' }], pendingCloudProjects: [],
    ordinaryReach: { graph: settlerReachGraph(), state: {
      residents: [{ id: 'home', kind: 'ordinary', planetId: 'mars', regionId: 'a' }],
      reservations: [{ id: 'claim-b', kind: 'ordinary_founding', planetId: 'mars', regionId: 'b' }],
    } }, ordinaryEnvironmentPermission: { planetId: 'mars', regionId: 'b', environment: 'surface',
      eligibility: { eligible: true } }, focusDefinitions: focuses, cloudSites: [],
    investmentPresets: presets, namePolicy: policy };
}

export function cloudSettlerQuery(): SettlerTargetAvailabilityQuery {
  const base = ordinarySettlerQuery();
  const target = cloudSettlerTarget();
  return { ...base, target, settlements: [cloudSettlerResident()], pendingOrdinaryProjects: [],
    pendingCloudProjects: [{ target: { ...target } }], ordinaryReach: null, ordinaryEnvironmentPermission: null,
    cloudSites: ['sky-a', 'sky-b'].map(id => ({ kind: 'cloud_site', id, planetId: 'venus',
      characteristics: { fertility: 3, habitability: 3, minerals: 0 }, allowedFocuses: ['agriculture', 'city'] })) };
}