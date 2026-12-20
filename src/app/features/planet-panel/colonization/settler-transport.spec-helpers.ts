import { computed, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import type {
  ColonizationPlanetId, OrdinarySettlementEnvironment, ResourceStore,
} from '@app/core/models';
import type { EarthSettlerPoolState, FundedSettlerAllocation } from '@app/core/models/colonization-settler-pool.model';
import type { EarthSettlerTransit } from '@app/core/models/earth-settler-transit.model';
import type { PreparedSettlerTarget } from '@app/core/models/colonization-settler.model';
import type { RegionalOrCloudSettlementRecord } from '@app/core/models/colonization-settlement.model';
import type { CloudSettlementBuildProject } from '@app/core/models/colonization-cloud-settlement.model';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { SettlerTransportService } from '@app/core/systems/settler-transport.service';
import { ColonizationService } from '@app/core/systems/colonization.service';
import { ordinarySettlerResident, ordinarySettlerTarget }
  from '@app/core/systems/colonization/colonization-settler-test-fixtures';
import shared from '../../../../../public/data/colonization/shared.json';
import focuses from '../../../../../public/data/colonization/settlement-focuses.json';
import { ColonizationPanelStateService } from './colonization-panel-state.service';
import { SettlerTransportComponent } from './settler-transport.component';

export function setupSettlerTransportTest() {
  const cost: Readonly<ResourceStore> = { commonOre: 17, rareMetals: 3, polarVolatiles: 1 };
  const pool = signal<EarthSettlerPoolState>({ availableSettlers: 63_000, allocations: [],
    firstUnlockYear: 2100, lastGrantYear: 2101 });
  const flights = signal<readonly EarthSettlerTransit[]>([]);
  const selected = signal<RegionalOrCloudSettlementRecord | null>(ordinarySettlerResident());
  const region = signal({ id: 'b', displayName: 'Candidate region' });
  const planetId = signal<ColonizationPlanetId>('mars');
  const residents = signal<Record<string, RegionalOrCloudSettlementRecord>>({ home: ordinarySettlerResident() });
  const year = signal(2101), revision = signal(0), techs = signal<readonly string[]>([]);
  const cloudProjects = signal<Readonly<Record<string, CloudSettlementBuildProject>>>({});
  const world = computed(() => ({ isUnlocked: true, unlockedSettlementTypes: ['surface', 'marine'],
    settlements: residents(), earthSettlerTransits: flights() }));
  const colonization = {
    getVenusLandingEligibility: vi.fn((_regionId: string,
      _environment: OrdinarySettlementEnvironment) => ({ status: 'eligible' as const, siteId: 'site' })),
  };
  const transport = {
    quote: vi.fn((_target: PreparedSettlerTarget, _settlers: number): Readonly<ResourceStore> | null => cost),
    commit: vi.fn((_id: string, _target: PreparedSettlerTarget, _settlers: number,
      _expectedCost: Readonly<ResourceStore>): boolean => true),
    cancel: vi.fn((_id: string): boolean => true),
    launchFusion: vi.fn((_id: string): boolean => true),
  };
  TestBed.configureTestingModule({ imports: [SettlerTransportComponent], providers: [
    { provide: SettlerTransportService, useValue: transport },
    { provide: GameStateService, useValue: { colonization: computed(() => ({
      earthSettlerPool: pool(), mars: world(), venus: { ...world(), cloudSettlementProjects: cloudProjects() },
    })), completedTechs: techs } },
    { provide: DataService, useValue: { getColonizationShared: () => shared,
      getColonizationSettlementFocuses: () => focuses, getTransportUnlockNodeIds: () => ['fusion'] } },
    { provide: ColonizationService, useValue: colonization },
    { provide: ColonizationPanelStateService, useValue: {
      planetId, planetState: world, settlement: selected, tuning: () => shared, gameYear: year,
      timelineRevision: revision, selectedRegion: region, isVenus: computed(() => planetId() === 'venus'),
      selectedPreparation: () => null,
      currentProjection: () => ({ status: 'available', projection: { surfaceState: 'land' } }),
    } },
  ] });
  const fixture = TestBed.createComponent(SettlerTransportComponent);
  fixture.detectChanges();
  const component = fixture.componentInstance, host = fixture.nativeElement as HTMLElement;
  const allocation = (): FundedSettlerAllocation => ({ id: 'allocation-1', target: ordinarySettlerTarget(),
    settlers: shared.minimumFoundingSettlers, reservedCost: cost, createdYear: 2101 });
  return { fixture, component, host, transport, pool, flights, selected, region, planetId, residents,
    year, revision, techs, cost, allocation, cloudProjects, colonization };
}
