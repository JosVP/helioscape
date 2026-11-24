import type { CloudSiteAvailabilityResult, PreparedCloudSiteReservationResult } from '../../models/colonization-prepared-cloud-claim.model';
import { isPreparedCloudSiteQuery } from '../../models/colonization-prepared-cloud-claim.validation';
import { hasSameSettlerTarget } from '../../models/colonization-settler-target-facts';
import { isSettlementFocusPermitted } from '../../models/colonization-focus.validation';
import { freezeColonizationContracts } from '../../services/data/colonization-contract-freeze';
import { normalizeSettlementName, validateSettlementName } from './settlement-name';

/** Structural readiness, not a new admission filter for already-owned full targets. */
export function getCloudSiteAvailability(input: unknown): CloudSiteAvailabilityResult {
  if (!isPreparedCloudSiteQuery(input)) return Object.freeze({ status: 'rejected', reason: 'invalid_input' });
  const target = input.target;
  const own = input.pendingCloudProjects.find(claim => claim.target.projectId === target.projectId);
  if (own && !hasSameSettlerTarget(own.target, target)) {
    return Object.freeze({ status: 'blocked', reason: 'pending_claim_mismatch' });
  }
  if (input.cloudSites === null) return Object.freeze({ status: 'approval_required', reason: 'cloud_sites' });
  if (input.focusDefinitions === null) return Object.freeze({ status: 'approval_required', reason: 'focus_definitions' });
  if (input.investmentPresets === null) return Object.freeze({ status: 'approval_required', reason: 'investment_presets' });
  if (input.namePolicy === null) return Object.freeze({ status: 'approval_required', reason: 'name_policy' });
  const site = input.cloudSites.find(item => item.id === target.siteId);
  if (!site) return Object.freeze({ status: 'blocked', reason: 'unknown_site' });
  const focus = input.focusDefinitions.find(item => item.id === target.primaryFocus);
  if (!focus || !isSettlementFocusPermitted(focus, 'venus', 'cloud')
    || !site.allowedFocuses.includes(target.primaryFocus)) {
    return Object.freeze({ status: 'blocked', reason: 'focus_not_permitted' });
  }
  if (!input.investmentPresets.some(item => item.id === target.investmentPresetId)) {
    return Object.freeze({ status: 'blocked', reason: 'unknown_investment_preset' });
  }
  if (!validateSettlementName(target.name, input.namePolicy).isValid) {
    return Object.freeze({ status: 'blocked', reason: 'invalid_name' });
  }
  if (own) return Object.freeze({ status: 'available' });
  if (input.pendingOrdinaryProjects.some(claim => claim.target.projectId === target.projectId)) {
    return Object.freeze({ status: 'blocked', reason: 'duplicate_identity' });
  }
  if (input.settlements.some(record => record.kind === 'cloud' && record.siteId === target.siteId)) {
    return Object.freeze({ status: 'blocked', reason: 'occupied' });
  }
  if (input.pendingCloudProjects.some(claim => claim.target.siteId === target.siteId)) {
    return Object.freeze({ status: 'blocked', reason: 'reserved' });
  }
  if (input.settlements.some(record => record.id === target.settlementId)
    || input.pendingOrdinaryProjects.some(claim => claim.target.settlementId === target.settlementId)
    || input.pendingCloudProjects.some(claim => claim.target.settlementId === target.settlementId)) {
    return Object.freeze({ status: 'blocked', reason: 'duplicate_identity' });
  }
  const nameKey = (name: string): string => normalizeSettlementName(name).toLocaleLowerCase();
  if (input.settlements.some(record => nameKey(record.name) === nameKey(target.name))
    || input.pendingOrdinaryProjects.some(claim => nameKey(claim.target.settlementName) === nameKey(target.name))
    || input.pendingCloudProjects.some(claim => nameKey(claim.target.name) === nameKey(target.name))) {
    return Object.freeze({ status: 'blocked', reason: 'duplicate_name' });
  }
  return Object.freeze({ status: 'available' });
}

export function reservePreparedCloudSite(input: unknown): PreparedCloudSiteReservationResult {
  const result = getCloudSiteAvailability(input);
  if (result.status !== 'available') return result;
  if (!isPreparedCloudSiteQuery(input)) return Object.freeze({ status: 'rejected', reason: 'invalid_input' });
  const changed = !input.pendingCloudProjects.some(claim => claim.target.projectId === input.target.projectId);
  const claims = changed ? [...input.pendingCloudProjects, { target: input.target }] : input.pendingCloudProjects;
  return freezeColonizationContracts({ status: 'proposed', funding: 'unfunded', changed,
    pendingCloudProjects: structuredClone(claims) });
}