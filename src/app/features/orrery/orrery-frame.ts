import * as THREE from 'three';
import type { PlanetData, PlanetVisualParams } from '@app/core/models';
import { updateOrreryAtmosphereGlow } from './orrery-atmosphere-frame';
import { applyOrreryFocusVisibility } from './orrery-focus-visibility';
import { updateOrreryMoons } from './orrery-moons';
import { ORBIT_SPEED_FACTOR } from './orrery-scene.config';
import { resolvePlanetSurfaceTint } from './orrery-surface-tint';
import type { OrreryPlanetLayerObject } from './orrery-scene.types';
import type { OrreryFrameParams } from './orrery-frame.types';
const ORRERY_ORBIT_OPACITY = 0.2;
const ORRERY_ORBIT_HOVER_OPACITY = 0.5;
const ORRERY_SUN_SURFACE_OFFSET = 1.22;
const EMPTY_PLANET_LAYERS: readonly OrreryPlanetLayerObject[] = [];
export function renderOrreryFrame(params: OrreryFrameParams): void {
  const {
    isPaused,
    planetsState,
    terraforming,
    dysonCoverage,
    frameMultiplier,
    camera,
    scene,
    renderer,
    composer,
    visualEffectsConfig,
    hoveredPlanetId,
    externalHoveredPlanetId,
    selectedPlanetId,
    hiddenBodyOpacity,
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
    moons,
    planetData,
    glowWorldPosition,
    glowSunWorldPosition,
    glowScreenPosition,
    glowSunScreenPosition,
    sunSpriteCameraDirection,
    sunSpriteWorldPosition,
  } = params;
  camera.updateMatrixWorld();
  if (!isPaused) {
    for (const [id, config] of planetOrbitEntries) {
      const previousAngle = planetAngles.get(id) ?? config.initialAngle;
      const angleDelta = (ORBIT_SPEED_FACTOR * frameMultiplier) / config.orbitalPeriod;
      planetAngles.set(id, previousAngle - angleDelta);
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

    const planetState = planetsState[id];
    const visualParams = planetState?.visualParams;
    const rotationSpeed = visualParams?.axisSpinSpeed ?? staticPlanet.initialState.axisSpinSpeed;
    const cloudRotationSpeed =
      visualParams?.cloudRotationSpeed ?? staticPlanet.initialState.cloudRotationSpeed;
    const cityLightsIntensity =
      visualParams?.cityLightsIntensity ??
      (staticPlanet.visual.layerTextures['cityLights'] ? 1 : 0);
    const atmosphereGlow = atmosphereGlows.get(id);
    if (atmosphereGlow) {
      updateOrreryAtmosphereGlow({
        x,
        z,
        camera,
        configRadius: config.visualRadius,
        staticPlanet,
        atmospherePressure: planetState?.atmospherePressure ?? 0,
        visualParams,
        atmosphereGlow,
        visualEffectsConfig,
        glowWorldPosition,
        glowSunWorldPosition,
        glowScreenPosition,
        glowSunScreenPosition,
      });
    }

    const surfaceTint = resolvePlanetSurfaceTint(terraforming[id] !== undefined, visualParams);
    if (surfaceTint) material.uniforms.uTintColor.value.set(surfaceTint);
    material.uniforms.uLitBrightness.value = 1;
    material.uniforms.uBaseColor.value.set(staticPlanet.visual.baseColor);
    material.uniforms.uSunDirection.value.set(-x, 0, -z).normalize();

    for (const layerObject of layerObjects) {
      layerObject.material.uniforms.uSunDirection.value.copy(material.uniforms.uSunDirection.value);
      layerObject.material.uniforms.uLitBrightness.value = material.uniforms.uLitBrightness.value;
      layerObject.material.uniforms.uOpacity.value = getLayerOpacity(
        layerObject.key,
        visualParams,
        staticPlanet
      );
      layerObject.material.uniforms.uLayerIntensity.value =
        layerObject.key === 'cityLights' ? cityLightsIntensity : 1;
    }

    if (!isPaused && planetMesh) {
      const planetRotationDelta = rotationSpeed * ORBIT_SPEED_FACTOR * frameMultiplier;
      planetMesh.rotation.y += planetRotationDelta;
      for (const layerObject of layerObjects) {
        const layerRotationDelta =
          layerObject.key === 'cloud'
            ? planetRotationDelta + cloudRotationSpeed * frameMultiplier
            : planetRotationDelta;
        layerObject.mesh.rotation.y += layerRotationDelta;
      }
    }
  }

  updateOrreryMoons(
    moons,
    planetMeshes,
    terraforming,
    selectedPlanetId,
    hiddenBodyOpacity,
    isPaused,
    frameMultiplier
  );
  const activeOrbitId = hoveredPlanetId ?? externalHoveredPlanetId;
  for (const [id, orbitMaterial] of orbitMaterials) {
    const isHovered = activeOrbitId === id;
    orbitMaterial.uniforms.uColor.value.set(isHovered ? orbitHoverColor : orbitBaseColor);
    orbitMaterial.uniforms.uOpacity.value = selectedPlanetId
      ? 0
      : isHovered
        ? ORRERY_ORBIT_HOVER_OPACITY
        : ORRERY_ORBIT_OPACITY;
  }

  dysonMaterial.opacity = (dysonCoverage / 100) * 0.4;
  if (sunGlow) sunGlow.material.opacity = visualEffectsConfig.sunGlow.intensity;
  if (sunShine) sunShine.material.opacity = visualEffectsConfig.sunShine.intensity;
  applyOrreryFocusVisibility(
    scene,
    planetMeshes,
    hitAreaMeshes,
    planetMaterials,
    planetLayers,
    atmosphereGlows,
    selectedPlanetId,
    hiddenBodyOpacity,
    sunGlow,
    sunShine
  );
  camera.getWorldDirection(sunSpriteCameraDirection);
  sunSpriteWorldPosition.copy(sunSpriteCameraDirection).multiplyScalar(-ORRERY_SUN_SURFACE_OFFSET);

  if (sunGlow) sunGlow.sprite.quaternion.copy(camera.quaternion);
  if (sunShine) {
    sunShine.sprite.position.copy(sunSpriteWorldPosition);
    sunShine.sprite.quaternion.copy(camera.quaternion);
  }

  if (composer) composer.render();
  else renderer.render(scene, camera);
}

function getLayerOpacity(
  key: string,
  visualParams: PlanetVisualParams | undefined,
  staticPlanet: PlanetData
): number {
  if (key === 'water') return visualParams?.waterOpacity ?? 1;
  if (key === 'green') return visualParams?.greenOpacity ?? 1;
  if (key === 'lava') return visualParams?.lavaOpacity ?? 1;
  if (key === 'cloud')
    return visualParams?.cloudOpacity ?? (staticPlanet.id === 'earth' ? 1 : 0.85);
  if (key === 'cityLights') {
    const hasCityLights = staticPlanet.visual.layerTextures['cityLights'] !== undefined;
    return visualParams?.cityLightsIntensity ?? (hasCityLights ? 1 : 0);
  }
  return 1;
}
