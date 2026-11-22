export type OrreryInfrastructureArchetype =
  | 'array'
  | 'ring'
  | 'relay'
  | 'ship'
  | 'station'
  | 'tank-depot';

export type OrreryInfrastructureVisualModel =
  | 'day-night-regulator'
  | 'dyson-relay'
  | 'equatorial-ring'
  | 'magnetic-umbrella'
  | 'mirror-array'
  | 'orbital-deployment-network'
  | 'shade-array'
  | 'skyhook'
  | 'volatile-depot';

export type OrreryInfrastructureBioField =
  | 'atmosphericCatalystShipsBuilt'
  | 'bioreactorBatchesActive'
  | 'odnBuilt'
  | 'precipitationEnginesBuilt';

export type OrreryInfrastructureActivation =
  | {
      readonly type: 'bio';
      readonly field: OrreryInfrastructureBioField;
      readonly activePhaseIndexes: readonly number[];
    }
  | { readonly type: 'choice'; readonly id: string }
  | { readonly type: 'infrastructure'; readonly componentId: string }
  | { readonly type: 'infrastructure-all'; readonly componentIds: readonly string[] };

export interface OrreryLaserConstellationTextures {
  readonly panelFront: string;
  readonly panelBack: string;
  readonly generator: string;
  readonly chassis: string;
}

export interface OrreryLaserConstellationConfig {
  readonly count: number;
  readonly orbitPeriodYears: number;
  readonly orbitPlaneInclinationsDegrees: readonly number[];
  readonly orbitPlanePhaseDegrees: readonly number[];
  readonly orbitRadiusStepFactor: number;
  readonly textures: OrreryLaserConstellationTextures;
}

export interface OrreryMagneticUmbrellaTextures {
  readonly coil: string;
  readonly core: string;
  readonly thruster: string;
}

export interface OrreryEquatorialRingTextures {
  readonly conductor: string;
  readonly serviceNode: string;
  readonly radiator: string;
}

export interface OrreryDysonRelayTextures {
  readonly receiver: string;
  readonly core: string;
  readonly emitter: string;
  readonly radiator: string;
}

export interface OrreryMirrorArrayTextures {
  readonly membrane: string;
  readonly backing: string;
  readonly controlBus: string;
}

export interface OrreryVenusShadeTextures {
  readonly front: string;
  readonly back: string;
}

export interface OrreryVolatileDepotTextures {
  readonly structure: string;
  readonly hub: string;
  readonly co2Canister: string;
  readonly nitrogenCanister: string;
  readonly radiator: string;
}

export interface OrreryOrbitalDeploymentNetworkTextures {
  readonly structure: string;
  readonly hub: string;
  readonly satellite: string;
  readonly payload: string;
  readonly aperture: string;
}

export interface OrreryOrbitalDeploymentNetworkConfig {
  readonly hubOrbitRadiusFactor: number;
  readonly hubOrbitPeriodYears: number;
  readonly hubPlaneInclinationDegrees: number;
  readonly hubPlaneLongitudeDegrees: number;
  readonly hubPhaseDegrees: number;
  readonly satelliteOrbitRadiusFactor: number;
  readonly satelliteOrbitPeriodYears: number;
  readonly satellitePlaneInclinationsDegrees: readonly number[];
  readonly satellitePlaneLongitudeDegrees: readonly number[];
  readonly satellitePhaseDegrees: readonly number[];
  readonly satelliteOrbitRadiusStepFactor: number;
  readonly textures: OrreryOrbitalDeploymentNetworkTextures;
}

export interface OrreryInfrastructurePreset {
  readonly id: string;
  readonly anchorId: string;
  readonly archetype: OrreryInfrastructureArchetype;
  readonly activation: OrreryInfrastructureActivation;
  readonly orbitRadiusFactor: number;
  readonly orbitAngleDegrees: number;
  readonly inclinationDegrees: number;
  readonly scale: number;
  readonly color: string;
  readonly panelTexture: string;
  readonly visualModel?: OrreryInfrastructureVisualModel;
  readonly shadeSunwardOrbitFraction?: number;
  readonly relayNightsideAngleDegrees?: number;
  readonly dayNightCycleDays?: number;
  readonly dayNightVisualPeriodYears?: number;
  readonly axialSpinRotationsPerGameYear?: number;
  readonly deactivatedByActionIds?: readonly string[];
  readonly laserConstellation?: OrreryLaserConstellationConfig;
  readonly magneticUmbrellaTextures?: OrreryMagneticUmbrellaTextures;
  readonly equatorialRingTextures?: OrreryEquatorialRingTextures;
  readonly dysonRelayTextures?: OrreryDysonRelayTextures;
  readonly mirrorArrayTextures?: OrreryMirrorArrayTextures;
  readonly venusShadeTextures?: OrreryVenusShadeTextures;
  readonly volatileDepotTextures?: OrreryVolatileDepotTextures;
  readonly orbitalDeploymentNetwork?: OrreryOrbitalDeploymentNetworkConfig;
}
