import type { ResourceStore } from './mercury-state.model';
export interface MercuryBuildingEffect {
  type:
    | 'resource_rate'
    | 'dyson_panels_per_year'
    | 'shipping_throughput_per_year'
    | 'dyson_launch_capacity_per_year';
  resourceId?: string;
  rate?: number;
  amount?: number;
}

export interface MercuryStartingBuildStep {
  order: number;
  buildingId: string;
  instruction: string;
  free: boolean;
}
export interface MercuryOnboardingIntro {
  title: string;
  body: string;
}
export interface MercuryOnboardingStep {
  step: number;
  buildingId: string;
  body: string;
}
export interface MercuryOnboardingData {
  intro: MercuryOnboardingIntro;
  steps: MercuryOnboardingStep[];
  outro: MercuryOnboardingIntro;
}
export interface MercuryOnboardingModalContent {
  title: string;
  body: string;
  icon?: string;
}
export interface MercuryTerrainRule {
  type: string;
  rowMin: number;
  rowMax: number;
}
export interface MercuryCraterOverride {
  colMin: number;
  colMax: number;
  rowMin: number;
  rowMax: number;
}
export interface MercuryTerrainOverride {
  col: number;
  row: number;
  type: string;
}
export interface MercuryNoBuildZone {
  colMin: number;
  colMax: number;
  rowMin: number;
  rowMax: number;
}
export type MercuryResourceType = keyof ResourceStore;
export interface MercuryTerminator {
  colAtTop: number;
  colAtBottom: number;
  litTerrain: string;
  shadowTerrain: string;
}
export interface MercuryResourceField {
  slotId: string;
  col: number;
  row: number;
  radius: number;
  resourceType: MercuryResourceType;
}
export interface MercuryBuildingSprite {
  col: number;
  row: number;
}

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
  resourceFieldType?: MercuryResourceType;
  includedMiners?: number;
  minerCapacity?: number;
  sprite?: MercuryBuildingSprite;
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
  resourceType: MercuryResourceType;
  oreRatios: ResourceStore;
  oreRatioDisplay: string;
  adjacentRefinerySlots: string[];
}

export interface MercuryBounds {
  colMin: number;
  colMax: number;
  rowMin: number;
  rowMax: number;
}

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
  terrainOverrides?: MercuryTerrainOverride[];
  terminator?: MercuryTerminator;
  resourceFields?: MercuryResourceField[];
  noBuildZones?: MercuryNoBuildZone[];
  slots: MercurySlot[];
  miningLocations: MercuryMiningLocation[];
  startingZones: MercuryStartingZone[];
  startingBuildSequence?: MercuryStartingBuildStep[];
}
export type MercuryComponentEffect =
  | 'odn'
  | 'atmosphericCatalystShip'
  | 'bioreactor'
  | 'orbital_laser'
  | 'skyhook'
  | 'orbital_relay'
  | 'mass_driver'
  | 'dyson_energy_relay'
  | 'laser_power_receiver'
  | 'venus_daynight_mirror'
  | 'colony'
  | 'fusion_backup_reactor'
  | 'ice_extraction_complex'
  | 'europa_anchoring_network'
  | 'europa_redirection_array'
  | 'europa_guidance_fleet'
  | 'atmospheric_harvester'
  | 'asteroid_redirect_fleet'
  | 'cloud_settlement_component'
  | 'terminator_component'
  | 'research_outpost_component';

export interface MercuryComponentLogistics {
  section: 'orbital' | 'surface';
  order: number;
  operationalLabel: string;
}

export interface MercuryComponent {
  id: string;
  displayName: string;
  description: string;
  buildTimeYears: number;
  cost: ResourceStore;
  unlockCondition: string | null;
  maxInstances: number | null;
  targetEffect: MercuryComponentEffect;
  projectOnly?: 'terminator' | 'research_outpost' | 'terminator_propulsion';
  icon?: string;
  logistics?: MercuryComponentLogistics;
}

export type MercuryUpgradeEffect =
  | 'mining_rate_multiplier'
  | 'refinery_yield_multiplier'
  | 'dyson_multiplier';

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
  cost: ResourceStore;
  coveragePercent: number;
  coverageMilestoneId: string;
  outputMultiplier: number;
}

export interface MercuryUpgradesData {
  upgrades: MercuryUpgrade[];
  overdrive: { tiers: MercuryOverdriveTier[] };
}
