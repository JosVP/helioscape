export interface MercuryBuildingSpriteOffset {
  readonly x: number;
  readonly y: number;
}

/** Pixel offsets from each building's footprint anchor after transparent sprite cropping. */
export const MERCURY_BUILDING_SPRITE_OFFSETS: Readonly<
  Record<string, MercuryBuildingSpriteOffset>
> = {
  mining_outpost: { x: -6, y: 0 },
  volatiles_extractor: { x: -9, y: -2 },
  fusion_reactor: { x: -9, y: 1 },
  solar_array: { x: -35, y: 25 },
  rare_metals_refinery: { x: -7, y: 11 },
  factory: { x: -9, y: -1 },
  mass_driver: { x: -9, y: 10 },
  launch_pad: { x: -11, y: 5 },
  miner: { x: 0, y: 0 },
};

export function getMercuryBuildingSpriteOffset(
  buildingId: string | undefined
): MercuryBuildingSpriteOffset {
  return buildingId
    ? MERCURY_BUILDING_SPRITE_OFFSETS[buildingId] ?? { x: 0, y: 0 }
    : { x: 0, y: 0 };
}
