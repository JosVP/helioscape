// @vitest-environment jsdom

import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { DEBUG_CONFIG, DEBUG_MODE_AVAILABLE, DebugService } from './debug.service';
import type { DebugConfiguration } from './debug.service';

const ALL_FEATURES_ENABLED: DebugConfiguration = {
  enabled: true,
  disableTerraformingStartingGate: true,
  oneSecondTerraforming: true,
  bypassTerraformingRequirements: true,
  crashEuropa: true,
  disableMercurySetup: true,
  enableRightClick: true,
  enableAllClicks: true,
  unlimitedResources: true,
  enableTimeControl: true,
  instantResearch: true,
  enableColonization: true,
  researchLayoutEditor: true,
  mercuryUnlocked: true,
  mercuryBaseAvailable: true,
  showMercuryGrid: true,
  fullDysonSwarm: true,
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
    expect(service.disableTerraformingStartingGate()).toBe(false);
    expect(service.oneSecondTerraforming()).toBe(false);
    expect(service.bypassTerraformingRequirements()).toBe(false);
    expect(service.crashEuropa()).toBe(false);
    expect(service.disableMercurySetup()).toBe(false);
    expect(service.enableRightClick()).toBe(false);
    expect(service.enableAllClicks()).toBe(false);
    expect(service.unlimitedResources()).toBe(false);
    expect(service.enableTimeControl()).toBe(false);
    expect(service.instantResearch()).toBe(false);
    expect(service.enableColonization()).toBe(false);
    expect(service.researchLayoutEditor()).toBe(false);
    expect(service.mercuryUnlocked()).toBe(false);
    expect(service.mercuryBaseAvailable()).toBe(false);
    expect(service.showMercuryGrid()).toBe(false);
    expect(service.fullDysonSwarm()).toBe(false);
  });

  it('exposes enabled feature flags in development mode', () => {
    const service = setup(ALL_FEATURES_ENABLED);

    expect(service.debuggingEnabled()).toBe(true);
    expect(service.disableTerraformingStartingGate()).toBe(true);
    expect(service.oneSecondTerraforming()).toBe(true);
    expect(service.bypassTerraformingRequirements()).toBe(true);
    expect(service.crashEuropa()).toBe(true);
    expect(service.disableMercurySetup()).toBe(true);
    expect(service.enableRightClick()).toBe(true);
    expect(service.enableAllClicks()).toBe(true);
    expect(service.unlimitedResources()).toBe(true);
    expect(service.enableTimeControl()).toBe(true);
    expect(service.instantResearch()).toBe(true);
    expect(service.enableColonization()).toBe(true);
    expect(service.researchLayoutEditor()).toBe(true);
    expect(service.mercuryUnlocked()).toBe(true);
    expect(service.mercuryBaseAvailable()).toBe(true);
    expect(service.showMercuryGrid()).toBe(true);
    expect(service.fullDysonSwarm()).toBe(true);
  });

  it('disables debugging when development mode is unavailable', () => {
    const service = setup(ALL_FEATURES_ENABLED, false);

    expect(service.debuggingEnabled()).toBe(false);
    expect(service.disableTerraformingStartingGate()).toBe(false);
    expect(service.oneSecondTerraforming()).toBe(false);
    expect(service.bypassTerraformingRequirements()).toBe(false);
    expect(service.crashEuropa()).toBe(false);
    expect(service.disableMercurySetup()).toBe(false);
    expect(service.enableRightClick()).toBe(false);
    expect(service.enableAllClicks()).toBe(false);
    expect(service.unlimitedResources()).toBe(false);
    expect(service.enableTimeControl()).toBe(false);
    expect(service.instantResearch()).toBe(false);
    expect(service.enableColonization()).toBe(false);
    expect(service.researchLayoutEditor()).toBe(false);
    expect(service.mercuryUnlocked()).toBe(false);
    expect(service.mercuryBaseAvailable()).toBe(false);
    expect(service.showMercuryGrid()).toBe(false);
    expect(service.fullDysonSwarm()).toBe(false);
  });

  it('allows the terraforming overrides to be configured independently', () => {
    const service = setup({ ...ALL_FEATURES_ENABLED, oneSecondTerraforming: false });
    expect(service.oneSecondTerraforming()).toBe(false);
    expect(service.bypassTerraformingRequirements()).toBe(true);
  });
});
