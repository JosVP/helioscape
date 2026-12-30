import { signal } from '@angular/core';
import { vi } from 'vitest';
import type { EuropaState, PlacedBuilding, PlanetState, PlanetTerraformingState } from '@app/core/models';
import { makeTerraformingMutators } from './terraforming.service.spec-state-mutators';
import { currentSaveFixture } from '../services/save.spec-fixtures';
import { quoteMercuryPayment } from '@app/core/models/mercury-payment';
import type { ResourceStore } from '@app/core/models';

export function makeGameStateMock(opts: {
  gameYear?: number;
  terraforming?: Record<string, PlanetTerraformingState>;
  planets?: Record<string, PlanetState>;
  unlockedPlanets?: string[];
  europaState?: EuropaState;
  rareMetals?: number;
  mercuryBuildings?: PlacedBuilding[];
}) {
  const yearSig = signal(opts.gameYear ?? 2033);
  const timelineRevisionSig = signal(0);
  const timelineOriginYearSig = signal(opts.gameYear ?? 2033);
  const monthOfYearSig = signal(0);
  const monthProgressSig = signal(0);
  const pendingMonthsSig = signal(0);
  const tfSig = signal<Record<string, PlanetTerraformingState>>(opts.terraforming ?? {});
  const planetsSig = signal<Record<string, PlanetState>>(opts.planets ?? {});
  const europaSig = signal<EuropaState>(
    opts.europaState ?? {
      missionAuthorised: false,
      impactYear: 0,
      impacted: false,
      lifeConfirmed: false,
      venusSolarDayResult: 0,
      venusOceanCoverageResult: 0,
    },
  );
  const dysonSig = signal(0);
  const resourcesSig = signal({
    commonOre: 100,
    rareMetals: opts.rareMetals ?? 100,
    polarVolatiles: 100,
  });
  const mercuryBuildingsSig = signal<PlacedBuilding[]>(opts.mercuryBuildings ?? [{
    id: 'test-mass-driver', buildingId: 'mass_driver', col: 0, row: 0, status: 'operational',
    paidCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
    buildProgressYears: 1, totalBuildYears: 1, commissionedYear: 2033,
  }]);

  const unlockedSet = new Set(opts.unlockedPlanets ?? ['mars']);
  const unlocksSig = signal(Object.fromEntries(
    ['earth', 'mercury', 'mars', 'venus'].map((id) => [
      id,
      { status: unlockedSet.has(id) ? 'unlocked' as const : 'locked' as const },
    ]),
  ));

  return {
    quoteMercuryPayment,
    getMercuryPaymentMultiplier: () => 1,
    payMercuryPayment: vi.fn((cost: Readonly<Partial<ResourceStore>>) => {
      const payment = quoteMercuryPayment(cost);
      const current = resourcesSig();
      if (current.commonOre < payment.commonOre || current.rareMetals < payment.rareMetals
        || current.polarVolatiles < payment.polarVolatiles) return false;
      resourcesSig.set({ commonOre: current.commonOre - payment.commonOre,
        rareMetals: current.rareMetals - payment.rareMetals,
        polarVolatiles: current.polarVolatiles - payment.polarVolatiles });
      return true;
    }),
    // Readable signals
    gameYear: yearSig.asReadonly(),
    timelineRevision: timelineRevisionSig.asReadonly(),
    timelineOriginYear: timelineOriginYearSig.asReadonly(),
    simulationMonthOfYear: monthOfYearSig.asReadonly(),
    simulationMonthProgress: monthProgressSig.asReadonly(),
    pendingSimulationMonths: pendingMonthsSig.asReadonly(),
    isPaused: signal(false).asReadonly(),
    terraforming: tfSig.asReadonly(),
    colonization: signal(currentSaveFixture().colonization).asReadonly(),
    planets: planetsSig.asReadonly(),
    europaState: europaSig.asReadonly(),
    dysonCoveragePercent: dysonSig.asReadonly(),
    mercuryResources: resourcesSig.asReadonly(),
    mercuryAvailableResources: resourcesSig.asReadonly(),
    mercuryBuildings: mercuryBuildingsSig.asReadonly(),
    planetUnlocks: unlocksSig.asReadonly(),

    // Test helpers
    _setYear: (y: number) => yearSig.set(y),
    recordSimulationClock: vi.fn((progress: number, pending: number) => {
      monthProgressSig.set(progress);
      pendingMonthsSig.set(pending);
    }),
    advanceSimulationMonth: vi.fn(() => {
      if (pendingMonthsSig() <= 0) return;
      pendingMonthsSig.update((pending) => pending - 1);
      const month = monthOfYearSig();
      if (month === 11) {
        monthOfYearSig.set(0);
        yearSig.update((year) => year + 1);
      } else {
        monthOfYearSig.set(month + 1);
      }
    }),
    _setTerraforming: (v: Record<string, PlanetTerraformingState>) => tfSig.set(v),
    _setEuropaState: (v: EuropaState) => europaSig.set(v),

    // Queried
    isPlanetUnlocked: vi.fn((id: string) => unlockedSet.has(id)),

    // Mutation spies
    ...makeTerraformingMutators(tfSig, yearSig.asReadonly()),
    updatePlanetVisualParams: vi.fn(),
    updatePlanetEnvironment: vi.fn((id: string, patch: Partial<PlanetState>) => {
      planetsSig.update((planets) => {
        const planet = planets[id];
        return planet ? { ...planets, [id]: { ...planet, ...patch } } : planets;
      });
    }),
    advanceTerraformingPhase: vi.fn((id: string) => {
      planetsSig.update((pl) => {
        const p = pl[id];
        if (!p) return pl;
        return { ...pl, [id]: { ...p, terraformingPhase: p.terraformingPhase + 1, terraformingProgress: 0 } };
      });
    }),
    applyTerraformingChoice: vi.fn(),
    lockOutTerraformingChoices: vi.fn(),
    setMarsRadiationClearYear: vi.fn(),
    addPriorityEvent: vi.fn(),
    authoriseEuropa: vi.fn((year: number) => {
      europaSig.update((state) => ({
        ...state,
        missionAuthorised: true,
        impactYear: year,
        impacted: false,
      }));
    }),
    setEuropaSolarDayResult: vi.fn((solarDay: number, oceanCoverage: number) => {
      europaSig.update((e) => ({ ...e, venusSolarDayResult: solarDay, venusOceanCoverageResult: oceanCoverage }));
    }),
    setEuropaImpacted: vi.fn(() => {
      europaSig.update((e) => ({ ...e, impacted: true }));
    }),
    updateMercuryResources: vi.fn((delta: { commonOre?: number; rareMetals?: number; polarVolatiles?: number }) => {
      resourcesSig.update((r) => ({
        commonOre: r.commonOre + (delta.commonOre ?? 0),
        rareMetals: r.rareMetals + (delta.rareMetals ?? 0),
        polarVolatiles: r.polarVolatiles + (delta.polarVolatiles ?? 0),
      }));
    }),
  };
}