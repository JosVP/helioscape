import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import marsMap from '../../../../public/data/ai/colonization/poc-geography/mars.json';
import { marsColonization } from '@app/core/testing/colonization-test-data';
import type { ColonizationPlanetDefinition } from '@app/core/models';
import { parsePocGeographyMap } from '@app/core/models/colonization-poc-geography.validation';
import type { PlanetSurfaceMaterial } from '@app/shared/rendering/planet-surface.types';
import { OrreryRegionMaskController } from './orrery-region-mask-controller';
import { createOrreryPlanetCollections } from './orrery-runtime-state';
import type { ColonizationSurfacePalette } from './orrery-colonization-surface.model';
import { readColonizationSurfacePalette } from './orrery-style-config';
import { OrreryColonizationSurfaceController } from './orrery-colonization-surface-controller';
import { createColonizationPlanetTestState } from '@app/core/testing/colonization-state-test-fixtures';
import { createInitialOuterResearchOutposts } from '@app/core/models/colonization-outpost-world';

const map = parsePocGeographyMap(marsMap,
  marsColonization as unknown as ColonizationPlanetDefinition);
const palette: ColonizationSurfacePalette = { urban: '#aaa', fields: '#7a7',
  infrastructure: '#ccc', transport: '#ddd', protectedEdge: '#4a7', lights: '#fd7',
  candidateContour: '#888', selectedContour: '#fa0', boundaryWidthPixels: 1.5 };

