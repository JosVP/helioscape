import type { ResourceStore, SettlementDevelopmentStage } from '@app/core/models';
import type { ColonyResourceAmounts } from '@app/core/models/colonization-economy.model';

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

export function formatColonizationMaterials(cost: Readonly<ColonyResourceAmounts>): string {
  return `Food ${cost.food.toLocaleString()} · Minerals ${cost.minerals.toLocaleString()} · ` +
    `Components ${cost.components.toLocaleString()}`;
}

export function formatColonizationTonnes(amounts: Readonly<ColonyResourceAmounts>): string {
  return `Food ${amounts.food.toLocaleString()} t · Minerals ${amounts.minerals.toLocaleString()} t · ` +
    `Components ${amounts.components.toLocaleString()} t`;
}
