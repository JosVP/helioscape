import { updateDysonSwarm } from './orrery-dyson-swarm';
import { applyOrreryFocusVisibility } from './orrery-focus-visibility';
import type { OrreryFrameParams } from './orrery-frame.types';
import { ORRERY_SUN_RADIUS } from './orrery-scene.config';

export function renderOrreryFinalFrame(
  params: OrreryFrameParams, presentedPlanetIds: readonly string[],
): void {
  const { dysonSwarm, dysonCoverage, visualElapsedMs, sunGlow, sunShine,
    visualEffectsConfig, scene, planetMeshes, hitAreaMeshes, planetMaterials, atmosphereGlows,
    selectedPlanetId, hiddenBodyOpacity, camera, sunSpriteCameraDirection,
    sunSpriteWorldPosition, composer, renderer } = params;
  updateDysonSwarm(dysonSwarm, dysonCoverage, visualElapsedMs);
  if (sunGlow) sunGlow.material.opacity = visualEffectsConfig.sunGlow.intensity;
  if (sunShine) sunShine.material.opacity = visualEffectsConfig.sunShine.intensity;
  applyOrreryFocusVisibility(scene, planetMeshes, hitAreaMeshes, planetMaterials, atmosphereGlows,
    selectedPlanetId, hiddenBodyOpacity, sunGlow, sunShine, presentedPlanetIds);
  camera.getWorldDirection(sunSpriteCameraDirection);
  sunSpriteWorldPosition.copy(sunSpriteCameraDirection).multiplyScalar(-ORRERY_SUN_RADIUS * 1.01);
  if (sunGlow) sunGlow.sprite.quaternion.copy(camera.quaternion);
  if (sunShine) {
    sunShine.sprite.position.copy(sunSpriteWorldPosition);
    sunShine.sprite.quaternion.copy(camera.quaternion);
  }
  params.beforeRender();
  if (composer) composer.render();
  else renderer.render(scene, camera);
}
