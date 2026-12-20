export type JovianMoonId = JovianExportSourceId;
export type JovianMoonDestinationId = 'mars' | 'venus';
export type JovianExportSourceId = 'europa' | 'ganymede' | 'callisto';
export type EuropaImpactMissionStatus = 'native' | 'in_transit' | 'destroyed';

export interface EuropaImpactMissionState {
  readonly moonId: JovianMoonId;
  readonly status: EuropaImpactMissionStatus;
  readonly destinationPlanetId: 'venus' | null;
  readonly departureYear: number | null;
  readonly arrivalYear: number | null;
}

export function isImpactMoonUnavailable(
  moonId: string, mission: EuropaImpactMissionState,
  decision: 'wild' | 'europa_impact' | null | undefined, impacted: boolean,
): boolean {
  return mission.moonId === moonId
    && (decision === 'europa_impact' || mission.status !== 'native' || impacted);
}

export function isImpactMoonDestroyed(
  moonId: string, mission: EuropaImpactMissionState, impacted: boolean,
): boolean {
  return mission.moonId === moonId && (mission.status === 'destroyed' || impacted);
}

export interface JovianExportNetworkState {
  readonly source: JovianExportSourceId;
  readonly destination: JovianMoonDestinationId | null;
  readonly activationYear: number | null;
  readonly extractionRate: number;
  readonly deliveredWater: number;
  readonly deliveryProgress: number;
}

export function createInitialEuropaImpactMission(): EuropaImpactMissionState {
  return {
    moonId: 'europa',
    status: 'native',
    destinationPlanetId: null,
    departureYear: null,
    arrivalYear: null,
  };
}

export function createInitialJovianExportNetworks(): Record<JovianExportSourceId, JovianExportNetworkState> {
  return {
    europa: createInactiveExportNetwork('europa'),
    ganymede: createInactiveExportNetwork('ganymede'),
    callisto: createInactiveExportNetwork('callisto'),
  };
}

function createInactiveExportNetwork(source: JovianExportSourceId): JovianExportNetworkState {
  return { source, destination: null, activationYear: null, extractionRate: 0, deliveredWater: 0,
    deliveryProgress: 0 };
}
