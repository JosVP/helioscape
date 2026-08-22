import type { ResourceStore, SettlementDevelopmentStage } from '@app/core/models';

export function formatColonizationPopulation(value: number): string {
  return Math.floor(value).toLocaleString();
}

export function formatColonizationStage(value: SettlementDevelopmentStage | null): string {
  return value ? value.replaceAll('_', ' ').replace(/^./, (letter) => letter.toUpperCase())
    : 'Complete';
}

export function formatColonizationStars(value: number): string {
  return `${'★'.repeat(value)}${'☆'.repeat(5 - value)}`;
}

export function formatProjectionSurfaceLabel(value: string): string {
  return value.replace('_', ' ').replace(/^./, (letter) => letter.toUpperCase());
}

export function formatColonizationCost(cost: Readonly<ResourceStore>): string {
  return `${cost.commonOre.toLocaleString()} ore · ${cost.rareMetals.toLocaleString()} rare · ` +
    `${cost.polarVolatiles.toLocaleString()} volatiles`;
}
