import { Injectable } from '@angular/core';
import type {
  BioComposerPlanetConfig, BioPhaseDef, CultureEvent, KardashevMilestone,
  ColonizationPlanetDefinition, ColonizationPlanetId, ColonizationRegionDefinition,
  ColonizationSharedData,
  MercuryBuilding, MercuryComponent, MercuryDestination, MercuryMapData, MercuryMiningLocation,
  MercuryNoBuildZone, MercuryOverdriveTier, MercurySlot, MercuryStartingBuildStep,
  MercuryStartingZone, MercuryUpgrade, MercuryOnboardingData, MoonData, Organism, OrganismTier, PlanetData,
  OrreryInfrastructurePreset, ResearchArcDefinition, ResearchLayoutData, ResearchLayoutNode, ResearchNode,
  ResearchTrack, ResourceData, TechNode, TerraformingPlanetData, TerraformingPlanetId,
  TransportUnlockMode,
} from '@app/core/models';
import { loadGameData } from './data/game-data-loader';
import { MercuryDataCatalog } from './data/mercury-data.catalog';
import { ResearchDataCatalog } from './data/research-data.catalog';
import { validateResearchCatalogue } from './data/research-catalogue.validation';
import { WorldDataCatalog } from './data/world-data.catalog';
import { ColonizationDataCatalog } from './data/colonization-data.catalog';
import { ColonizationPocGeographyCatalog } from './data/colonization-poc-geography.catalog';
import { ColonizationMockGeographyCatalog } from './data/colonization-mock-geography.catalog';
import { getTerminatorMercuryComponent } from './data/terminator-mercury-component';
import {
  getResearchOutpostMercuryComponent, validateResearchOutpostMercuryComponents,
} from './data/research-outpost-mercury-component';
import type { ColonizationContractDefinitions } from '../models/colonization-contract-definitions.model';
import type { PocGeographyMap } from '../models/colonization-geography.model';
import type { MockGeographyMap } from '../models/colonization-mock-geography.model';
import type { ColonyEconomyTuning } from '../models/colonization-economy-tuning.model';
import type { SettlementFocusDefinition } from '../models/colonization-focus.model';
import type { CivilizationProfileDefinition, CivilizationProfileId } from '../models/colonization-milestone.model';
import type { ColonyPopulationTuning } from '../models/colonization-population-tuning.model';
import type { ColonyNaturalGrowthTuning } from '../models/colonization-natural-growth.model';
import type { ColonizationImportConversionTuning } from '../models/colonization-imports.model';
import type { DysonPanelFundingTuning } from '../models/colonization-dyson-funding.model';
import type { ColonizationFoundingSupportTuning } from '../models/colonization-support.model';
import type { SettlementFocus } from '../models/colonization-settlement.model';
import type { PreparedRegionSizeRead } from '../models/colonization-region-size-catalog.model';
export type {
  BioPhaseDef, KardashevMilestone, MercuryBuilding, MercuryBuildingEffect,
  MercuryComponent, MercuryDestination, MercuryMapData, MercuryMiningLocation, MercuryNoBuildZone,
  MercuryOnboardingData, MercuryOnboardingModalContent, MercuryOverdriveTier,
  MercurySlot, MercuryStartingBuildStep, MercuryStartingZone,
  MercuryUpgrade, ResourceData,
} from '@app/core/models';

@Injectable({ providedIn: 'root' })
export class DataService {
  private readonly research = new ResearchDataCatalog();
  private readonly mercury = new MercuryDataCatalog();
  private readonly world = new WorldDataCatalog();
  private readonly colonization = new ColonizationDataCatalog();
  private readonly colonizationPocGeography = new ColonizationPocGeographyCatalog();
  private readonly colonizationMockGeography = new ColonizationMockGeographyCatalog();

  async loadAll(): Promise<void> {
    try {
      const data = await loadGameData();
      validateResearchCatalogue(data);
      this.colonizationPocGeography.load(data.colonizationPocGeography,
        data.colonizationPlanets);
      this.colonization.loadContracts(data.colonizationContracts);
      this.research.load(data.planets, data.researchNodes, data.researchLayout, data.researchArcs);
      this.mercury.load(data.mercuryBuildings, data.mercuryComponents, data.mercuryDestinations, data.mercuryUpgrades,
        data.mercuryMap, data.mercuryOnboarding);
      this.world.load(data.cultureEvents, data.milestones, data.resources, data.bioPhases,
        data.organisms, data.moons, data.terraforming, data.orreryInfrastructure);
      this.colonization.load(data.colonizationShared, data.colonizationPlanets, data.terraforming,
        new Set(data.cultureEvents.map((event) => event.id)),
        new Set([...data.planets.map((planet) => planet.id), ...data.moons.map((moon) => moon.id)]));
      this.colonizationMockGeography.load(data.colonizationMockGeography,
        data.colonizationContracts.population.regionSize);
      validateResearchOutpostMercuryComponents(
        this.colonization.contracts.getPreparedOutpostSites(), id => this.getMercuryComponent(id));
      console.log('DataService: all game data loaded');
    } catch (error) {
      console.error('DataService: failed to load game data', error);
      throw error;
    }
  }

