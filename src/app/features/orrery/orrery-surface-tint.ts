import type { PlanetVisualParams } from '@app/core/models';

/** Returns the live terraforming atmosphere hue without tinting unchanged worlds. */
export function resolvePlanetSurfaceTint(
  hasTerraformingState: boolean,
  visualParams: PlanetVisualParams | undefined
): string | null {
  return hasTerraformingState ? visualParams?.atmosphereColor ?? null : null;
}
