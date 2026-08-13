export type DysonAllocationId =
  | 'swarm_growth'
  | 'venus_shade'
  | 'venus_terminator_mirrors'
  | 'sky_city_active_lift'
  | 'stellar_engine';

export type DysonAllocationStatus = 'active' | 'available' | 'dedicated' | 'reserved';

export interface DysonAllocationRow {
  readonly id: DysonAllocationId;
  readonly label: string;
  readonly detail: string;
  readonly panelCount: number;
  readonly percentOfCurrentSwarm: number;
  readonly status: DysonAllocationStatus;
}

export interface DysonMilestoneProjection {
  readonly coveragePercent: 25 | 50 | 100;
  readonly yearsRemaining: number | null;
}

export interface DysonComposition {
  readonly basic: number;
  readonly mid: number;
  readonly hardened: number;
}

export interface DysonPowerUsageRow {
  readonly id: string;
  readonly label: string;
  readonly location: string;
  readonly demandGw: number;
  readonly priority: 'critical' | 'normal';
}
