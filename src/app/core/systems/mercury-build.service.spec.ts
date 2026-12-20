import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { makeComponent, makePlanetBioState, makeQueueEntry, makeResourceStore } from './mercury-build.service.spec-helpers';
import { setup } from './mercury-build.service.spec-setup';
import { AudioService } from '@app/core/services/audio.service';
import { DebugService } from '@app/core/services/debug.service';
import { MercuryPlacementService } from './mercury-placement.service';
import { MercuryRefineryService } from './mercury-refinery.service';
import { MoonSystemService } from './moon-system.service';

describe('MercuryBuildService queueComponent', () => {
  beforeEach(() => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [
      { provide: AudioService, useValue: { isInitialised: () => false } },
      { provide: DebugService, useValue: { mercuryBaseAvailable: () => true } },
      { provide: MercuryPlacementService, useValue: {} },
      { provide: MercuryRefineryService, useValue: {} },
      { provide: MoonSystemService, useValue: { isDestroyed: () => false, isUnavailableForNewOrders: () => false } },
    ] });
  });
  it('returns false when component ID not found', () => {
    expect(setup().service.queueComponent('odn', 'mars')).toBe(false);
  });
  it('does not allow project-only Terminator components as standalone purchases', () => {
    const component = makeComponent({
      id: 'terminator-package',
      targetEffect: 'terminator_component',
      projectOnly: 'terminator',
      maxInstances: null,
    });
    const { service, gameState } = setup([component], { resources: makeResourceStore({
      commonOre: 100, rareMetals: 100, polarVolatiles: 100,
    }) });
    expect(service.queueComponent('terminator-package', 'venus')).toBe(false);
    expect(gameState.updateMercuryResources).not.toHaveBeenCalled();
    expect(gameState.enqueueMercuryComponent).not.toHaveBeenCalled();
  });
  it('returns false when unlockCondition missing from completedTechs', () => {
    const { service } = setup([makeComponent({ unlockCondition: 'launch_mercury_mission' })], { completedTechs: [] });
    expect(service.queueComponent('odn', 'mars')).toBe(false);
  });
  it('returns false when unlockCondition missing from earthFlags', () => {
    const { service } = setup([makeComponent({ unlockCondition: 'mercury_ready' })], { earthFlags: {} });
    expect(service.queueComponent('odn', 'mars')).toBe(false);
  });
  it('returns true when unlockCondition matches completed tech', () => {
    const { service } = setup([makeComponent({ unlockCondition: 'launch_mercury_mission', maxInstances: null })],
      { completedTechs: ['launch_mercury_mission'] });
    expect(service.queueComponent('odn', 'mars')).toBe(true);
  });
  it('returns true when unlockCondition matches true earth flag', () => {
    const { service } = setup([makeComponent({ unlockCondition: 'mercury_ready', maxInstances: null })],
      { earthFlags: { mercury_ready: true } });
    expect(service.queueComponent('odn', 'mars')).toBe(true);
  });
  it('returns false when built components reach maxInstances', () => {
    const { service } = setup([makeComponent({ maxInstances: 1 })],
      { bioPhases: { mars: makePlanetBioState({ odnBuilt: true }) } });
    expect(service.queueComponent('odn', 'mars')).toBe(false);
  });
  it('returns false when queued entries reach maxInstances', () => {
    const { service } = setup([makeComponent({ maxInstances: 1 })],
      { queue: [makeQueueEntry()], bioPhases: { mars: makePlanetBioState() } });
    expect(service.queueComponent('odn', 'mars')).toBe(false);
  });
  it('counts queued and built together against maxInstances', () => {
    const { service } = setup([makeComponent({ id: 'bioreactor', maxInstances: 2, targetEffect: 'bioreactor' })],
      { queue: [makeQueueEntry({ componentId: 'bioreactor' })],
        bioPhases: { mars: makePlanetBioState({ bioreactorBatchesActive: 1 }) } });
    expect(service.queueComponent('bioreactor', 'mars')).toBe(false);
  });
  it('returns false with insufficient resources', () => {
    const { service } = setup([makeComponent({ cost: makeResourceStore({ rareMetals: 60 }), maxInstances: null })],
      { resources: makeResourceStore({ rareMetals: 10 }) });
    expect(service.queueComponent('odn', 'mars')).toBe(false);
  });
  it('does not deduct resources after insufficient funds', () => {
    const { service, gameState } = setup([makeComponent({ cost: makeResourceStore({ rareMetals: 60 }), maxInstances: null })],
      { resources: makeResourceStore({ rareMetals: 10 }) });
    service.queueComponent('odn', 'mars');
    expect(gameState.updateMercuryResources).not.toHaveBeenCalled();
  });
  it('does not deduct resources after failed unlock check', () => {
    const { service, gameState } = setup([makeComponent({ unlockCondition: 'some_tech', maxInstances: null })],
      { completedTechs: [], resources: makeResourceStore({ rareMetals: 1000 }) });
    service.queueComponent('odn', 'mars');
    expect(gameState.updateMercuryResources).not.toHaveBeenCalled();
  });
  it('enqueues fabrication duration without transit and deducts costs', () => {
    const component = makeComponent({ cost: makeResourceStore({ rareMetals: 60, polarVolatiles: 20 }), maxInstances: null });
    const { service, gameState } = setup([component], { resources: makeResourceStore({ rareMetals: 100, polarVolatiles: 50 }) });
    expect(service.queueComponent('odn', 'mars')).toBe(true);
    expect(gameState.enqueueMercuryComponent).toHaveBeenCalledWith(expect.objectContaining({
      id: expect.any(String), componentId: 'odn', targetPlanet: 'mars',
      paidCost: makeResourceStore({ rareMetals: 60, polarVolatiles: 20 }),
      progressYears: 0, totalYears: component.buildTimeYears,
    }));
    expect(gameState.updateMercuryResources).toHaveBeenCalledWith({ commonOre: -0, rareMetals: -60, polarVolatiles: -20 });
  });
  it('allows queueing stackable component multiple times', () => {
    const { service } = setup([makeComponent({ id: 'atmosphericCatalystShip', maxInstances: null,
      targetEffect: 'atmosphericCatalystShip' })],
      { bioPhases: { mars: makePlanetBioState({ atmosphericCatalystShipsBuilt: 5 }) } });
    expect(service.queueComponent('atmosphericCatalystShip', 'mars')).toBe(true);
  });
  describe('unlock condition evaluation', () => {
    it('satisfies condition via completedTechs', () => {
      const { service } = setup([makeComponent({ unlockCondition: 'launch_mercury_mission', maxInstances: null })],
        { completedTechs: ['launch_mercury_mission'] });
      expect(service.queueComponent('odn', 'mars')).toBe(true);
    });
    it('satisfies condition via earthFlags', () => {
      const { service } = setup([makeComponent({ unlockCondition: 'mercury_ready', maxInstances: null })],
        { earthFlags: { mercury_ready: true } });
      expect(service.queueComponent('odn', 'mars')).toBe(true);
    });
    it('rejects false earth flag', () => {
      const { service } = setup([makeComponent({ unlockCondition: 'mercury_ready', maxInstances: null })],
        { earthFlags: { mercury_ready: false } });
      expect(service.queueComponent('odn', 'mars')).toBe(false);
    });
    it('rejects condition absent from techs and flags', () => {
      const { service } = setup([makeComponent({ unlockCondition: 'unknown_condition', maxInstances: null })],
        { completedTechs: [], earthFlags: {} });
      expect(service.queueComponent('odn', 'mars')).toBe(false);
    });
  });
});
