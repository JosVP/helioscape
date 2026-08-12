import * as THREE from 'three';
import { ASTEROID_FRAGMENT_SHADER, ASTEROID_VERTEX_SHADER } from './orrery-asteroid-shaders';
import {
  ORBIT_SPEED_FACTOR,
  ORRERY_ASTEROID_BELT_CONFIG,
  ORRERY_ASTEROID_TEXTURE_PATHS,
} from './orrery-scene.config';
import { loadOrrerySvgTexture } from './orrery-textures';

const FULL_TURN = Math.PI * 2;
const VISUAL_FRAME_MS = 1000 / 60;

interface OrreryAsteroidUniforms {
  readonly [key: string]: THREE.IUniform<unknown>;
  readonly uTexture: THREE.IUniform<THREE.Texture>;
  readonly uVisualFrames: THREE.IUniform<number>;
  readonly uOrbitSpeedFactor: THREE.IUniform<number>;
  readonly uSunColor: THREE.IUniform<THREE.Color>;
  readonly uShadowTint: THREE.IUniform<THREE.Color>;
}

type OrreryAsteroidMaterial = THREE.ShaderMaterial & { uniforms: OrreryAsteroidUniforms };

export interface OrreryAsteroidBelt {
  readonly group: THREE.Group;
  readonly materials: readonly OrreryAsteroidMaterial[];
}

export function buildAsteroidBelt(scene: THREE.Scene): OrreryAsteroidBelt {
  const group = new THREE.Group();
  const materials: OrreryAsteroidMaterial[] = [];
  group.name = 'orrery-asteroid-belt';

  ORRERY_ASTEROID_TEXTURE_PATHS.forEach((texturePath, textureIndex) => {
    const geometry = new THREE.IcosahedronGeometry(1, ORRERY_ASTEROID_BELT_CONFIG.geometryDetail);
    const material = createAsteroidMaterial(texturePath, textureIndex);
    const mesh = new THREE.InstancedMesh(
      geometry,
      material,
      ORRERY_ASTEROID_BELT_CONFIG.asteroidsPerTexture,
    );
    mesh.name = `orrery-asteroids-${textureIndex + 1}`;
    mesh.userData['interactionKind'] = 'ambient-belt';
    populateInstances(mesh, textureIndex);
    materials.push(material);
    group.add(mesh);
  });

  scene.add(group);
  return { group, materials };
}

export function updateAsteroidBelt(
  belt: OrreryAsteroidBelt,
  visualElapsedMs: number,
): void {
  const visualFrames = visualElapsedMs / VISUAL_FRAME_MS;
  belt.materials.forEach((material) => material.uniforms.uVisualFrames.value = visualFrames);
}

function createAsteroidMaterial(texturePath: string, textureIndex: number): OrreryAsteroidMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTexture: { value: loadOrrerySvgTexture(texturePath, `asteroid-${textureIndex + 1}`) },
      uVisualFrames: { value: 0 },
      uOrbitSpeedFactor: { value: ORBIT_SPEED_FACTOR },
      uSunColor: { value: new THREE.Color('#ffe0b0') },
      uShadowTint: { value: new THREE.Color('#252735') },
    },
    vertexShader: ASTEROID_VERTEX_SHADER,
    fragmentShader: ASTEROID_FRAGMENT_SHADER,
  }) as OrreryAsteroidMaterial;
}

