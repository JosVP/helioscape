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

export class MercuryDataCatalog {
  private buildings: MercuryBuilding[] = [];
  private components: MercuryComponent[] = [];
  private destinations: MercuryDestination[] = [];
  private upgrades: MercuryUpgrade[] = [];
  private tiers: MercuryOverdriveTier[] = [];
  private map: MercuryMapData | null = null;
  private onboarding: MercuryOnboardingData | null = null;

  load(buildings: MercuryBuilding[], components: MercuryComponent[], destinations: MercuryDestination[],
    upgradeData: MercuryUpgradesData, map: MercuryMapData,
    onboarding: MercuryOnboardingData): void {
    this.buildings = buildings;
    this.components = components;
    this.destinations = destinations;
    this.upgrades = upgradeData.upgrades ?? [];
    this.tiers = upgradeData.overdrive?.tiers ?? [];
    this.map = map;
    this.onboarding = onboarding;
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