  getPlanet(id: string): PlanetData { return this.research.getPlanet(id); }
  getAllPlanets(): PlanetData[] { return this.research.getAllPlanets(); }
  getResearchNode(id: string): ResearchNode | undefined { return this.research.getResearchNode(id); }
  getResearchNodesForPlanet(id: string): ResearchNode[] { return this.research.getResearchNodesForPlanet(id); }
  getAllResearchNodes(): ResearchNode[] { return this.research.getAllResearchNodes(); }
  getResearchLayout(): ResearchLayoutData { return this.research.getResearchLayout(); }
  getResearchLayoutNode(id: string): ResearchLayoutNode | undefined { return this.research.getResearchLayoutNode(id); }
  getTechNode(id: string): TechNode | undefined { return this.research.getTechNode(id); }
  getTechNodesForPlanet(id: string): TechNode[] { return this.research.getTechNodesForPlanet(id); }
  getResearchTrack(id: string): ResearchTrack | undefined { return this.research.getResearchTrack(id); }
  getResearchTracksForPlanet(id: string): ResearchTrack[] { return this.research.getResearchTracksForPlanet(id); }
  getResearchArc(id: string): ResearchArcDefinition | undefined { return this.research.getResearchArc(id); }
  getAllResearchArcs(): ResearchArcDefinition[] { return this.research.getAllResearchArcs(); }
  getTransportUnlockNodeIds(mode: TransportUnlockMode): string[] {
    return this.research.getTransportUnlockNodeIds(mode);
  }

  getCultureEvent(id: string): CultureEvent | undefined { return this.world.getEvent(id); }
  getAllCultureEvents(): readonly CultureEvent[] { return this.world.getAllEvents(); }
  getMilestone(id: string): KardashevMilestone | undefined { return this.world.getMilestone(id); }
  getAllMilestones(): KardashevMilestone[] { return this.world.getAllMilestones(); }
  getResource(id: string): ResourceData | undefined { return this.world.getResource(id); }
  getAllResources(): ResourceData[] { return this.world.getAllResources(); }

  getMercuryBuilding(id: string): MercuryBuilding | undefined { return this.mercury.getBuilding(id); }
  getAllMercuryBuildings(): MercuryBuilding[] { return this.mercury.getAllBuildings(); }
  getMercuryComponent(id: string): MercuryComponent | undefined {
    return this.mercury.getComponent(id)
      ?? getTerminatorMercuryComponent(id, this.colonization.contracts.getTerminatorProject())
      ?? getResearchOutpostMercuryComponent(id, this.colonization.contracts.getPreparedOutpostSites());
  }
  getAllMercuryComponents(): MercuryComponent[] {
    return this.mercury.getAllComponents().filter(component => component.projectOnly === undefined);
  }
  getMercuryDestination(id: string): MercuryDestination | undefined { return this.mercury.getDestination(id); }
  getAllMercuryDestinations(): MercuryDestination[] { return this.mercury.getAllDestinations(); }
  getAllMercuryUpgrades(): MercuryUpgrade[] { return this.mercury.getAllUpgrades(); }
  getMolecularFabricationCostMultiplier(): number { return this.mercury.getMolecularFabricationCostMultiplier(); }
  getMercuryUpgrade(id: string): MercuryUpgrade | undefined { return this.mercury.getUpgrade(id); }
  getMercuryOverdriveTier(tier: 1 | 2): MercuryOverdriveTier | undefined { return this.mercury.getTier(tier); }
  getAllMercuryOverdriveTiers(): MercuryOverdriveTier[] { return this.mercury.getAllTiers(); }
  getMercuryMapData(): MercuryMapData | null { return this.mercury.getMap(); }
  getMercurySlot(id: string): MercurySlot | undefined { return this.mercury.getSlot(id); }
  getMercurySlotByPos(col: number, row: number): MercurySlot | undefined { return this.mercury.getSlotByPos(col, row); }
  getMercuryMiningLocation(id: string): MercuryMiningLocation | undefined { return this.mercury.getMiningLocation(id); }
  getMercuryStartingZone(id: string): MercuryStartingZone | undefined { return this.mercury.getStartingZone(id); }
  getMercuryNoBuildZones(): MercuryNoBuildZone[] { return this.mercury.getNoBuildZones(); }
  getAllMercuryStartingZones(): MercuryStartingZone[] { return this.mercury.getAllStartingZones(); }
  getMercuryStartingBuildSequence(): MercuryStartingBuildStep[] { return this.mercury.getStartingBuildSequence(); }
  getMercuryOnboarding(): MercuryOnboardingData | null { return this.mercury.getOnboarding(); }

