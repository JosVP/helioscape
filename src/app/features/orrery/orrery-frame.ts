import { updatePlanetSurfaceMaterial } from '@app/shared/rendering/planet-surface-material';
import { updateOrreryAtmosphereGlow } from './orrery-atmosphere-frame';
import { applyOrreryFocusVisibility } from './orrery-focus-visibility';
import type { OrreryFrameParams } from './orrery-frame.types';
import { applyOrreryMoonCarouselPresentation, updateOrreryMoons } from './orrery-moons';
import { updateOrreryPlanetOrbits } from './orrery-orbit-frame';
import { updateOrreryShipments, updateOrreryShipmentVisualGameYear } from './orrery-shipments';
import { updateAsteroidBelt } from './orrery-asteroid-belt';
import { updateDysonSwarm } from './orrery-dyson-swarm';
import { ORRERY_SUN_RADIUS } from './orrery-scene.config';
import { applyPlanetAxialRotation, getSignedPlanetSpinSpeed } from './orrery-body-orientation';

const ORRERY_ORBIT_OPACITY = 0.2;
const ORRERY_ORBIT_HOVER_OPACITY = 0.5;
const ORRERY_SUN_SURFACE_OFFSET = ORRERY_SUN_RADIUS * 1.01;

export function renderOrreryFrame(params: OrreryFrameParams): void {
  const {
    isPaused,
    planetsState,
    terraforming,
    earthFlags,
    bioPhases,
    europaImpacted,
    europaImpactMission,
    dysonCoverage,
    frameMultiplier,
    timestampMs,
    visualElapsedMs,
    rotationClock,
    planetRotation,
    updateCamera,
    camera,
    scene,
    renderer,
    composer,
    visualEffectsConfig,
    hoveredPlanetId,
    externalHoveredPlanetId,
    selectedPlanetId,
    hiddenBodyOpacity,
    moonVisibilityOpacity,
    orbitBaseColor,
    orbitHoverColor,
    dysonSwarm,
    sunGlow,
    sunShine,
    asteroidBelt,
    planetOrbitEntries,
    planetAngles,
    planetMeshes,
    hitAreaMeshes,
    orbitMaterials,
    planetMaterials,
    atmosphereGlows,
    moons,
    currentGameYear,
    activeShipmentDots,
    shipmentVisualConfig,
    shipmentRenderState,
    moonTransitFadeDurationYears,
    infrastructureController,
    planetData,
    glowWorldPosition,
    glowSunWorldPosition,
    glowScreenPosition,
    glowSunScreenPosition,
    sunSpriteCameraDirection,
    sunSpriteWorldPosition,
  } = params;
  const visualGameYear = updateOrreryShipmentVisualGameYear(
    shipmentRenderState,
    currentGameYear,
    frameMultiplier,
    isPaused
  );
  updateOrreryPlanetOrbits({
    visualGameYear,
    planetOrbitEntries,
    planetAngles,
    planetMeshes,
    hitAreaMeshes,
  });
  updateOrreryMoons(
    moons,
    planetMeshes,
    terraforming,
    europaImpacted,
    selectedPlanetId,
    hiddenBodyOpacity,
    isPaused,
    frameMultiplier,
    moonVisibilityOpacity,
    europaImpactMission,
    visualGameYear,
    moonTransitFadeDurationYears
  );
  const cameraFrame = updateCamera();
  const presentedPlanetIds = cameraFrame.presentedBodyIds;
  if (cameraFrame.carouselActive) {
    applyOrreryMoonCarouselPresentation(moons, terraforming, europaImpacted, presentedPlanetIds);
  }
  camera.updateMatrixWorld();
  infrastructureController?.update(
    { terraforming, earthFlags, bioPhases },
    planetMeshes,
    camera,
    visualGameYear,
    europaImpactMission,
    selectedPlanetId === null ? null : presentedPlanetIds,
    timestampMs
  );
  updateAsteroidBelt(asteroidBelt, visualElapsedMs);
  updateOrreryShipments(
    shipmentRenderState,
    activeShipmentDots,
    planetMeshes,
    visualGameYear,
    shipmentVisualConfig,
    camera,
    moons
  );

  for (const [id, config] of planetOrbitEntries) {
    const angle = planetAngles.get(id) ?? config.initialAngle;
    const x = Math.cos(angle) * config.orreryRadius;
    const z = Math.sin(angle) * config.orreryRadius;
    const planetMesh = planetMeshes.get(id);
    const material = planetMaterials.get(id);
    const staticPlanet = planetData.get(id);
    if (!material || !staticPlanet) continue;

    const planetState = planetsState[id];
    const visualParams = planetState?.visualParams;
    const atmosphereGlow = atmosphereGlows.get(id);
    if (atmosphereGlow) {
      updateOrreryAtmosphereGlow({
        x,
        z,
        planetPosition: planetMesh?.position,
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

    const automaticCloudTextureOffset = rotationClock.sampleCloudTextureOffset(
      id,
      visualElapsedMs,
      visualParams?.cloudRotationSpeed ?? staticPlanet.initialState.cloudRotationSpeed
    );
    const automaticRotationY = rotationClock.samplePlanetRotationRadians(
      id,
      visualElapsedMs,
      getSignedPlanetSpinSpeed(
        visualParams?.axisSpinSpeed ?? staticPlanet.initialState.axisSpinSpeed,
        staticPlanet.initialState.axisRotationDirection
      )
    );
    const presentation = planetRotation.resolvePresentation(
      id,
      automaticRotationY,
      automaticCloudTextureOffset,
      timestampMs
    );
    updatePlanetSurfaceMaterial(
      material,
      staticPlanet,
      planetState,
      terraforming[id] !== undefined,
      presentation.cloudTextureOffset
    );
    material.uniforms.uLitBrightness.value = 1;
    material.uniforms.uSunDirection.value.set(-x, 0, -z).normalize();
    material.uniforms.uLightingOverride.value =
      id === 'venus' ? infrastructureController?.getVenusLightingOverride(timestampMs) ?? -1 : -1;
    if (planetMesh) {
      applyPlanetAxialRotation(
        planetMesh,
        staticPlanet.visual.axialTiltDegrees ?? 0,
        presentation.rotationY,
        presentation.rotationX
      );
    }
  }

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

  updateDysonSwarm(dysonSwarm, dysonCoverage, visualElapsedMs);
  if (sunGlow) sunGlow.material.opacity = visualEffectsConfig.sunGlow.intensity;
  if (sunShine) sunShine.material.opacity = visualEffectsConfig.sunShine.intensity;
  applyOrreryFocusVisibility(
    scene,
    planetMeshes,
    hitAreaMeshes,
    planetMaterials,
    atmosphereGlows,
    selectedPlanetId,
    hiddenBodyOpacity,
    sunGlow,
    sunShine,
    presentedPlanetIds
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
