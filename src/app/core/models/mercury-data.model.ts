import type { ResourceStore } from './mercury-state.model';

export interface MercuryBuildingEffect {
  type: 'resource_rate' | 'dyson_panels_per_year' | 'shipping_throughput_per_year';
  resourceId?: string;
  rate?: number;
  amount?: number;
}

export interface MercuryStartingBuildStep { order: number; buildingId: string; instruction: string; free: boolean; }
export interface MercuryOnboardingIntro { title: string; body: string; }
export interface MercuryOnboardingStep { step: number; buildingId: string; body: string; }
export interface MercuryOnboardingData { intro: MercuryOnboardingIntro; steps: MercuryOnboardingStep[]; }
export interface MercuryOnboardingModalContent { title: string; body: string; icon?: string; }
export interface MercuryTerrainRule { type: string; rowMin: number; rowMax: number; }
export interface MercuryCraterOverride { colMin: number; colMax: number; rowMin: number; rowMax: number; }
export interface MercuryNoBuildZone { colMin: number; colMax: number; rowMin: number; rowMax: number; }

export interface MercuryBuilding {
  id: string;
  displayName: string;
  description: string;
  category: string;
  cost: ResourceStore;
  energyDrawGw: number;
  buildTimeYears: number;
  repeatable: boolean;
  maxInstances: number | null;
  unlockCondition: string | null;
  placementRule: string;
  allowedSlotType?: string;
  footprint?: [number, number][];
  effects: MercuryBuildingEffect[];
}

export interface MercurySlot {
  id: string;
  col: number;
  row: number;
  slotType: string;
  reserved: boolean;
  adjacentTo: string[];
  startingZone: string | null;
}

export interface MercuryMiningLocation {
  slotId: string;
  oreRatios: ResourceStore;
  oreRatioDisplay: string;
  adjacentRefinerySlots: string[];
}

export interface MercuryBounds { colMin: number; colMax: number; rowMin: number; rowMax: number; }

export interface MercuryStartingZone {
  id: string;
  displayName: string;
  tagline: string;
  description: string;
  seedArea: MercuryBounds;
  seedSlots: string[];
}

export interface MercuryMapData {
  gridCols: number;
  gridRows: number;
  terrainRules: MercuryTerrainRule[];
  craterOverrides: MercuryCraterOverride[];
  noBuildZones?: MercuryNoBuildZone[];
  slots: MercurySlot[];
  miningLocations: MercuryMiningLocation[];
  startingZones: MercuryStartingZone[];
  startingBuildSequence?: MercuryStartingBuildStep[];
}

export type MercuryComponentEffect = 'odn' | 'precipitationEngine' | 'atmosphericCatalystShip'
  | 'bioreactor' | 'orbital_laser' | 'skyhook' | 'orbital_relay';

export interface MercuryComponent {
  id: string;
  displayName: string;
  description: string;
  buildTimeYears: number;
  cost: ResourceStore;
  unlockCondition: string | null;
  maxInstances: number | null;
  targetEffect: MercuryComponentEffect;
  icon?: string;
}

export type MercuryUpgradeEffect = 'mining_rate_multiplier' | 'refinery_yield_multiplier' | 'dyson_multiplier';

export interface MercuryUpgrade {
  id: string;
  displayName: string;
  description: string;
  cost: ResourceStore;
  prerequisites: string[];
  unlockCondition: string | null;
  effectType: MercuryUpgradeEffect;
  effectValue: number;
}

export interface MercuryOverdriveTier {
  tier: 1 | 2;
  label: string;
  dysonMultiplier: number;
  penaltyPerYear: ResourceStore;
}

export interface MercuryUpgradesData {
  upgrades: MercuryUpgrade[];
  overdrive: { tiers: MercuryOverdriveTier[] };
}
