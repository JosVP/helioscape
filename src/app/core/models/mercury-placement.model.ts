export type PlacementReason =
  | 'wrong_slot_type'
  | 'reserved_slot'
  | 'occupied'
  | 'out_of_bounds'
  | 'insufficient_materials'
  | 'insufficient_power'
  | 'no_build';

export interface PlacementResult {
  valid: boolean;
  reason: PlacementReason | null;
  footprintTiles: Array<[number, number]>;
  blockedTiles: Array<[number, number]>;
}
