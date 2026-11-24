import type { SettlerTargetAvailabilityResult } from '../../models/colonization-settler-target-query.model';
import { isSettlerTargetAvailabilityQuery } from '../../models/colonization-settler-target-query.validation';
import { hasSameSettlerTarget } from '../../models/colonization-settler-target-facts';
import { isSettlementFocusPermitted } from '../../models/colonization-focus.validation';
import { getRegionFoundingEligibility } from './colonization-reach';
import { validateSettlementName } from './settlement-name';

/** Pure target readiness only. No D2 approval, funding receipt, dispatch, mutation,
 * availability grant or launch window. Latest existing records resolve by world + ID;
 * resident names/populations never become copied arrival-target metadata.
 */
export function getSettlerTargetAvailability(input: unknown): SettlerTargetAvailabilityResult {
  if (!isSettlerTargetAvailabilityQuery(input)) return Object.freeze({ status: 'rejected', reason: 'invalid_input' });
  const target = input.target;
  if (target.kind === 'existing_settlement') return Object.freeze(input.settlements.some(record =>
    record.planetId === target.planetId && record.id === target.settlementId)
    ? { status: 'available' } : { status: 'blocked', reason: 'unknown_settlement' });
  const claim = target.kind === 'ordinary_founding'
    ? input.pendingOrdinaryProjects.find(item => item.target.projectId === target.projectId)
    : input.pendingCloudProjects.find(item => item.target.projectId === target.projectId);
  if (!claim) return Object.freeze({ status: 'blocked', reason: 'pending_claim_missing' });
  if (!hasSameSettlerTarget(target, claim.target)) {
    return Object.freeze({ status: 'blocked', reason: 'pending_claim_mismatch' });
  }
  if (input.focusDefinitions === null) return Object.freeze({ status: 'approval_required', reason: 'focus_definitions' });
  if (input.investmentPresets === null) return Object.freeze({ status: 'approval_required', reason: 'investment_presets' });
  if (input.namePolicy === null) return Object.freeze({ status: 'approval_required', reason: 'name_policy' });
  const focus = input.focusDefinitions.find(item => item.id === target.primaryFocus);
  if (!focus || !isSettlementFocusPermitted(focus, target.planetId,
    target.kind === 'ordinary_founding' ? target.environment : 'cloud')) {
    return Object.freeze({ status: 'blocked', reason: 'focus_not_permitted' });
  }
  if (!input.investmentPresets.some(item => item.id === target.investmentPresetId)) {
    return Object.freeze({ status: 'blocked', reason: 'unknown_investment_preset' });
  }
  const name = target.kind === 'ordinary_founding' ? target.settlementName : target.name;
  if (!validateSettlementName(name, input.namePolicy).isValid) {
    return Object.freeze({ status: 'blocked', reason: 'invalid_name' });
  }
  if (target.kind === 'cloud_project') {
    if (input.cloudSites === null) return Object.freeze({ status: 'approval_required', reason: 'cloud_sites' });
    const site = input.cloudSites.find(item => item.id === target.siteId);
    return Object.freeze(site && site.allowedFocuses.includes(target.primaryFocus)
      ? { status: 'available' } : { status: 'blocked', reason: 'unknown_site' });
  }
  if (input.ordinaryReach === null) return Object.freeze({ status: 'approval_required', reason: 'reach_facts' });
  if (input.ordinaryEnvironmentPermission === null) {
    return Object.freeze({ status: 'approval_required', reason: 'environment_permission' });
  }
  const permission = input.ordinaryEnvironmentPermission;
  if (permission.planetId !== target.planetId || permission.regionId !== target.regionId
    || permission.environment !== target.environment) {
    return Object.freeze({ status: 'blocked', reason: 'environment_ineligible' });
  }
  const ownedClaim = input.pendingOrdinaryProjects.find(item => item.target.projectId === target.projectId);
  // Query guard proved complete payload and reservation ID/kind/world/region ownership.
  // This fresh hypothetical view removes exactly that claim; all other blockers remain.
  if (!ownedClaim) return Object.freeze({ status: 'blocked', reason: 'pending_claim_missing' });
  const reach = input.ordinaryReach;
  const eligibility = getRegionFoundingEligibility({ graph: reach.graph,
    state: { residents: reach.state.residents,
      reservations: reach.state.reservations.filter(item => item.id !== ownedClaim.reservationId) },
    request: { kind: 'ordinary_founding', planetId: target.planetId, regionId: target.regionId },
    environmentEligibility: () => permission.eligibility });
  return Object.freeze(eligibility.eligible ? { status: 'available' }
    : { status: 'blocked', reason: eligibility.reason });
}