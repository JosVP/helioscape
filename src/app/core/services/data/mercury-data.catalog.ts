import type {
  MercuryBuilding,
  MercuryComponent,
  MercuryDestination,
  MercuryMapData,
  MercuryMiningLocation,
  MercuryNoBuildZone,
  MercuryOnboardingData,
  MercuryOverdriveTier,
  MercurySlot,
  MercuryStartingBuildStep,
  MercuryStartingZone,
  MercuryUpgrade,
  MercuryUpgradesData,
} from '@app/core/models';
import { isValidMercuryOverdriveTier } from '@app/core/models/mercury-upgrades.model';
import { DYSON_COVERAGE_MILESTONES } from '@app/core/systems/dyson.config';

export class MercuryDataCatalog {
  private buildings: MercuryBuilding[] = [];
  private components: MercuryComponent[] = [];
  private destinations: MercuryDestination[] = [];
  private upgrades: MercuryUpgrade[] = [];
  private tiers: MercuryOverdriveTier[] = [];
  private map: MercuryMapData | null = null;
  private onboarding: MercuryOnboardingData | null = null;
  private molecularFabricationCostMultiplier = 1;

  load(buildings: MercuryBuilding[], components: MercuryComponent[], destinations: MercuryDestination[],
    upgradeData: MercuryUpgradesData, map: MercuryMapData,
    onboarding: MercuryOnboardingData): void {
    const multiplier = upgradeData.molecularFabrication?.mercuryMinedResourceCostMultiplier;
    if (!Number.isFinite(multiplier) || multiplier <= 0 || multiplier >= 1) {
      throw new Error('Invalid Mercury upgrade catalogue: invalid Molecular Fabrication cost multiplier');
    }
    const tiers = upgradeData.overdrive?.tiers;
    if (!Array.isArray(tiers) || tiers.some(tier => !isValidMercuryOverdriveTier(tier)
      || (tier.tier === 2 && !DYSON_COVERAGE_MILESTONES.some(milestone =>
        milestone.milestoneId === tier.coverageMilestoneId && milestone.percent === tier.coveragePercent)))
      || new Set(tiers.map(tier => tier.tier)).size !== tiers.length) {
      throw new Error('Invalid Mercury upgrade catalogue: invalid or duplicate Overdrive tier');
    }
    this.buildings = buildings;
    this.components = components;
    this.destinations = destinations;
    this.upgrades = upgradeData.upgrades ?? [];
    this.tiers = tiers;
    this.map = map;
    this.onboarding = onboarding;
    this.molecularFabricationCostMultiplier = multiplier;
  }

  getBuilding(id: string): MercuryBuilding | undefined { return this.buildings.find((item) => item.id === id); }
  getAllBuildings(): MercuryBuilding[] { return this.buildings; }
  getComponent(id: string): MercuryComponent | undefined { return this.components.find((item) => item.id === id); }
  getAllComponents(): MercuryComponent[] { return this.components; }
  getDestination(id: string): MercuryDestination | undefined {
    return this.destinations.find((item) => item.id === id);
  }
  getAllDestinations(): MercuryDestination[] { return this.destinations; }
  getUpgrade(id: string): MercuryUpgrade | undefined { return this.upgrades.find((item) => item.id === id); }
  getAllUpgrades(): MercuryUpgrade[] { return this.upgrades; }
  getMolecularFabricationCostMultiplier(): number { return this.molecularFabricationCostMultiplier; }
  getTier(tier: 1 | 2): MercuryOverdriveTier | undefined { return this.tiers.find((item) => item.tier === tier); }
  getAllTiers(): MercuryOverdriveTier[] { return this.tiers; }
  getMap(): MercuryMapData | null { return this.map; }
  getSlot(id: string): MercurySlot | undefined { return this.map?.slots.find((item) => item.id === id); }
  getSlotByPos(col: number, row: number): MercurySlot | undefined {
    return this.map?.slots.find((item) => item.col === col && item.row === row);
  }
  getMiningLocation(id: string): MercuryMiningLocation | undefined {
    return this.map?.miningLocations.find((item) => item.slotId === id);
  }
  getStartingZone(id: string): MercuryStartingZone | undefined {
    return this.map?.startingZones.find((item) => item.id === id);
  }
  getNoBuildZones(): MercuryNoBuildZone[] { return this.map?.noBuildZones ?? []; }
  getAllStartingZones(): MercuryStartingZone[] { return this.map?.startingZones ?? []; }
  getStartingBuildSequence(): MercuryStartingBuildStep[] {
    return [...(this.map?.startingBuildSequence ?? [])].sort((a, b) => a.order - b.order);
  }
  getOnboarding(): MercuryOnboardingData | null { return this.onboarding; }
}
