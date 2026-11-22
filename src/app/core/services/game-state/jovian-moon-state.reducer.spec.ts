import { createInitialJovianExportNetworks } from '@app/core/models';
import { describe, expect, it } from 'vitest';
import {
  activateJovianExportNetwork, progressJovianExportNetwork,
} from './jovian-moon-state.reducer';

describe('Jovian export network reducer', () => {
  it('activates a source with its destination, year, and extraction rate', () => {
    const state = activateJovianExportNetwork(
      createInitialJovianExportNetworks(), 'ganymede', 'mars', 2140, 40);

    expect(state.ganymede).toEqual({
      source: 'ganymede', destination: 'mars', activationYear: 2140,
      extractionRate: 40, deliveredWater: 0, deliveryProgress: 0,
    });
  });

  it('does not assign one source to a second destination', () => {
    const mars = activateJovianExportNetwork(
      createInitialJovianExportNetworks(), 'callisto', 'mars', 2140, 30);

    expect(activateJovianExportNetwork(mars, 'callisto', 'venus', 2150, 30)).toBe(mars);
  });

  it('persists monotonic delivery and progress', () => {
    const active = activateJovianExportNetwork(
      createInitialJovianExportNetworks(), 'ganymede', 'venus', 2140, 40);
    const progressed = progressJovianExportNetwork(active, 'ganymede', 200, 0.2);

    expect(progressed.ganymede.deliveredWater).toBe(200);
    expect(progressed.ganymede.deliveryProgress).toBe(0.2);
    expect(progressJovianExportNetwork(progressed, 'ganymede', 100, 0.1)).toBe(progressed);
  });
});
