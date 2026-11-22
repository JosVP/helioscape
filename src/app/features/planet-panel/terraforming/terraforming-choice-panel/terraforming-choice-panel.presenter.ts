import type {
  ResourceStore,
  TerraformingChoiceDefinition,
  TerraformingCost,
} from '@app/core/models';

/** Human-readable summary of an authored cost. */
export function formatCost(cost: TerraformingCost): string {
  const parts: string[] = [];
  if (cost.commonOre) parts.push(`${cost.commonOre.toLocaleString()} ore`);
  if (cost.rareMetals) parts.push(`${cost.rareMetals.toLocaleString()} rare metals`);
  if (cost.polarVolatiles) parts.push(`${cost.polarVolatiles.toLocaleString()} volatiles`);
  if (cost.dysonPercent) parts.push(`${cost.dysonPercent}% Dyson`);
  if (cost.mercuryComponents) parts.push(`${cost.mercuryComponents} components`);
  return parts.length > 0 ? parts.join(' · ') : 'Free';
}

export function formatDurationImpact(modifier: number): string {
  if (modifier === 1) return '';
  const sign = modifier < 1 ? '−' : '+';
  const pct = Math.round(Math.abs(modifier - 1) * 100);
  return `${sign}${pct}% duration`;
}

export interface ChoiceVM {
  readonly choice: TerraformingChoiceDefinition;
  readonly artworkPath: string;
  readonly isActive: boolean;
  readonly affordable: boolean;
  readonly requirementLines: string[];
  readonly missingLines: string[];
  readonly canQueueRequirements: boolean;
  readonly requirementDeliveries: RequirementDeliveryVM[];
}

export interface RequirementDeliveryVM {
  readonly key: string;
  readonly label: string;
  readonly progress: number;
}

export function hasQueueableInfrastructureBlocker(blockers: readonly string[]): boolean {
  return blockers.some((blocker) => blocker.startsWith('Requires '));
}

export function describeChoiceRequirements(cost: TerraformingCost): string[] {
  const lines: string[] = [];
  if (cost.commonOre) lines.push(`${cost.commonOre.toLocaleString()} ore`);
  if (cost.rareMetals) lines.push(`${cost.rareMetals.toLocaleString()} rare metals`);
  if (cost.polarVolatiles) lines.push(`${cost.polarVolatiles.toLocaleString()} volatiles`);
  if (cost.mercuryComponents) lines.push(`${cost.mercuryComponents} Mercury components`);
  if (cost.dysonPercent) lines.push(`${cost.dysonPercent}% Dyson coverage`);
  return lines;
}

export function describeMissingRequirements(
  choice: TerraformingChoiceDefinition,
  resources: ResourceStore,
  dysonCoveragePercent: number,
  currentYear: number,
): string[] {
  const lines: string[] = [];
  const { cost } = choice;
  if (cost.commonOre && resources.commonOre < cost.commonOre) {
    lines.push(
      `${cost.commonOre.toLocaleString()} ore required (${resources.commonOre.toLocaleString()} available)`,
    );
  }
  if (cost.rareMetals && resources.rareMetals < cost.rareMetals) {
    lines.push(
      `${cost.rareMetals.toLocaleString()} rare metals required (${resources.rareMetals.toLocaleString()} available)`,
    );
  }
  if (cost.polarVolatiles && resources.polarVolatiles < cost.polarVolatiles) {
    lines.push(
      `${cost.polarVolatiles.toLocaleString()} volatiles required (${resources.polarVolatiles.toLocaleString()} available)`,
    );
  }
  if (cost.dysonPercent && dysonCoveragePercent < cost.dysonPercent) {
    lines.push(`${cost.dysonPercent}% Dyson coverage required (${dysonCoveragePercent}% available)`);
  }
  if (choice.availableFromYear !== undefined && currentYear < choice.availableFromYear) {
    lines.push(`Available from year ${choice.availableFromYear}`);
  }
  return lines;
}