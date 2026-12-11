import type { RegionSizeAreaMember, RegionSizeGroupResult,
  UnavailableRegionSizeGroup } from '../../models/colonization-region-normalization.model';
import type { ReadyRegionSizeRead, RegionNormalizationGroup,
  RegionNormalizationMembership, RegionSizeCategory,
  RegionSizeUnavailableReason } from '../../models/colonization-region-size.model';
import { hasContractKeys, isContractArray, isContractObject } from '../../models/colonization-contract-validation';
import { isRegionNormalizationGroup, isRegionNormalizationMembership,
  isRegionSizeSteradians, isRegionSizeTuning } from '../../models/colonization-region-size.validation';

const identityKeys = ['mapId', 'planetId', 'regionId', 'groupId'];

function hasMemberIdentity(value: unknown): value is RegionNormalizationMembership & Record<string, unknown> {
  return isContractObject(value) && hasContractKeys(value, identityKeys, ['steradians'])
    && isRegionNormalizationMembership({ mapId: value['mapId'], planetId: value['planetId'],
      regionId: value['regionId'], groupId: value['groupId'] });
}

function unavailable(group: RegionNormalizationGroup,
  reason: RegionSizeUnavailableReason): UnavailableRegionSizeGroup {
  return Object.freeze({ status: 'unavailable', group, reason });
}

/** Linear quantile at (n - 1) * p, over exact sorted raw areas. */
function quantile(sorted: readonly number[], probability: number): number | undefined {
  const position = (sorted.length - 1) * probability;
  const index = Math.floor(position);
  const lower = sorted[index];
  const upper = sorted[Math.ceil(position)];
  // Subnormal positive differences cannot support ordinary relative interpolation
  // precision: a weighted increment can underflow before addition. Reject instead
  // of silently moving a mathematical cut to an endpoint. Equal areas need no
  // interpolation, so equal subnormal groups remain valid Medium reads.
  const difference = upper - lower;
  if (difference > 0 && difference < Number.MIN_VALUE / Number.EPSILON) return undefined;
  return lower + difference * (position - index);
}

/** Relative-only comparison: 64 machine epsilons times the larger raw magnitude.
 * No absolute epsilon, rounding, multiplier ordering or region-ID tie-break. A difference
 * within this precision is equality at either cut and therefore Medium. At subnormal
 * magnitudes the tolerance may itself round to zero; no artificial area floor is added.
 */
function compareAreas(left: number, right: number): number {
  const tolerance = 64 * Number.EPSILON * Math.max(Math.abs(left), Math.abs(right));
  const difference = left - right;
  return Math.abs(difference) <= tolerance ? 0 : Math.sign(difference);
}

function category(area: number, lower: number, upper: number): RegionSizeCategory {
  if (compareAreas(area, lower) < 0) return 'small';
  if (compareAreas(area, upper) > 0) return 'large';
  return 'medium';
}

/** Derives one COMPLETE ordinary group without mutation or authority inference.
 * @throws TypeError for an invalid group (including an empty/duplicate roster), since
 * no valid group identity exists to attach an unavailable result to. Other invalid
 * inputs return unavailable: malformed/foreign/duplicate/missing membership is
 * incomplete-group; missing/nonpositive/nonfinite/>4*pi area is invalid-area;
 * invalid tuning is invalid-tuning; an unrepresentable ratio is unsupported-precision.
 * Validation precedence is group, tuning, complete identities, areas, arithmetic.
 * Results and every nested copy are frozen; input member order is preserved in reads.
 */
export function deriveRegionSizeGroup(group: unknown, members: unknown,
  tuning: unknown): RegionSizeGroupResult {
  if (!isRegionNormalizationGroup(group)) throw new TypeError('Invalid region normalization group');
  const copiedGroup: RegionNormalizationGroup = Object.freeze({ ...group,
    regionIds: Object.freeze([...group.regionIds]) });
  if (!isRegionSizeTuning(tuning)) return unavailable(copiedGroup, 'invalid-tuning');
  if (!isContractArray(members) || members.length !== copiedGroup.regionIds.length
    || !members.every(hasMemberIdentity)) return unavailable(copiedGroup, 'incomplete-group');
  const expected = new Set(copiedGroup.regionIds);
  const seen = new Set<string>();
  const copiedMembers: RegionSizeAreaMember[] = [];
  for (const member of members) {
    const regionId = member.regionId;
    if (!expected.has(regionId) || seen.has(regionId)
      || member['mapId'] !== copiedGroup.mapId || member['planetId'] !== copiedGroup.planetId
      || member['groupId'] !== copiedGroup.id) return unavailable(copiedGroup, 'incomplete-group');
    seen.add(regionId);
  }
  for (const member of members) {
    const steradians = member['steradians'];
    if (!isRegionSizeSteradians(steradians)) return unavailable(copiedGroup, 'invalid-area');
    copiedMembers.push({ mapId: copiedGroup.mapId, planetId: copiedGroup.planetId,
      groupId: copiedGroup.id, regionId: member.regionId, steradians });
  }
  const sorted = copiedMembers.map(member => member.steradians).sort((left, right) => left - right);
  const medianSteradians = quantile(sorted, 1 / 2);
  const lowerCutSteradians = quantile(sorted, 1 / 3);
  const upperCutSteradians = quantile(sorted, 2 / 3);
  if (medianSteradians === undefined || lowerCutSteradians === undefined || upperCutSteradians === undefined) {
    return unavailable(copiedGroup, 'unsupported-precision');
  }
  const regions: ReadyRegionSizeRead[] = [];
  for (const member of copiedMembers) {
    const ratio = member.steradians / medianSteradians;
    // Reject ratio underflow/overflow before sqrt; no sqrt(area)/sqrt(median) fallback.
    if (!Number.isFinite(ratio) || ratio <= 0) return unavailable(copiedGroup, 'unsupported-precision');
    const multiplier = Math.min(tuning.maximumMultiplier,
      Math.max(tuning.minimumMultiplier, Math.sqrt(ratio)));
    regions.push(Object.freeze({ ...member, status: 'ready', medianSteradians, multiplier,
      category: category(member.steradians, lowerCutSteradians, upperCutSteradians) }));
  }
  return Object.freeze({ status: 'ready', group: copiedGroup, medianSteradians,
    lowerCutSteradians, upperCutSteradians, regions: Object.freeze(regions) });
}