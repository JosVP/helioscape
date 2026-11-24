import type { ColonizationContractManifest } from './colonization-contract-manifest.model';
import { hasContractKeys, isContractObject } from './colonization-contract-validation';

export function isColonizationContractPath(value: unknown): value is string {
  return typeof value === 'string'
    && /^\/data\/colonization\/(?:[a-z0-9]+(?:-[a-z0-9]+)*\/)*[a-z0-9]+(?:-[a-z0-9]+)*\.json$/.test(value);
}

export function isColonizationContractManifest(value: unknown): value is ColonizationContractManifest {
  const keys = ['economy', 'profiles', 'focuses', 'cloudSites'];
  return isContractObject(value) && hasContractKeys(value, keys)
    && keys.every(key => isColonizationContractPath(value[key]))
    && new Set(keys.map(key => value[key])).size === keys.length;
}