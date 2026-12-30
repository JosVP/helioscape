import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import type {
  PreparedResearchOutpostCommissionClaim, PreparedResearchOutpostSite, ResearchOutpostPlanetId,
  ResearchOutpostRecord,
  ResourceStore,
} from '@app/core/models';
import { isImpactMoonUnavailable } from '@app/core/models';
import type { ResearchOutpostConstructionProject } from '@app/core/models/colonization-outpost-construction.model';
import { getResearchOutpostWorldState } from '@app/core/models/colonization-outpost-world';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { ColonizationUiStateService } from '@app/core/services/colonization-ui-state.service';
import { hasResearchOutpostUnlock } from '@app/core/services/game-state/research-outpost-commission-state.transaction';
import { controlledWaterOutpostBlocker } from '@app/core/systems/terraforming/controlled-water-site-safety';

interface OutpostSiteView {
  readonly payment: Readonly<ResourceStore>;
  readonly site: PreparedResearchOutpostSite;
  readonly project: ResearchOutpostConstructionProject | null;
  readonly record: ResearchOutpostRecord | null;
  readonly status: string;
  readonly transitYears: number;
  readonly transitNotice: string;
}

@Component({
  selector: 'app-planet-research-outposts',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './planet-research-outposts.component.html',
  styleUrl: './planet-research-outposts.component.scss',
})
export class PlanetResearchOutpostsComponent {
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly uiState = inject(ColonizationUiStateService);
  readonly planetId = input.required<ResearchOutpostPlanetId>();
  readonly message = signal<string | null>(null);
  private readonly names = signal<Readonly<Record<string, string>>>({});

  readonly unlocked = computed(() => hasResearchOutpostUnlock(
    this.gameState.completedMilestones(), this.gameState.completedTechs()));
  readonly catalog = computed(() => {
    const catalog = this.data.getColonizationContractDefinitions().outpostSites
      ?.find(item => item.planetId === this.planetId());
    if (!catalog) throw new Error(`Missing research outpost catalog for "${this.planetId()}"`);
    return catalog;
  });
  readonly selectedOutpost = computed(() => {
    if (this.uiState.selectedOuterOutpostPlanetId() !== this.planetId()) return null;
    const id = this.uiState.selectedOuterOutpostId();
    return id ? getResearchOutpostWorldState(this.gameState.colonization(), this.planetId())
      .researchOutposts[id] ?? null : null;
  });
  readonly selectedOutpostSite = computed(() => {
    const outpost = this.selectedOutpost();
    return outpost ? this.catalog().sites.find(site => site.definition.id === outpost.siteId) ?? null : null;
  });
  readonly sites = computed<readonly OutpostSiteView[]>(() => {
    const planetId = this.planetId();
    const catalog = this.catalog();
    const destination = this.data.getMercuryDestination(planetId);
    if (!destination) throw new Error(`Missing Mercury destination for research outposts on "${planetId}"`);
    const world = getResearchOutpostWorldState(this.gameState.colonization(), planetId);
    const queue = this.gameState.mercuryBuildQueue();
    const deliveries = this.gameState.mercuryComponentDeliveries();
    return catalog.sites.map(site => {
      const project = Object.values(world.researchOutpostProjects)
        .find(item => item.siteId === site.definition.id) ?? null;
      const record = project ? world.researchOutposts[project.outpostId] ?? null : null;
      const status = record ? 'Commissioned · ongoing science'
        : project && project.completedYear !== null ? 'Delivery completed · awaiting state confirmation'
          : project && deliveries.some(item => item.projectId === project.id) ? 'In Mercury transit'
            : project && queue.some(item => item.projectId === project.id) ? 'In Mercury fabrication'
              : project ? 'Awaiting Mercury fabrication' : 'Available';
      return {
        payment: this.gameState.quoteMercuryPayment(site.project.commissioning.mercuryCost),
        site, project, record, status, transitYears: destination.transitYears,
        transitNotice: destination.notice ?? '',
      };
    });
  });

  setName(siteId: string, event: Event): void {
    if (!(event.target instanceof HTMLInputElement)) return;
    const value = event.target.value;
    this.names.update(current => ({ ...current, [siteId]: value }));
  }

  siteName(site: PreparedResearchOutpostSite): string {
    return (this.names()[site.definition.id] ?? site.displayName).trim();
  }

  canCommission(view: OutpostSiteView): boolean {
    if (!this.unlocked() || view.project || !this.siteName(view.site) || this.waterBlocker(view.site)) return false;
    if (this.planetId() === 'europa' && isImpactMoonUnavailable(this.planetId(), this.gameState.europaImpactMission(),
      this.gameState.terraforming()['venus']?.venusOpeningDecision, this.gameState.europaState().impacted)) return false;
    const available = this.gameState.mercuryAvailableResources();
    const cost = this.gameState.quoteMercuryPayment(view.site.project.commissioning.mercuryCost);
    return available.commonOre >= cost.commonOre && available.rareMetals >= cost.rareMetals
      && available.polarVolatiles >= cost.polarVolatiles;
  }

  waterBlocker(site: PreparedResearchOutpostSite): string | null {
    return controlledWaterOutpostBlocker(this.data, site,
      !!this.gameState.terraforming()[site.definition.planetId]?.controlledWater);
  }

  commission(site: PreparedResearchOutpostSite): void {
    const claim: PreparedResearchOutpostCommissionClaim = {
      kind: 'research_outpost_commission',
      funding: 'unfunded',
      planetId: this.planetId(),
      siteId: site.definition.id,
      projectId: `research_outpost_project_${site.definition.id}`,
      outpostId: `research_outpost_${site.definition.id}`,
      name: this.siteName(site),
      claimedYear: this.gameState.gameYear(),
    };
    if (!this.gameState.startResearchOutpostCommission(claim,
      this.gameState.quoteMercuryPayment(site.project.commissioning.mercuryCost))) {
      this.message.set('Order not placed. Check the global unlock, site status, moon availability, unique name and available Mercury resources.');
      return;
    }
    this.message.set('Project funded. Mercury fabrication and delivery must finish before the outpost is commissioned.');
  }

  formatNumber(value: number): string {
    return value.toLocaleString();
  }

  onOutpostName(siteId: string, event: Event): void {
    this.setName(siteId, event);
    this.message.set(null);
  }
}
