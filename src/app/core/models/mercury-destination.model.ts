export type MercuryDestinationId =
  | 'earth'
  | 'mars'
  | 'venus'
  | 'titan'
  | 'europa'
  | 'enceladus'
  | 'ganymede'
  | 'callisto'
  | 'asteroid_belt'
  | 'jupiter'
  | 'saturn'
  | 'uranus'
  | 'neptune';

export interface MercuryDestination {
  id: MercuryDestinationId;
  displayName: string;
  transitYears: number;
  requiredComponentIds?: string[];
  purpose?: 'poc';
  notice?: string;
}
