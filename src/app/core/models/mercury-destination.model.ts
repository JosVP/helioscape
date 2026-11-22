export type MercuryDestinationId =
  | 'earth'
  | 'mars'
  | 'venus'
  | 'titan'
  | 'europa'
  | 'ganymede'
  | 'callisto'
  | 'asteroid_belt';

export interface MercuryDestination {
  id: MercuryDestinationId;
  displayName: string;
  transitYears: number;
  requiredComponentIds?: string[];
}
