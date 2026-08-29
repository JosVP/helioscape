import { describe, expect, it } from 'vitest';
import { getShipmentIconPath } from './orrery-shipment-icons';

describe('getShipmentIconPath', () => {
  it('uses dedicated editable art for each logistics cargo class', () => {
    expect(getShipmentIconPath('materials')).toBe('/assets/ai/svg/orrery/shipment-component.svg');
    expect(getShipmentIconPath('processed_ice')).toBe('/assets/ai/svg/orrery/ice-canister.svg');
    expect(getShipmentIconPath('nitrogen')).toBe('/assets/ai/svg/orrery/nitrogen-canister.svg');
    expect(getShipmentIconPath('icy_asteroid')).toBe('/assets/ai/svg/orrery/icy-asteroid.svg');
  });
});
