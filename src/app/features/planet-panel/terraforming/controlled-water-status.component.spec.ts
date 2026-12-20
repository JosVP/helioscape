import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import marsGeography from '../../../../../public/data/ai/colonization/poc-geography/mars.json';
import { createInitialJovianExportNetworks } from '@app/core/models';
import type { ColonizationState } from '@app/core/models';
import type { OrdinarySettlementRecord } from '@app/core/models/colonization-settlement.model';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { currentSaveFixture } from '@app/core/services/save.spec-fixtures';
import { makeTerraformingState } from '@app/core/systems/terraforming.service.spec-helpers';
import { ControlledWaterStatusComponent } from './controlled-water-status.component';

describe('controlled water safety status', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('distinguishes held and incoming asteroid water and paused destination exports, then clears', () => {
    const save = currentSaveFixture(2050);
    const settlement: OrdinarySettlementRecord = {
      kind: 'ordinary', id: 'one', name: 'One', planetId: 'mars', regionId: 'mars_hellas',
      environment: 'surface', population: 100, primaryFocus: 'city', foundedYear: 2040,
      secondaryFocus: null, progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } },
    };
    const colony = signal<ColonizationState>({ ...save.colonization, mars: { ...save.colonization.mars,
      settlements: { one: settlement } } });
    const year = signal(2050);
    const tf = signal({ mars: makeTerraformingState({
      controlledWater: { capPercent: 52, initialCoveragePercent: 0, initialVolumeKm3: 0, targetVolumeKm3: 1000 },
      asteroidDeliveries: [
      { orderedYear: 2040, arrivalYear: 2050, waterVolume: 10, mineralCost: 10 },
      { orderedYear: 2045, arrivalYear: 2055, waterVolume: 20, mineralCost: 20 },
    ] }) });
    const initial = createInitialJovianExportNetworks();
    const networks = signal({ ...initial,
      europa: { ...initial.europa, destination: 'mars' as const, activationYear: 2040, deliveryProgress: 0.5 },
      ganymede: { ...initial.ganymede, destination: 'venus' as const, activationYear: 2040 },
      callisto: { ...initial.callisto, destination: 'mars' as const, activationYear: 2040, deliveryProgress: 1 },
    });
    TestBed.configureTestingModule({ imports: [ControlledWaterStatusComponent], providers: [
      { provide: DataService, useValue: { getColonizationPocGeography: () => marsGeography } },
      { provide: GameStateService, useValue: {
        colonization: colony, terraforming: tf, gameYear: year, jovianExportNetworks: networks,
      } },
    ] });
    const fixture = TestBed.createComponent(ControlledWaterStatusComponent);
    fixture.componentRef.setInput('planetId', 'mars');
    fixture.detectChanges();
    const text = () => (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text()).toContain('holding 10 km³ of arrived asteroid water');
    expect(text()).toContain('hold 20 km³ of asteroid water in transit');
    expect(text()).toContain('paused Europa water exports');
    expect(text()).not.toContain('Ganymede water exports');
    expect(text()).not.toContain('Callisto water exports');
    expect(text()).toContain('no occupied or planned surface site could flood');
    expect(text()).toContain('cannot safely clear the blocker');

    year.set(2055);
    fixture.detectChanges();
    expect(text()).toContain('holding 30 km³ of arrived asteroid water');
    expect(text()).not.toContain('in transit');
    colony.update(state => ({ ...state, mars: { ...state.mars, settlements: {} } }));
    fixture.detectChanges();
    expect(text()).not.toContain('Water import safety');
    colony.update(state => ({ ...state, mars: { ...state.mars, settlements: { one: settlement } } }));
    tf.update(states => ({ ...states, mars: { ...states.mars, waterLevelKm3: 1000, asteroidDeliveries: [] } }));
    fixture.detectChanges();
    expect(text()).not.toContain('Water import safety');
  });

  it('does not show a hold for a safe site or for a blocker without deliveries or exports', () => {
    const state = currentSaveFixture().colonization;
    TestBed.configureTestingModule({ imports: [ControlledWaterStatusComponent], providers: [
      { provide: DataService, useValue: {} },
      { provide: GameStateService, useValue: {
        colonization: () => state, terraforming: () => ({ mars: makeTerraformingState() }),
        gameYear: () => 2040, jovianExportNetworks: createInitialJovianExportNetworks,
      } },
    ] });
    const fixture = TestBed.createComponent(ControlledWaterStatusComponent);
    fixture.componentRef.setInput('planetId', 'mars');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent?.trim()).toBe('');
  });
});
