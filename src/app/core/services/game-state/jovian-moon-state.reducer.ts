import type {
  EuropaImpactMissionState, JovianExportNetworkState, JovianExportSourceId,
  JovianMoonDestinationId,
} from '@app/core/models';

type JovianExportNetworks = Record<JovianExportSourceId, JovianExportNetworkState>;

export function startEuropaImpactMission(
  mission: EuropaImpactMissionState,
  departureYear: number,
  arrivalYear: number,
): EuropaImpactMissionState {
  if (mission.status !== 'native') return mission;
  return { moonId: 'europa', status: 'in_transit', destinationPlanetId: 'venus',
    departureYear, arrivalYear };
}

export function completeEuropaImpactMission(
  mission: EuropaImpactMissionState, year: number,
): EuropaImpactMissionState {
  if (mission.status !== 'in_transit' || mission.arrivalYear === null || mission.arrivalYear > year) {
    return mission;
  }
  return { ...mission, status: 'destroyed' };
}

export function activateJovianExportNetwork(
  networks: JovianExportNetworks,
  source: JovianExportSourceId,
  destination: JovianMoonDestinationId,
  activationYear: number,
  extractionRate: number,
): JovianExportNetworks {
  const current = networks[source];
  if (current.destination !== null && current.destination !== destination) return networks;
  return {
    ...networks,
    [source]: {
      ...current,
      destination,
      activationYear: current.activationYear ?? activationYear,
      extractionRate,
    },
  };
}

export function progressJovianExportNetwork(
  networks: JovianExportNetworks,
  source: JovianExportSourceId,
  deliveredWater: number,
  deliveryProgress: number,
): JovianExportNetworks {
  const current = networks[source];
  if (current.destination === null || deliveredWater <= current.deliveredWater) return networks;
  return {
    ...networks,
    [source]: { ...current, deliveredWater, deliveryProgress },
  };
}
