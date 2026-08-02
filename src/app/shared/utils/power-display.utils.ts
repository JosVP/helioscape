export interface PowerValueDisplay {
  readonly value: number;
  readonly unit: 'GW' | 'TW' | 'PW' | 'EW' | 'ZW' | 'YW';
}

export interface PowerDisplay {
  readonly consumed: PowerValueDisplay;
  readonly generated: PowerValueDisplay;
}

interface PowerUnitDefinition {
  readonly unit: PowerValueDisplay['unit'];
  readonly watts: number;
}

const POWER_UNITS: readonly PowerUnitDefinition[] = [
  { unit: 'YW', watts: 1e24 },
  { unit: 'ZW', watts: 1e21 },
  { unit: 'EW', watts: 1e18 },
  { unit: 'PW', watts: 1e15 },
  { unit: 'TW', watts: 1e12 },
  { unit: 'GW', watts: 1e9 },
];

export function buildPowerDisplay(consumedWatts: number, generatedWatts: number): PowerDisplay {
  return {
    consumed: buildPowerValueDisplay(consumedWatts),
    generated: buildPowerValueDisplay(generatedWatts),
  };
}

function buildPowerValueDisplay(watts: number): PowerValueDisplay {
  const scale = POWER_UNITS.find((candidate) => watts >= candidate.watts)
    ?? POWER_UNITS[POWER_UNITS.length - 1];
  return { value: watts / scale.watts, unit: scale.unit };
}
