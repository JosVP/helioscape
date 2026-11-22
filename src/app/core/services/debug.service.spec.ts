// @vitest-environment jsdom

import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { DEBUG_CONFIG, DEBUG_MODE_AVAILABLE, DebugService } from './debug.service';
import type { DebugConfiguration } from './debug.service';

const ALL_FEATURES_ENABLED: DebugConfiguration = {
  enabled: true,
  enableTerraforming: true,
  oneSecondTerraforming: true,
  bypassTerraformingRequirements: true,
  crashEuropa: true,
  mercurySkipSetup: true,
  enableRightClick: true,
  enableAllClicks: true,
  mercuryUnlimitedResources: true,
  enableTimeControl: true,
  researchHubInstantResearch: true,
  enableColonization: true,
  researchHubLayoutEditor: true,
  mercuryGridBuilder: true,
  mercuryUnlocked: true,
  mercuryBaseAvailable: true,
  mercuryShowGrid: true,
  fullDysonSwarm: true,
  showMarsLaserArrays: true,
  showMarsStatiteMirrors: true,
  showMarsUmbrella: true,
  showMarsEquatorialRing: true,
  showVenusShadeMirror: true,
  showVenusDayNightMirrors: true,
  showMarsSkyHook: true,
  showVenusSkyHook: true,
  showMarsDysonRelay: true,
  showVenusDysonRelay: true,
  showEarthDysonRelay: true,
  showMarsPrecipitationEngine: true,
  showVenusOrbitalDeploymentNetwork: true,
  showVenusOrbitalVolatileDepot: true,
  showMarsOrbitalBioreactor: true,
};

