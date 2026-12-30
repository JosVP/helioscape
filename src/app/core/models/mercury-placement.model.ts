export type PlacementReason =
  | 'wrong_slot_type'
  | 'reserved_slot'
  | 'occupied'
  | 'out_of_bounds'
  | 'research_required'
  | 'insufficient_materials'
  | 'instance_limit'
  | 'no_build';

export interface PlacementResult {
  valid: boolean;
  reason: PlacementReason | null;
  footprintTiles: Array<[number, number]>;
  blockedTiles: Array<[number, number]>;
}
