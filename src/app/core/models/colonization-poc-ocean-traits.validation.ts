import type { ColonizationPlanetDefinition } from './colonization.model';
import type { PocOceanTraitAlternatives, PocOceanTraitOverride, PocOceanTraitStars } from './colonization-geography.model';
import type { PhasePathVariant } from './terraforming.model';

export function parsePocOceanTraits(value: unknown,
  definition: ColonizationPlanetDefinition): PocOceanTraitAlternatives {
  if (!isRecord(value) || !hasKeys(value, ['purpose', 'notice', 'defaultSource', 'overrides'])
    || value['purpose'] !== 'poc' || value['defaultSource'] !== 'phase_projection'
    || typeof value['notice'] !== 'string' || !value['notice'].trim()
    || !Array.isArray(value['overrides'])) throw new TypeError('Invalid provisional ocean trait alternatives');
  const overrides = Array.from(value['overrides'], (entry: unknown) => parseOverride(entry, definition));
  const identities = overrides.map(entry => identity(entry.regionId, entry.phaseId,
    entry.pathVariant, entry.requiredChoiceIds));
  if (new Set(identities).size !== identities.length) throw new Error('Duplicate provisional ocean trait alternative');
  return { purpose: 'poc', notice: value['notice'], defaultSource: 'phase_projection', overrides };
}

function parseOverride(value: unknown, definition: ColonizationPlanetDefinition): PocOceanTraitOverride {
  if (!isRecord(value) || !hasKeys(value, ['regionId', 'phaseId', 'dry', 'submerged'],
    ['pathVariant', 'requiredChoiceIds']) || typeof value['regionId'] !== 'string'
    || typeof value['phaseId'] !== 'string') throw new TypeError('Invalid provisional ocean trait override');
  const variant = value['pathVariant'];
  if (variant !== undefined && variant !== 'default' && variant !== 'wild_venus'
    && variant !== 'europa_impact') throw new TypeError('Invalid provisional ocean trait path');
  const choices = value['requiredChoiceIds'];
  if (choices !== undefined && (!Array.isArray(choices) || !Array.from(choices).every(id =>
    typeof id === 'string' && id.trim().length > 0) || new Set(choices).size !== choices.length)) {
    throw new TypeError('Invalid provisional ocean trait choices');
  }
  const requiredChoiceIds = choices as string[] | undefined;
  const region = definition.regions.find(item => item.id === value['regionId']);
  const match = region?.projections.filter(item => identity(region.id, item.phaseId,
    item.pathVariant, item.requiredChoiceIds) === identity(region.id, value['phaseId'] as string,
    variant as PhasePathVariant | undefined, requiredChoiceIds));
  if (match?.length !== 1) throw new Error('Provisional ocean traits must identify one region projection');
  return { regionId: value['regionId'], phaseId: value['phaseId'],
    ...(variant !== undefined ? { pathVariant: variant } : {}),
    ...(requiredChoiceIds !== undefined ? { requiredChoiceIds } : {}),
    dry: parseStars(value['dry']), submerged: parseStars(value['submerged']) };
}

function parseStars(value: unknown): PocOceanTraitStars {
  if (!isRecord(value) || !hasKeys(value, ['fertilityStars', 'habitabilityStars'])
    || !isStar(value['fertilityStars']) || !isStar(value['habitabilityStars'])) {
    throw new RangeError('Invalid provisional ocean trait stars');
  }
  return { fertilityStars: value['fertilityStars'], habitabilityStars: value['habitabilityStars'] };
}

function isStar(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value <= 5;
}

function hasKeys(value: Record<string, unknown>, required: readonly string[], optional: readonly string[] = []): boolean {
  return required.every(key => Object.hasOwn(value, key))
    && Object.keys(value).every(key => required.includes(key) || optional.includes(key));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function oceanTraitIdentity(regionId: string, phaseId: string,
  variant?: PhasePathVariant, choices?: readonly string[]): string {
  return JSON.stringify([regionId, phaseId, variant ?? null, [...choices ?? []].sort()]);
}

const identity = oceanTraitIdentity;