function populateInstances(mesh: THREE.InstancedMesh, textureIndex: number): void {
  const transform = new THREE.Object3D();
  const orbitPeriods = new Float32Array(mesh.count);
  const spinRates = new Float32Array(mesh.count);
  const spinAxes = new Float32Array(mesh.count * 3);
  const textureCount = ORRERY_ASTEROID_TEXTURE_PATHS.length;
  const totalCount = textureCount * ORRERY_ASTEROID_BELT_CONFIG.asteroidsPerTexture;

  for (let localIndex = 0; localIndex < mesh.count; localIndex += 1) {
    const globalIndex = localIndex * textureCount + textureIndex;
    const angle = ((globalIndex + seededValue(globalIndex, 1) * 0.72) / totalCount) * FULL_TURN;
    const radius = beltValue('innerRadius', 'outerRadius', seededValue(globalIndex, 2));
    const size = beltValue('minSize', 'maxSize', seededValue(globalIndex, 3));
    setTransform(transform, globalIndex, angle, radius, size);
    transform.updateMatrix();
    mesh.setMatrixAt(localIndex, transform.matrix);
    orbitPeriods[localIndex] = getOrbitalPeriodYears(radius);
    spinRates[localIndex] = getSpinRate(globalIndex);
    setSpinAxis(spinAxes, localIndex, globalIndex);
  }

  mesh.geometry.setAttribute('aOrbitalPeriod', new THREE.InstancedBufferAttribute(orbitPeriods, 1));
  mesh.geometry.setAttribute('aSpinRate', new THREE.InstancedBufferAttribute(spinRates, 1));
  mesh.geometry.setAttribute('aSpinAxis', new THREE.InstancedBufferAttribute(spinAxes, 3));
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
}

function setTransform(
  transform: THREE.Object3D,
  index: number,
  angle: number,
  radius: number,
  size: number,
): void {
  transform.position.set(
    Math.cos(angle) * radius,
    (seededValue(index, 4) - 0.5) * ORRERY_ASTEROID_BELT_CONFIG.height,
    Math.sin(angle) * radius,
  );
  transform.rotation.set(
    seededValue(index, 5) * FULL_TURN,
    seededValue(index, 6) * FULL_TURN,
    seededValue(index, 7) * FULL_TURN,
  );
  transform.scale.set(
    size * THREE.MathUtils.lerp(0.7, 1.25, seededValue(index, 8)),
    size * THREE.MathUtils.lerp(0.65, 1.15, seededValue(index, 9)),
    size * THREE.MathUtils.lerp(0.7, 1.2, seededValue(index, 10)),
  );
}

function getOrbitalPeriodYears(radius: number): number {
  const progress = (radius - ORRERY_ASTEROID_BELT_CONFIG.innerRadius) /
    (ORRERY_ASTEROID_BELT_CONFIG.outerRadius - ORRERY_ASTEROID_BELT_CONFIG.innerRadius);
  const semiMajorAxisAu = THREE.MathUtils.lerp(
    ORRERY_ASTEROID_BELT_CONFIG.innerSemiMajorAxisAu,
    ORRERY_ASTEROID_BELT_CONFIG.outerSemiMajorAxisAu,
    progress,
  );
  return Math.pow(semiMajorAxisAu, 1.5);
}

function getSpinRate(index: number): number {
  const rate = beltValue('minSpinRate', 'maxSpinRate', seededValue(index, 11));
  return seededValue(index, 12) < 0.18 ? -rate : rate;
}

function setSpinAxis(target: Float32Array, localIndex: number, index: number): void {
  const axis = new THREE.Vector3(
    seededValue(index, 13) - 0.5,
    seededValue(index, 14) - 0.5,
    seededValue(index, 15) - 0.5,
  ).normalize();
  axis.toArray(target, localIndex * 3);
}

function beltValue(
  minKey: 'innerRadius' | 'minSize' | 'minSpinRate',
  maxKey: 'outerRadius' | 'maxSize' | 'maxSpinRate',
  progress: number,
): number {
  return THREE.MathUtils.lerp(
    ORRERY_ASTEROID_BELT_CONFIG[minKey],
    ORRERY_ASTEROID_BELT_CONFIG[maxKey],
    progress,
  );
}

function seededValue(index: number, salt: number): number {
  const value = Math.sin((index + 1) * 12.9898 + salt * 78.233) * 43758.5453;
  return value - Math.floor(value);
}
