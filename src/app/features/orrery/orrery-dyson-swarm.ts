import * as THREE from 'three';
import { ORRERY_DYSON_SWARM_CONFIG } from './orrery-scene.config';

export interface OrreryDysonSwarm {
  readonly group: THREE.Group;
  readonly points: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>;
  readonly maxDotCount: number;
  visibleDotCount: number;
}

export function buildDysonSwarm(scene: THREE.Scene): OrreryDysonSwarm {
  const positions = createDysonSwarmPositions();
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setDrawRange(0, 0);

  const material = new THREE.PointsMaterial({
    color: ORRERY_DYSON_SWARM_CONFIG.color,
    size: ORRERY_DYSON_SWARM_CONFIG.dotSizePx,
    sizeAttenuation: false,
    transparent: true,
    opacity: ORRERY_DYSON_SWARM_CONFIG.opacity,
    depthWrite: false,
    depthTest: true,
    toneMapped: false,
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms['uDysonFrontColor'] = {
      value: new THREE.Color(ORRERY_DYSON_SWARM_CONFIG.color),
    };
    shader.uniforms['uDysonBackColor'] = {
      value: new THREE.Color(ORRERY_DYSON_SWARM_CONFIG.backColor),
    };

    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nvarying float vDysonBackHemisphere;`)
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
vec3 worldPosition = (modelMatrix * vec4(position, 1.0)).xyz;
vec3 sunToCamera = normalize(cameraPosition);
vDysonBackHemisphere = step(0.0, dot(normalize(worldPosition), sunToCamera));`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform vec3 uDysonFrontColor;
uniform vec3 uDysonBackColor;
varying float vDysonBackHemisphere;`,
      )
      .replace(
        'vec4 diffuseColor = vec4( diffuse, opacity );',
        'vec4 diffuseColor = vec4(mix(uDysonFrontColor, uDysonBackColor, vDysonBackHemisphere), opacity);',
      );
  };
  material.userData['baseOpacity'] = ORRERY_DYSON_SWARM_CONFIG.opacity;
  material.name = 'orrery-dyson-swarm-material';
  const points = new THREE.Points(geometry, material);
  points.name = 'orrery-dyson-swarm-points';
  points.renderOrder = 18;

  const group = new THREE.Group();
  group.name = 'orrery-dyson-swarm';
  group.add(points);
  scene.add(group);
  return { group, points, maxDotCount: positions.length / 3, visibleDotCount: 0 };
}

export function updateDysonSwarm(
  swarm: OrreryDysonSwarm,
  coveragePercent: number,
  visualElapsedMs: number,
): void {
  const visibleDotCount = getDysonSwarmDotCount(coveragePercent, swarm.maxDotCount);
  if (visibleDotCount !== swarm.visibleDotCount) {
    swarm.points.geometry.setDrawRange(0, visibleDotCount);
    swarm.visibleDotCount = visibleDotCount;
  }
  swarm.group.rotation.y = visualElapsedMs * ORRERY_DYSON_SWARM_CONFIG.rotationRadiansPerMs;
}

export function getDysonSwarmDotCount(coveragePercent: number, maxDotCount: number): number {
  const coverage = THREE.MathUtils.clamp(coveragePercent, 0, ORRERY_DYSON_SWARM_CONFIG.maxCoveragePercent);
  return Math.min(maxDotCount, Math.round(coverage * ORRERY_DYSON_SWARM_CONFIG.dotsPerCoveragePercent));
}

function createDysonSwarmPositions(): number[] {
  const config = ORRERY_DYSON_SWARM_CONFIG;
  const maxDotCount = config.maxCoveragePercent * config.dotsPerCoveragePercent;
  const dotsPerHemisphereRing = config.dotsPerRingPair / 2;
  const positions: number[] = [];

  for (let dotIndex = 0; dotIndex < maxDotCount; dotIndex += 1) {
    const ringPair = Math.floor(dotIndex / config.dotsPerRingPair);
    const dotInPair = dotIndex % config.dotsPerRingPair;
    const isNorth = dotInPair % 2 === 0;
    const ringDotIndex = Math.floor(dotInPair / 2);
    const angle = (ringDotIndex / dotsPerHemisphereRing) * Math.PI * 2 + ringPair * config.ringAngularOffset;
    const height = config.protectedBandHalfHeight + ringPair * config.ringSpacing;
    const radiusProgress = ringPair / Math.max(1, config.ringPairCount - 1);
    const radius = config.orbitRadius + Math.sin(radiusProgress * Math.PI) * config.radialBulge;
    positions.push(Math.cos(angle) * radius, isNorth ? height : -height, Math.sin(angle) * radius);
  }
  return positions;
}
