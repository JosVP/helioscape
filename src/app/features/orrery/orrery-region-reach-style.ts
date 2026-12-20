import * as THREE from 'three';
import type { PlanetColonizationState, PocGeographyMap } from '@app/core/models';
import type { OrdinaryReachReservation } from '@app/core/models/colonization-reach.model';
import { getCurrentOrdinaryRegionEligibility }
  from '@app/core/systems/colonization/colonization-current-reach';
import { canShowColonizationSuggestions } from './orrery-colonization-suggestions';

const STYLE_WIDTH = 256;

/** Separate compact lookup keeps region identity and CPU picking unchanged. */
export class OrreryRegionReachStyle {
  readonly texture: THREE.DataTexture;
  private readonly data: Uint8Array;
  private signature: string | null = null;

  constructor(private readonly geography: PocGeographyMap, private readonly regionIds: readonly string[]) {
    const height = Math.ceil((regionIds.length + 1) / STYLE_WIDTH);
    this.data = new Uint8Array(STYLE_WIDTH * height * 4);
    this.texture = new THREE.DataTexture(this.data, STYLE_WIDTH, height,
      THREE.RGBAFormat, THREE.UnsignedByteType);
    this.texture.colorSpace = THREE.NoColorSpace;
    this.texture.magFilter = THREE.NearestFilter;
    this.texture.minFilter = THREE.NearestFilter;
    this.texture.generateMipmaps = false;
    this.texture.needsUpdate = true;
  }

  update(state: PlanetColonizationState, dismissed = false,
    transportReservations: readonly OrdinaryReachReservation[] = []): void {
    const settlements = Object.values(state.settlements)
      .map(city => [city.id, city.kind, city.kind === 'ordinary' ? city.regionId : null])
      .sort(compareIds);
    const reservations = state.commitments.filter(item => item.kind === 'founding')
      .map(item => [item.id, item.settlementId, item.environment, item.regionId])
      .sort(compareIds);
    const showSuggestions = canShowColonizationSuggestions(state, dismissed, transportReservations.length > 0);
    const signature = JSON.stringify([settlements, reservations, transportReservations, showSuggestions]);
    if (signature === this.signature) return;
    const values = this.regionIds.map(id => {
      const eligibility = getCurrentOrdinaryRegionEligibility(this.geography, state, id, undefined, transportReservations);
      const suggested = showSuggestions &&
        this.geography.recommendations?.some(item => item.regionId === id);
      return eligibility.eligible
        ? suggested ? 3 : eligibility.hops === null ? 0 : 2
        : eligibility.reason === 'unreachable' || eligibility.reason === 'pending_network_root' ? 1 : 0;
    });
    values.forEach((value, index) => {
      this.data[(index + 1) * 4] = value;
    });
    this.signature = signature;
    this.texture.needsUpdate = true;
  }

  dispose(): void {
    this.texture.dispose();
  }
}

function compareIds(a: readonly (string | null)[], b: readonly (string | null)[]): number {
  return String(a[0]).localeCompare(String(b[0]));
}
