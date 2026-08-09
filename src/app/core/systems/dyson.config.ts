import type { ResourceStore } from '@app/core/models';

/** IAU nominal solar luminosity (Resolution B3). */
export const SOLAR_LUMINOSITY_WATTS = 3.828e26;
/** Mean Mercury-Sun distance used as the swarm's representative orbital radius. */
export const DYSON_ORBIT_RADIUS_METRES = 57.91e9;
/** Each collector is one square kilometre. */
export const DYSON_PANEL_AREA_SQUARE_METRES = 1e6;

export const DYSON_PANEL_EFFICIENCY: Readonly<Record<'basic' | 'mid' | 'hardened', number>> = {
  basic: 0.30,
  mid: 0.35,
  hardened: 0.40,
};

const DYSON_SHELL_AREA_SQUARE_METRES = 4 * Math.PI * DYSON_ORBIT_RADIUS_METRES ** 2;
const INCIDENT_WATTS_PER_PANEL = SOLAR_LUMINOSITY_WATTS
  * DYSON_PANEL_AREA_SQUARE_METRES / DYSON_SHELL_AREA_SQUARE_METRES;

export const DYSON_ENERGY_PER_PANEL: Readonly<Record<'basic' | 'mid' | 'hardened', number>> = {
  basic: INCIDENT_WATTS_PER_PANEL * DYSON_PANEL_EFFICIENCY.basic,
  mid: INCIDENT_WATTS_PER_PANEL * DYSON_PANEL_EFFICIENCY.mid,
  hardened: INCIDENT_WATTS_PER_PANEL * DYSON_PANEL_EFFICIENCY.hardened,
};

export const TOTAL_PANELS_FOR_FULL_COVERAGE = Math.round(
  DYSON_SHELL_AREA_SQUARE_METRES / DYSON_PANEL_AREA_SQUARE_METRES,
);
export const DYSON_CME_CHANCE_PER_YEAR = 0.005;
export const DYSON_CME_DAMAGE_FRACTION = 0.02;

/** Approximate collector count borrowed for a Venus-sized L1 shade. */
export const VENUS_SHADE_PANELS_REQUIRED = 100_000_000;
/** Approximate collector count borrowed for Path A city-scale day/night mirrors. */
export const VENUS_TERMINATOR_MIRROR_PANELS = 5_000_000;

export const DYSON_UPGRADE_COST_MID: Readonly<ResourceStore> = {
  commonOre: 0,
  rareMetals: 50,
  polarVolatiles: 0,
};

export const DYSON_UPGRADE_COST_HARDENED: Readonly<ResourceStore> = {
  commonOre: 0,
  rareMetals: 150,
  polarVolatiles: 20,
};

export const DYSON_COVERAGE_MILESTONES: ReadonlyArray<{
  readonly percent: number;
  readonly milestoneId: string;
}> = [
  { percent: 10, milestoneId: 'dyson_10_percent' },
  { percent: 25, milestoneId: 'dyson_25_percent' },
  { percent: 50, milestoneId: 'dyson_50_percent' },
  { percent: 100, milestoneId: 'dyson_100_percent' },
];