describe('orrery region mask controller', () => {
  it('refreshes reach when only funded Earth allocations change', () => {
    const collections = createOrreryPlanetCollections(), { material, baseTexture } = makeMaterial();
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1), new THREE.MeshBasicMaterial());
    collections.planetMeshes.set('mars', mesh);
    collections.planetMaterials.set('mars', material);
    const controller = new OrreryColonizationSurfaceController(collections);
    controller.configurePalette(palette);
    const mars = createColonizationPlanetTestState('mars', {
      isUnlocked: true, unlockedSettlementTypes: ['surface'],
    });
    const root = { mars, venus: createColonizationPlanetTestState('venus'),
      earthSettlerPool: { availableSettlers: 10_000, allocations: [], firstUnlockYear: null, lastGrantYear: null },
      annualResourceLedger: null, outerWorldResearchOutposts: createInitialOuterResearchOutposts() };
    const frame = { focusedPlanetId: 'mars', activeModePlanetId: 'mars', selectedRegionId: null,
      selectedSettlementId: null, hoveredRegionId: null, suggestionsDismissed: false,
      currentPhaseId: null, terraforming: undefined, gameYear: 2033,
      definition: marsColonization as unknown as ColonizationPlanetDefinition, state: mars,
      developmentStages: [], geography: map, atmosphericSites: null, transportSource: root };
    controller.update(frame);
    const texture = material.uniforms.uRegionReachTexture.value;
    if (!(texture instanceof THREE.DataTexture) || !(texture.image.data instanceof Uint8Array)) {
      throw new Error('Expected reach data texture');
    }
    const slot = controller.getRegionMask('mars')?.getSlot('mars_arcadia');
    if (slot === undefined) throw new Error('Missing Arcadia mask slot');
    expect(texture.image.data[slot * 4]).toBe(3);
    const target = { kind: 'ordinary_founding' as const, planetId: 'mars' as const,
      projectId: 'project', settlementId: 'city', settlementName: 'City', regionId: 'mars_arcadia',
      environment: 'surface' as const, primaryFocus: 'agriculture' as const, investmentPresetId: 'basic' as const };
    controller.update({ ...frame, transportSource: { ...root, earthSettlerPool: { ...root.earthSettlerPool,
      allocations: [{ id: 'allocation', target, settlers: 10_000, createdYear: 2033,
        reservedCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 } }] } } });
    expect(texture.image.data[slot * 4]).toBe(1);
    controller.clear();
    mesh.geometry.dispose();
    mesh.material.dispose();
    material.dispose();
    baseTexture.dispose();
  });

  it('converts configured CSS border width to renderer pixels', () => {
    const styles = document.createElement('div').style;
    styles.setProperty('--colonization-region-border-width', '1px');
    expect(readColonizationSurfacePalette(styles, 1).boundaryWidthPixels).toBe(1);
    expect(readColonizationSurfacePalette(styles, 2).boundaryWidthPixels).toBe(2);
    styles.setProperty('--colonization-region-border-width', '2px');
    expect(readColonizationSurfacePalette(styles, 2).boundaryWidthPixels).toBe(4);
  });

  it('binds map texture and selection/hover slots, then restores the neutral texture', () => {
    const collections = createOrreryPlanetCollections();
    const { material, baseTexture, initialTexture } = makeMaterial();
    collections.planetMaterials.set('mars', material);
    const controller = new OrreryRegionMaskController(collections);
    controller.configurePalette(palette);
    const initialDispose = vi.spyOn(initialTexture, 'dispose');

    controller.update('mars', 'mars', map, 'mars_arcadia', 'mars_utopia');
    const firstMask = controller.getMask('mars');
    const maskTexture = material.uniforms.uRegionMaskTexture.value;
    expect(initialDispose).toHaveBeenCalledOnce();
    expect(material.uniforms.uHasRegionMask.value).toBe(true);
    expect(material.uniforms.uRegionOverlayEnabled.value).toBe(true);
    expect(material.uniforms.uRegionBoundaryWidth.value).toBe(1.5);
    expect(material.uniforms.uSelectedRegionSlot.value)
      .toBe(controller.getMask('mars')?.getSlot('mars_arcadia'));
    expect(material.uniforms.uHoveredRegionSlot.value)
      .toBe(controller.getMask('mars')?.getSlot('mars_utopia'));

    const maskDispose = vi.spyOn(maskTexture, 'dispose');
    controller.clear();
    expect(maskDispose).toHaveBeenCalledOnce();
    expect(material.uniforms.uRegionMaskTexture.value).toBe(baseTexture);
    expect(material.uniforms.uHasRegionMask.value).toBe(false);
    expect(material.uniforms.uRegionOverlayEnabled.value).toBe(false);
    controller.update('mars', 'mars', map, null, null);
    expect(controller.getMask('mars')).toBe(firstMask);
    const changedMap = { ...map, id: 'updated-map' };
    controller.update('mars', 'mars', changedMap, null, null);
    expect(controller.getMask('mars')).not.toBe(firstMask);
    const changedMask = controller.getMask('mars');
    controller.dispose();
    controller.update('mars', 'mars', changedMap, null, null);
    expect(controller.getMask('mars')).not.toBe(changedMask);
    controller.dispose();
    material.dispose();
    baseTexture.dispose();
  });

  it('disposes the old binding when the planet material is replaced or removed', () => {
    const collections = createOrreryPlanetCollections();
    const first = makeMaterial();
    const second = makeMaterial();
    collections.planetMaterials.set('mars', first.material);
    const controller = new OrreryRegionMaskController(collections);
    controller.configurePalette(palette);
    controller.update('mars', 'mars', map, 'mars_arcadia', null);
    const cachedMask = controller.getMask('mars');
    const maskDisposal = vi.spyOn(first.material.uniforms.uRegionMaskTexture.value, 'dispose');
    const reachDisposal = vi.spyOn(first.material.uniforms.uRegionReachTexture.value, 'dispose');
    collections.planetMaterials.set('mars', second.material);
    controller.update('mars', 'mars', map, 'mars_arcadia', null);
    expect(maskDisposal).toHaveBeenCalledOnce();
    expect(reachDisposal).toHaveBeenCalledOnce();
    expect(first.material.uniforms.uHasRegionMask.value).toBe(false);
    expect(second.material.uniforms.uHasRegionMask.value).toBe(true);
    expect(controller.getMask('mars')).toBe(cachedMask);
    const secondDisposal = vi.spyOn(second.material.uniforms.uRegionMaskTexture.value, 'dispose');
    const secondReachDisposal = vi.spyOn(second.material.uniforms.uRegionReachTexture.value, 'dispose');
    collections.planetMaterials.delete('mars');
    controller.update('mars', 'mars', map, null, null);
    expect(secondDisposal).toHaveBeenCalledOnce();
    expect(secondReachDisposal).toHaveBeenCalledOnce();
    expect(second.material.uniforms.uHasRegionMask.value).toBe(false);
    controller.dispose();
    expect(secondDisposal).toHaveBeenCalledOnce();
    expect(secondReachDisposal).toHaveBeenCalledOnce();
    first.material.dispose();
    second.material.dispose();
    first.baseTexture.dispose();
    second.baseTexture.dispose();
  });
});

function makeMaterial(): {
  readonly material: PlanetSurfaceMaterial;
  readonly baseTexture: THREE.Texture;
  readonly initialTexture: THREE.Texture;
} {
  const baseTexture = new THREE.Texture();
  const initialTexture = new THREE.Texture();
  const material = new THREE.ShaderMaterial({ uniforms: {
    uBaseTexture: { value: baseTexture },
    uSunDirection: { value: new THREE.Vector3(1, 0, 0) },
    uRegionMaskTexture: { value: initialTexture },
    uHasRegionMask: { value: false },
    uRegionReachTexture: { value: baseTexture },
    uHasRegionReach: { value: false },
    uRegionReachHeight: { value: 1 },
    uRegionOverlayEnabled: { value: false },
    uSelectedRegionSlot: { value: -1 },
    uHoveredRegionSlot: { value: -1 },
    uRegionBoundaryColor: { value: new THREE.Color() },
    uRegionSelectedColor: { value: new THREE.Color() },
    uRegionHoveredColor: { value: new THREE.Color() },
    uRegionBoundaryOpacity: { value: 0 },
    uRegionBoundaryWidth: { value: 1 },
    uRegionSelectedOpacity: { value: 0 },
    uRegionHoveredOpacity: { value: 0 },
  } }) as PlanetSurfaceMaterial;
  return { material, baseTexture, initialTexture };
}
