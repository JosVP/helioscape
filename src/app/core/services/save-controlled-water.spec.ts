import { describe, expect, it } from 'vitest';
import { makeTerraformingState } from '../systems/terraforming.service.spec-helpers';
import { isCurrentSerializedGameState } from './save-schema';
import { currentSaveFixture } from './save.spec-fixtures';

describe('controlled water save validation', () => {
  it('accepts a coherent saved cap and reservations, rejecting impossible or unreserved shipments', () => {
    const save = currentSaveFixture();
    const delivery = { orderedYear: 2040, arrivalYear: 2048, waterVolume: 300, mineralCost: 150 };
    const tf = makeTerraformingState({
      waterLevelKm3: 500,
      asteroidDeliveries: [delivery],
      controlledWater: { capPercent: 52, initialCoveragePercent: 10,
        initialVolumeKm3: 0, targetVolumeKm3: 1000 },
    });
    save.terraforming['mars'] = tf;
    save.planets['mars'] = { ...save.planets['mars'], waterCoveragePercent: 31 };
    expect(isCurrentSerializedGameState(JSON.parse(JSON.stringify(save)))).toBe(true);
    expect(isCurrentSerializedGameState({ ...save, terraforming: { mars: {
      ...tf, asteroidDeliveries: [{ ...delivery, waterVolume: 501 }],
    } } })).toBe(false);
    expect(isCurrentSerializedGameState({ ...save, terraforming: { mars: {
      ...tf, controlledWater: null,
    } } })).toBe(false);
    expect(isCurrentSerializedGameState({ ...save, terraforming: { mars: {
      ...tf, controlledWater: { ...tf.controlledWater, targetVolumeKm3: -1 },
    } } })).toBe(false);
    expect(isCurrentSerializedGameState({ ...save,
      planets: { ...save.planets, mars: { ...save.planets['mars'], waterCoveragePercent: 52 } },
      terraforming: { mars: {
        ...tf, controlledWater: { ...tf.controlledWater, initialCoveragePercent: 52 },
      } } })).toBe(false);
    expect(isCurrentSerializedGameState({ ...save, planets: { ...save.planets,
      mars: { ...save.planets['mars'], waterCoveragePercent: 52 } } })).toBe(false);
  });
});
