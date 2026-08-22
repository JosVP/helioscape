export interface EarthSettlerTransit {
  readonly id: string;
  readonly settlers: number;
  readonly launchedYear: number;
  readonly arrivalYear: number;
  readonly propulsionMode: 'chemical' | 'fusion';
}
