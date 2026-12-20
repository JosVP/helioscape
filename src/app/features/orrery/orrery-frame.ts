import { updatePlanetSurfaceMaterial } from '@app/shared/rendering/planet-surface-material';
import { updatePlanetOcean } from '@app/shared/rendering/planet-ocean-rendering';
import { updateOrreryAtmosphereGlow } from './orrery-atmosphere-frame';
import type { OrreryFrameParams } from './orrery-frame.types';
import { applyOrreryMoonCarouselPresentation, updateOrreryMoons } from './orrery-moons';
import { updateOrreryPlanetOrbits } from './orrery-orbit-frame';
import { updateOrreryShipments, updateOrreryShipmentVisualGameYear } from './orrery-shipments';
import { updateAsteroidBelt } from './orrery-asteroid-belt';
import { applyPlanetAxialRotation, getSignedPlanetSpinSpeed } from './orrery-body-orientation';
import { renderOrreryFinalFrame } from './orrery-final-frame';

const ORRERY_ORBIT_OPACITY = 0.2;
const ORRERY_ORBIT_HOVER_OPACITY = 0.5;

export function renderOrreryFrame(params: OrreryFrameParams): void {
  const {
    isPaused,
    planetsState,
    terraforming,
    oceanGeography,
    earthFlags,
    bioPhases,
    europaImpacted,
    europaImpactMission,
    frameMultiplier,
    timestampMs,
    visualElapsedMs,
    rotationClock,
    planetRotation,
    updateCamera,
    camera,
    visualEffectsConfig,
    hoveredPlanetId,
    externalHoveredPlanetId,
    selectedPlanetId,
    hiddenBodyOpacity,
    moonVisibilityOpacity,
    orbitBaseColor,
    orbitHoverColor,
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
    applyOrreryMoonCarouselPresentation(moons, terraforming, europaImpacted, presentedPlanetIds, europaImpactMission);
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
    if (oceanGeography?.[id]) {
      updatePlanetOcean(material, { planet: staticPlanet, state: planetState,
        terraforming: terraforming[id], impacted: europaImpacted, geography: oceanGeography[id] });
    }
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

  renderOrreryFinalFrame(params, presentedPlanetIds);
}
