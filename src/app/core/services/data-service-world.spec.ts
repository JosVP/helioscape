import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DataService } from './data.service';
import { mockFetchFor } from './data-service.spec-fetch';

describe('DataService world accessors', () => {
  let service: DataService;

  beforeEach(async () => {
    service = new DataService();
    mockFetchFor(service);
    await service.loadAll();
  });
  afterEach(() => { vi.unstubAllGlobals(); });

  it('returns planet data by id', () => {
    const planet = service.getPlanet('earth');
    expect(planet.displayName).toBe('Earth');
    expect(planet.id).toBe('earth');
  });

  it('throws for an unknown planet id', () => {
    expect(() => service.getPlanet('ceres')).toThrow('DataService: unknown planet id "ceres"');
  });

  it('returns all loaded planets', () => {
    const planets = service.getAllPlanets();
    expect(planets).toHaveLength(7);
    expect(planets.map((planet) => planet.id)).toEqual(expect.arrayContaining([
      'earth', 'mars', 'neptune',
    ]));
  });

  it('returns culture events by id and as a catalog', () => {
    expect(service.getCultureEvent('ce_mercury_landing')?.title).toBe('First Steps on Mercury');
    expect(service.getCultureEvent('nonexistent')).toBeUndefined();
    expect(service.getAllCultureEvents()).toHaveLength(35);
    expect(service.getCultureEvent('ce_mars_valles_fossil_discovery')).toBeDefined();
    expect(service.getCultureEvent('ce_venus_first_surface_descent')).toBeDefined();
    expect(service.getCultureEvent('ce_jupiter_outpost_magnetosphere_initial')).toBeDefined();
    expect(service.getCultureEvent('ce_europa_outpost_life')).toBeDefined();
    expect(service.getCultureEvent('ce_enceladus_outpost_life')).toBeDefined();
  });

  it('returns Kardashev milestones', () => {
    expect(service.getMilestone('type_1')?.displayName).toBe('Type I Civilisation');
    expect(service.getAllMilestones()).toHaveLength(1);
  });

  it('returns empty Mercury building accessors when none are loaded', () => {
    expect(service.getAllMercuryBuildings()).toEqual([]);
    expect(service.getMercuryBuilding('any_id')).toBeUndefined();
  });

  it('returns empty bio phases for a planet with no phases', () => {
    expect(service.getBioPhases('mars')).toEqual([]);
  });

  it('returns loaded bio phases', async () => {
    service = new DataService();
    mockFetchFor(service, { '/data/bio-phases.json': { mars: [{
      id: 'bp_pioneer', displayName: 'Pioneer', nominalDurationYears: 50, actions: [],
      requiresComponents: [], completeCeId: 'ce_pioneer_complete',
    }] } });
    await service.loadAll();
    const phases = service.getBioPhases('mars');
    expect(phases).toHaveLength(1);
    expect(phases[0].id).toBe('bp_pioneer');
  });

  it('throws for moon data before loading', () => {
    const unloaded = new DataService();
    expect(() => unloaded.getMoonData()).toThrow('DataService: moon data not loaded');
  });

  it('returns moon data after loading', () => {
    const moon = service.getMoonData();
    expect(moon.id).toBe('moon');
    expect(moon.displayName).toBe('Moon');
    expect(moon.subtitle).toBe('Artemis Base');
  });

  it('returns authored orrery infrastructure presets', () => {
    const presets = service.getOrreryInfrastructure();
    expect(presets.some((preset) => preset.id === 'mars-laser-arrays')).toBe(true);
    expect(presets.some((preset) => preset.id === 'venus-tank-depot')).toBe(true);
    expect(presets.find((preset) => preset.id === 'venus-tank-depot')?.visualModel).toBe(
      'volatile-depot'
    );
    expect(
      presets.find((preset) => preset.id === 'venus-orbital-deployment-network')?.visualModel
    ).toBe('orbital-deployment-network');
    expect(presets.some((preset) => preset.id === 'venus-catalyst-ship')).toBe(false);
  });
});
