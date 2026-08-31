import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildVenusShadePrimary } from './orrery-venus-shade-builder';

describe('Venus shade builder', () => {
  it('builds one continuous bowl with separate front and back surfaces', () => {
    const frontMaterial = material('/shade-front.svg', THREE.FrontSide);
    const backMaterial = material('/shade-back.svg', THREE.BackSide);
    const primary = buildVenusShadePrimary(frontMaterial, backMaterial, 'venus-shade-primary');
    const front = primary.getObjectByName('venus-shade-front') as THREE.Mesh;
    const back = primary.getObjectByName('venus-shade-back') as THREE.Mesh;

    expect(primary.children).toEqual([front, back]);
    expect(front.geometry).toBe(back.geometry);
    expect(front.geometry.userData['radius']).toBeCloseTo(4.2);
    expect(front.geometry.userData['bowlDepth']).toBeCloseTo(1.05);
    expect(texturePath(front)).toBe('/shade-front.svg');
    expect(texturePath(back)).toBe('/shade-back.svg');
    expect((front.material as THREE.Material).side).toBe(THREE.FrontSide);
    expect((back.material as THREE.Material).side).toBe(THREE.BackSide);
  });
});

function material(path: string, side: THREE.Side): THREE.MeshBasicMaterial {
  const result = new THREE.MeshBasicMaterial({ side });
  result.userData['texturePath'] = path;
  return result;
}

function texturePath(object: THREE.Mesh): string {
  return String((object.material as THREE.Material).userData['texturePath']);
}
