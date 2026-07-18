import * as THREE from 'three';
import type { PlanetData, PlanetVisualParams } from '@app/core/models';
import { updateOrreryAtmosphereGlow } from './orrery-atmosphere-frame';
import { ORBIT_SPEED_FACTOR } from './orrery-scene.config';
import type {
  OrreryAtmosphereGlowObject,
  OrreryOrbitMaterial,
  OrreryPlanetLayerObject,
  OrreryPlanetMaterial,
  PlanetOrreryConfig,
  OrrerySunGlowObjects,
  OrrerySunShineObjects,
  OrreryVisualEffectsConfig,
} from './orrery-scene.types';

const ORRERY_ORBIT_OPACITY = 0.2;
const ORRERY_ORBIT_HOVER_OPACITY = 0.5;
const ORRERY_SUN_SURFACE_OFFSET = 1.22;
const EMPTY_PLANET_LAYERS: readonly OrreryPlanetLayerObject[] = [];

export interface OrreryFrameParams {
  isPaused: boolean;
  planetsState: Record<string, { visualParams?: PlanetVisualParams } | undefined>;
  dysonCoverage: number;
  frameMultiplier: number;
  camera: THREE.OrthographicCamera | THREE.PerspectiveCamera;
  scene: THREE.Scene;
  renderer: THREE.WebGLRenderer;
  composer: { render(): void } | null;
  visualEffectsConfig: OrreryVisualEffectsConfig;
  hoveredPlanetId: string | null;
  externalHoveredPlanetId: string | null;
  orbitBaseColor: string;
  orbitHoverColor: string;
  dysonMaterial: THREE.MeshStandardMaterial;
  sunGlow: OrrerySunGlowObjects | null;
  sunShine: OrrerySunShineObjects | null;
  planetOrbitEntries: Array<[string, PlanetOrreryConfig]>;
  planetAngles: Map<string, number>;
  planetMeshes: Map<string, THREE.Mesh>;
  hitAreaMeshes: Map<string, THREE.Mesh>;
  orbitMaterials: Map<string, OrreryOrbitMaterial>;
  planetMaterials: Map<string, OrreryPlanetMaterial>;
  planetLayers: Map<string, readonly OrreryPlanetLayerObject[]>;
  atmosphereGlows: Map<string, OrreryAtmosphereGlowObject>;
  planetData: Map<string, PlanetData>;
  glowWorldPosition: THREE.Vector3;
  glowSunWorldPosition: THREE.Vector3;
  glowScreenPosition: THREE.Vector3;
  glowSunScreenPosition: THREE.Vector3;
  sunSpriteCameraDirection: THREE.Vector3;
  sunSpriteWorldPosition: THREE.Vector3;
}

