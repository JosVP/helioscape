export interface MoonFacility {
  readonly id: string;
  readonly displayName: string;
  readonly description: string;
}

export type CelestialMoonId =
  | 'moon'
  | 'phobos'
  | 'deimos'
  | 'io'
  | 'europa'
  | 'ganymede'
  | 'callisto'
  | 'mimas'
  | 'enceladus'
  | 'tethys'
  | 'dione'
  | 'rhea'
  | 'titan'
  | 'iapetus'
  | 'miranda'
  | 'ariel'
  | 'umbriel'
  | 'titania'
  | 'oberon'
  | 'proteus'
  | 'triton'
  | 'nereid';
export type MoonParentId = 'earth' | 'mars' | 'venus' | 'jupiter' | 'saturn' | 'uranus' | 'neptune';

export interface MoonOperationalState {
  readonly moonId: CelestialMoonId;
  readonly parentId: MoonParentId;
  readonly parentDisplayName: string;
  readonly status: 'native_orbit' | 'relocated_orbit' | 'destroyed';
  readonly statusLabel: string;
}

export interface MoonVisualData {
  readonly menuIcon?: string;
  readonly visualRadius: number;
  readonly orbitRadius: number;
  readonly orbitalPeriodEarthDays?: number;
  readonly rotationPeriodEarthDays?: number;
  readonly rotationDirection?: 'prograde' | 'retrograde';
  readonly axialTiltDegrees?: number;
  /** Legacy test-fixture field. Authored moon data uses orbitalPeriodEarthDays. */
  readonly orbitSpeed?: number;
  readonly inclinationDegrees: number;
  readonly initialAngle: number;
  readonly color: string;
  readonly shape: 'sphere' | 'irregular';
  readonly axisScale: readonly [number, number, number];
  readonly nativeOrreryPosition: readonly [number, number, number];
}

export interface MoonData {
  readonly id: CelestialMoonId;
  readonly displayName: string;
  readonly nativeParentId: Exclude<MoonParentId, 'venus'>;
  readonly nativeParentDisplayName: string;
  readonly systemDesignation: string;
  readonly subtitle: string;
  readonly description: string;
  readonly meanDiameterKm: number;
  readonly dimensionsKm: readonly [number, number, number];
  readonly composition: string;
  readonly isRelocatable: boolean;
  readonly visual: MoonVisualData;
  readonly facilities: readonly MoonFacility[];
}