  getBioPhases(id: string): BioPhaseDef[] { return this.world.getBioPhases(id); }
  getBioComposerConfig(id: string): BioComposerPlanetConfig | null { return this.world.getComposerConfig(id); }
  getAllOrganisms(): Organism[] { return this.world.getAllOrganisms(); }
  getOrganismsByTier(tier: OrganismTier): Organism[] { return this.world.getOrganismsByTier(tier); }
  getMoonData(): MoonData;
  getMoonData(id: string): MoonData | undefined;
  getMoonData(id = 'moon'): MoonData | undefined {
    const moon = this.world.getMoon(id);
    if (!moon && id === 'moon') {
      throw new Error('DataService: moon data not loaded — loadAll() must complete first');
    }
    return moon;
  }
  getAllMoons(): MoonData[] { return this.world.getAllMoons(); }
  getOrreryInfrastructure(): OrreryInfrastructurePreset[] { return this.world.getOrreryInfrastructure(); }
  getTerraformingPlanet(id: TerraformingPlanetId): TerraformingPlanetData {
    return this.world.getTerraformingPlanet(id);
  }
  getAllTerraformingPlanets(): TerraformingPlanetData[] {
    return this.world.getAllTerraformingPlanets();
  }
  getColonizationShared(): ColonizationSharedData { return this.colonization.getShared(); }
  getColonizationPlanet(id: ColonizationPlanetId): ColonizationPlanetDefinition {
    return this.colonization.getPlanet(id);
  }
  getAllColonizationPlanets(): readonly ColonizationPlanetDefinition[] {
    return this.colonization.getAllPlanets();
  }
  getColonizationRegion(planetId: ColonizationPlanetId,
    regionId: string): ColonizationRegionDefinition | undefined {
    return this.colonization.getRegion(planetId, regionId);
  }
  getColonizationPocGeography(planetId: ColonizationPlanetId): PocGeographyMap {
    return this.colonizationPocGeography.getMap(planetId);
  }
  getColonizationMockGeography(planetId: ColonizationPlanetId): MockGeographyMap {
    return this.colonizationMockGeography.getMap(planetId);
  }
  getColonizationMockRegionSize(planetId: ColonizationPlanetId,
    regionId: string): PreparedRegionSizeRead | undefined {
    return this.colonizationMockGeography.getRegionSize(planetId, regionId);
  }
  getColonizationContractDefinitions(): ColonizationContractDefinitions {
    return this.colonization.contracts.getDefinitions();
  }
  getColonizationEconomyTuning(): ColonyEconomyTuning { return this.colonization.contracts.getEconomyTuning(); }
  getColonizationPopulationTuning(): ColonyPopulationTuning { return this.colonization.contracts.getPopulationTuning(); }
  getColonizationNaturalGrowthTuning(): ColonyNaturalGrowthTuning {
    return this.colonization.contracts.getNaturalGrowthTuning();
  }
  getColonizationImportConversionTuning(): ColonizationImportConversionTuning {
    return this.colonization.contracts.getImportConversionTuning();
  }
  getDysonPanelFundingTuning(): DysonPanelFundingTuning {
    return this.colonization.contracts.getDysonPanelFundingTuning();
  }
  getColonizationFoundingSupportTuning(): ColonizationFoundingSupportTuning {
    return this.colonization.contracts.getFoundingSupportTuning();
  }
  getColonizationCivilizationProfile(id: CivilizationProfileId): CivilizationProfileDefinition {
    return this.colonization.contracts.getCivilizationProfile(id);
  }
  getColonizationSettlementFocus(id: SettlementFocus): SettlementFocusDefinition {
    return this.colonization.contracts.getSettlementFocus(id);
  }
  getColonizationSettlementFocuses(): readonly SettlementFocusDefinition[] {
    return this.colonization.contracts.getSettlementFocuses();
  }
}