export function renderOrreryFrame(params: OrreryFrameParams): void {
  const {
    isPaused,
    planetsState,
    dysonCoverage,
    frameMultiplier,
    camera,
    scene,
    renderer,
    composer,
    visualEffectsConfig,
    hoveredPlanetId,
    externalHoveredPlanetId,
    orbitBaseColor,
    orbitHoverColor,
    dysonMaterial,
    sunGlow,
    sunShine,
    planetOrbitEntries,
    planetAngles,
    planetMeshes,
    hitAreaMeshes,
    orbitMaterials,
    planetMaterials,
    planetLayers,
    atmosphereGlows,
    planetData,
    glowWorldPosition,
    glowSunWorldPosition,
    glowScreenPosition,
    glowSunScreenPosition,
    sunSpriteCameraDirection,
    sunSpriteWorldPosition,
  } = params;

  if (!isPaused) {
    for (const [id, config] of planetOrbitEntries) {
      const previousAngle = planetAngles.get(id) ?? config.initialAngle;
      planetAngles.set(id, previousAngle - (1 / config.orbitalPeriod) * ORBIT_SPEED_FACTOR * frameMultiplier);
    }
  }

  for (const [id, config] of planetOrbitEntries) {
    const angle = planetAngles.get(id) ?? config.initialAngle;
    const x = Math.cos(angle) * config.orreryRadius;
    const z = Math.sin(angle) * config.orreryRadius;
    const planetMesh = planetMeshes.get(id);
    planetMesh?.position.set(x, 0, z);
    const layerObjects = planetLayers.get(id) ?? EMPTY_PLANET_LAYERS;
    for (const layerObject of layerObjects) {
      layerObject.mesh.position.set(x, 0, z);
    }
    hitAreaMeshes.get(id)?.position.set(x, 0, z);

    const material = planetMaterials.get(id);
    const staticPlanet = planetData.get(id);
    if (!material || !staticPlanet) {
      continue;
    }

    const visualParams = planetsState[id]?.visualParams;
    const baseHex = visualParams?.atmosphereColor || staticPlanet.visual.baseColor;
    const rotationSpeed = visualParams?.axisSpinSpeed ?? staticPlanet.initialState.axisSpinSpeed;
    const cloudRotationSpeed = visualParams?.cloudRotationSpeed ?? staticPlanet.initialState.cloudRotationSpeed;
    const rotationDirection = visualParams?.axisRotationDirection ?? staticPlanet.initialState.axisRotationDirection;
    const cityLightsIntensity =
      visualParams?.cityLightsIntensity ?? (staticPlanet.visual.layerTextures['cityLights'] ? 1 : 0);
    const atmosphereGlow = atmosphereGlows.get(id);
    if (atmosphereGlow) {
        updateOrreryAtmosphereGlow({
        x,
        z,
        camera,
        configRadius: config.visualRadius,
        staticPlanet,
        visualParams,
        atmosphereGlow,
        visualEffectsConfig,
        glowWorldPosition,
        glowSunWorldPosition,
        glowScreenPosition,
        glowSunScreenPosition,
      });
    }

    material.uniforms.uTintColor.value.set('#ffffff');
    material.uniforms.uLitBrightness.value = 1;
    material.uniforms.uBaseColor.value.set(baseHex);
    material.uniforms.uSunDirection.value.set(-x, 0, -z).normalize();

    for (const layerObject of layerObjects) {
      layerObject.material.uniforms.uSunDirection.value.copy(material.uniforms.uSunDirection.value);
      layerObject.material.uniforms.uLitBrightness.value = material.uniforms.uLitBrightness.value;
      layerObject.material.uniforms.uOpacity.value = getLayerOpacity(layerObject.key, visualParams, staticPlanet);
      layerObject.material.uniforms.uLayerIntensity.value = layerObject.key === 'cityLights' ? cityLightsIntensity : 1;
    }

    if (!isPaused && planetMesh) {
      const directionMultiplier = rotationDirection === 'retrograde' ? -1 : 1;
      const planetRotationDelta = rotationSpeed * directionMultiplier * ORBIT_SPEED_FACTOR * frameMultiplier;
      planetMesh.rotation.y += planetRotationDelta;
      for (const layerObject of layerObjects) {
        const layerRotationDelta =
          layerObject.key === 'cloud'
            ? planetRotationDelta + cloudRotationSpeed * directionMultiplier * frameMultiplier
            : planetRotationDelta;
        layerObject.mesh.rotation.y += layerRotationDelta;
      }
    }
  }

  const activeOrbitId = hoveredPlanetId ?? externalHoveredPlanetId;
  for (const [id, orbitMaterial] of orbitMaterials) {
    const isHovered = activeOrbitId === id;
    orbitMaterial.uniforms.uColor.value.set(isHovered ? orbitHoverColor : orbitBaseColor);
    orbitMaterial.uniforms.uOpacity.value = isHovered ? ORRERY_ORBIT_HOVER_OPACITY : ORRERY_ORBIT_OPACITY;
  }

  dysonMaterial.opacity = (dysonCoverage / 100) * 0.4;
  camera.getWorldDirection(sunSpriteCameraDirection);
  sunSpriteWorldPosition.copy(sunSpriteCameraDirection).multiplyScalar(-ORRERY_SUN_SURFACE_OFFSET);

  if (sunGlow) {
    sunGlow.sprite.quaternion.copy(camera.quaternion);
  }
  if (sunShine) {
    sunShine.sprite.position.copy(sunSpriteWorldPosition);
    sunShine.sprite.quaternion.copy(camera.quaternion);
  }

  if (composer) {
    composer.render();
  } else {
    renderer.render(scene, camera);
  }
}

function getLayerOpacity(
  key: string,
  visualParams: PlanetVisualParams | undefined,
  staticPlanet: PlanetData,
): number {
  if (key === 'water') return visualParams?.waterOpacity ?? 1;
  if (key === 'green') return visualParams?.greenOpacity ?? 1;
  if (key === 'lava') return visualParams?.lavaOpacity ?? 1;
  if (key === 'cloud') return visualParams?.cloudOpacity ?? (staticPlanet.id === 'earth' ? 1 : 0.85);
  if (key === 'cityLights') {
    return visualParams?.cityLightsIntensity ?? (staticPlanet.visual.layerTextures['cityLights'] ? 1 : 0);
  }
  return 1;
}
