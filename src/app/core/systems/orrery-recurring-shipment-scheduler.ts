import type {
  ActiveOrreryShipmentDot,
  JovianExportNetworkState,
  JovianExportSourceId,
} from '@app/core/models';

const VISUAL_ICE_CANISTER_VOLUME = 100;
const JOVIAN_TRANSIT_YEARS = 12;
const NITROGEN_LAUNCH_INTERVAL_YEARS = 2;
const NITROGEN_TRANSIT_YEARS = 3;

export function buildRecurringExportDots(
  currentYear: number,
  networks: Readonly<Record<JovianExportSourceId, JovianExportNetworkState>>,
  nitrogenActivationYear: number | null,
): ActiveOrreryShipmentDot[] {
  const dots: ActiveOrreryShipmentDot[] = [];
  for (const network of Object.values(networks)) {
    if (network.destination === null || network.activationYear === null || network.extractionRate <= 0) {
      continue;
    }
    addRecurringDots(
      dots,
      `processed-ice:${network.source}:${network.destination}`,
      'processed_ice',
      network.source,
      network.destination,
      network.activationYear,
      VISUAL_ICE_CANISTER_VOLUME / network.extractionRate,
      JOVIAN_TRANSIT_YEARS,
      currentYear,
    );
  }
  if (nitrogenActivationYear !== null) {
    addRecurringDots(dots, 'nitrogen:venus:mars', 'nitrogen', 'venus', 'mars',
      nitrogenActivationYear, NITROGEN_LAUNCH_INTERVAL_YEARS, NITROGEN_TRANSIT_YEARS, currentYear);
  }
  return dots;
}

function addRecurringDots(
  dots: ActiveOrreryShipmentDot[],
  routeId: string,
  kind: ActiveOrreryShipmentDot['kind'],
  originPlanetId: ActiveOrreryShipmentDot['originPlanetId'],
  destinationPlanetId: ActiveOrreryShipmentDot['destinationPlanetId'],
  activationYear: number,
  launchIntervalYears: number,
  transitYears: number,
  currentYear: number,
): void {
  const firstIndex = Math.max(0, Math.ceil(
    (currentYear - transitYears - activationYear) / launchIntervalYears,
  ));
  const lastIndex = Math.floor((currentYear - activationYear) / launchIntervalYears);
  for (let index = firstIndex; index <= lastIndex; index += 1) {
    const launchedYear = activationYear + index * launchIntervalYears;
    const arrivalYear = launchedYear + transitYears;
    dots.push({
      id: `${routeId}:${index}`,
      routeId,
      kind,
      originPlanetId,
      destinationPlanetId,
      propulsionMode: 'mass_driver',
      launchWindowPolicy: 'none',
      launchedYear,
      arrivalYear,
      progress: (currentYear - launchedYear) / transitYears,
      motionEasing: 'linear',
      arrivalPolicy: 'predicted',
    });
  }
}
