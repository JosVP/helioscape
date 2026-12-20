import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { MercuryComponent } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { DebugService } from '@app/core/services/debug.service';
import { makeTerraformingState } from '../terraforming.service.spec-helpers';
import { setupMercuryYear } from '../mercury-build-year.spec-fixtures';
import { TerraformingVenusService } from './terraforming-venus.service';
import { EUROPA_REDIRECTION_COMPONENT_IDS } from './terraforming-europa';
import { completedInfrastructureFlag } from './terraforming-infrastructure';
import componentsJson from '../../../../../public/data/mercury-components.json';

afterEach(() => {
  TestBed.resetTestingModule();
  vi.restoreAllMocks();
});

describe('Venus moon impact Mercury delivery', () => {
  it.each(['europa', 'callisto', 'ganymede'] as const)(
    'launches %s only after paid equipment has actually been fabricated and delivered',
    source => {
      const { state, origin, processor } = setupMercuryYear();
      const data = TestBed.inject(DataService);
      const components = componentsJson as MercuryComponent[];
      vi.spyOn(data, 'getMercuryComponent').mockImplementation(id =>
        components.find(component => component.id === id));
      Object.assign(TestBed.inject(DebugService), {
        crashEuropa: signal(false), enableTerraforming: signal(false),
        mercuryBaseAvailable: signal(true),
      });
      const saved = state.serialise();
      state.hydrate({ ...saved, mercuryBuildQueue: [], mercuryComponentDeliveries: [],
        mercuryBuildings: [], mercuryResources: { commonOre: 10000, rareMetals: 10000, polarVolatiles: 10000 },
        terraforming: { ...saved.terraforming, venus: makeTerraformingState({
          planetId: 'venus', currentPhaseId: 'venus_opening_decision',
        }) },
      });
      const venus = TestBed.inject(TerraformingVenusService);
      expect(venus.getMoonImpactBlockers(source)).toEqual([]);
      venus.commitMoonImpact(source);
      expect(state.mercuryBuildQueue()).toHaveLength(3);
      expect(state.europaImpactMission().status).toBe('native');
      for (let year = origin; year < origin + 18; year += 1) {
        for (let month = 1; month <= 12; month += 1) processor.processMonth(year, month);
        venus.checkCrossPlanetFlows(year);
        if (state.europaImpactMission().status === 'in_transit') break;
        const save = state.serialise();
        state.hydrate(save);
      }
      expect(state.mercuryBuildQueue()).toEqual([]);
      expect(state.mercuryComponentDeliveries()).toEqual([]);
      for (const id of EUROPA_REDIRECTION_COMPONENT_IDS) {
        expect(state.earthFlags()[completedInfrastructureFlag(source, id)]).toBe(true);
      }
      expect(state.europaImpactMission()).toMatchObject({ moonId: source, status: 'in_transit' });
    },
  );
});
