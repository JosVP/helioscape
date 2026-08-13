import type { ResourceStore } from '@app/core/models';

export function addColonizationResources(left: Readonly<ResourceStore>,
  right: Readonly<ResourceStore>): ResourceStore {
  return { commonOre: left.commonOre + right.commonOre,
    rareMetals: left.rareMetals + right.rareMetals,
    polarVolatiles: left.polarVolatiles + right.polarVolatiles };
}
