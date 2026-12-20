import { OrreryOpacityTransitionController } from './orrery-focus-visibility';

const COLONIZATION_SHADOW_FADE_MS = 500;

interface ColonizationLightingMaterial {
  readonly uniforms: { readonly uColonizationLightingMix: { value: number } };
}

export class OrreryColonizationLighting {
  private readonly transitions = new Map<string, OrreryOpacityTransitionController>();

  update(
    materials: ReadonlyMap<string, ColonizationLightingMaterial>,
    activePlanetId: string | null,
    selectedPlanetId: string | null,
    timestampMs: number,
  ): void {
    for (const [id, material] of materials) {
      let transition = this.transitions.get(id);
      if (!transition) {
        transition = new OrreryOpacityTransitionController();
        this.transitions.set(id, transition);
      }
      const target = id === activePlanetId && id === selectedPlanetId ? 0 : 1;
      material.uniforms.uColonizationLightingMix.value =
        1 - transition.update(target, timestampMs, COLONIZATION_SHADOW_FADE_MS);
    }
  }
}