describe('DebugService', () => {
  function setup(config: DebugConfiguration, available = true): DebugService {
    TestBed.configureTestingModule({
      providers: [
        DebugService,
        { provide: DEBUG_CONFIG, useValue: config },
        { provide: DEBUG_MODE_AVAILABLE, useValue: available },
      ],
    });
    return TestBed.inject(DebugService);
  }

  beforeEach(() => {
    window.localStorage.clear();
    TestBed.resetTestingModule();
  });

  it('master switch disables every feature flag', () => {
    const service = setup({ ...ALL_FEATURES_ENABLED, enabled: false });

    expect(service.debuggingEnabled()).toBe(false);
    expect(service.enableTerraforming()).toBe(false);
    expect(service.oneSecondTerraforming()).toBe(false);
    expect(service.bypassTerraformingRequirements()).toBe(false);
    expect(service.crashEuropa()).toBe(false);
    expect(service.mercurySkipSetup()).toBe(false);
    expect(service.enableRightClick()).toBe(false);
    expect(service.enableAllClicks()).toBe(false);
    expect(service.mercuryUnlimitedResources()).toBe(false);
    expect(service.enableTimeControl()).toBe(false);
    expect(service.researchHubInstantResearch()).toBe(false);
    expect(service.enableColonization()).toBe(false);
    expect(service.researchHubLayoutEditor()).toBe(false);
    expect(service.mercuryGridBuilder()).toBe(false);
    expect(service.mercuryUnlocked()).toBe(false);
    expect(service.mercuryBaseAvailable()).toBe(false);
    expect(service.mercuryShowGrid()).toBe(false);
    expect(service.fullDysonSwarm()).toBe(false);
    expect(service.isOrreryInfrastructureForcedVisible('mars-magnetic-umbrella')).toBe(false);
  });

  it('exposes enabled feature flags in development mode', () => {
    const service = setup(ALL_FEATURES_ENABLED);

    expect(service.debuggingEnabled()).toBe(true);
    expect(service.enableTerraforming()).toBe(true);
    expect(service.oneSecondTerraforming()).toBe(true);
    expect(service.bypassTerraformingRequirements()).toBe(true);
    expect(service.crashEuropa()).toBe(true);
    expect(service.mercurySkipSetup()).toBe(true);
    expect(service.enableRightClick()).toBe(true);
    expect(service.enableAllClicks()).toBe(true);
    expect(service.mercuryUnlimitedResources()).toBe(true);
    expect(service.enableTimeControl()).toBe(true);
    expect(service.researchHubInstantResearch()).toBe(true);
    expect(service.enableColonization()).toBe(true);
    expect(service.researchHubLayoutEditor()).toBe(true);
    expect(service.mercuryGridBuilder()).toBe(true);
    expect(service.mercuryUnlocked()).toBe(true);
    expect(service.mercuryBaseAvailable()).toBe(true);
    expect(service.mercuryShowGrid()).toBe(true);
    expect(service.fullDysonSwarm()).toBe(true);
    const forcedPresetIds = [
      'mars-laser-arrays',
      'mars-statite-mirrors',
      'mars-magnetic-umbrella',
      'mars-equatorial-ring',
      'venus-dedicated-shade',
      'venus-day-night-mirrors',
      'mars-skyhook',
      'venus-skyhook',
      'mars-dyson-relay',
      'venus-dyson-relay',
      'earth-dyson-relay',
      'mars-precipitation-engine',
      'venus-orbital-deployment-network',
      'mars-orbital-bioreactor',
      'venus-tank-depot',
    ];
    expect(forcedPresetIds.every((id) => service.isOrreryInfrastructureForcedVisible(id))).toBe(
      true
    );
    expect(service.isOrreryInfrastructureForcedVisible('venus-dyson-shade')).toBe(false);
    expect(service.isOrreryInfrastructureForcedVisible('unknown')).toBe(false);
  });

  it('forces only the Venus orbital volatile depot when its option is enabled', () => {
    const service = setup({
      ...ALL_FEATURES_ENABLED,
      showVenusOrbitalVolatileDepot: true,
      showVenusOrbitalDeploymentNetwork: false,
    });

    expect(service.isOrreryInfrastructureForcedVisible('venus-tank-depot')).toBe(true);
    expect(
      service.isOrreryInfrastructureForcedVisible('venus-orbital-deployment-network')
    ).toBe(false);
  });

  it('disables debugging when development mode is unavailable', () => {
    const service = setup(ALL_FEATURES_ENABLED, false);

    expect(service.debuggingEnabled()).toBe(false);
    expect(service.enableTerraforming()).toBe(false);
    expect(service.oneSecondTerraforming()).toBe(false);
    expect(service.bypassTerraformingRequirements()).toBe(false);
    expect(service.crashEuropa()).toBe(false);
    expect(service.mercurySkipSetup()).toBe(false);
    expect(service.enableRightClick()).toBe(false);
    expect(service.enableAllClicks()).toBe(false);
    expect(service.mercuryUnlimitedResources()).toBe(false);
    expect(service.enableTimeControl()).toBe(false);
    expect(service.researchHubInstantResearch()).toBe(false);
    expect(service.enableColonization()).toBe(false);
    expect(service.researchHubLayoutEditor()).toBe(false);
    expect(service.mercuryGridBuilder()).toBe(false);
    expect(service.mercuryUnlocked()).toBe(false);
    expect(service.mercuryBaseAvailable()).toBe(false);
    expect(service.mercuryShowGrid()).toBe(false);
    expect(service.fullDysonSwarm()).toBe(false);
    expect(service.isOrreryInfrastructureForcedVisible('mars-magnetic-umbrella')).toBe(false);
  });

  it('allows the terraforming overrides to be configured independently', () => {
    const service = setup({ ...ALL_FEATURES_ENABLED, oneSecondTerraforming: false });
    expect(service.oneSecondTerraforming()).toBe(false);
    expect(service.bypassTerraformingRequirements()).toBe(true);
  });

  it('requires explicit right-click enablement even when all clicks are enabled', () => {
    const service = setup({ ...ALL_FEATURES_ENABLED, enableRightClick: false });
    expect(service.enableAllClicks()).toBe(true);
    expect(service.enableRightClick()).toBe(false);
  });
});
