import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { GameStateService } from '@app/core/services/game-state.service';
import { VenusCloudSettlementService } from '@app/core/systems/colonization/venus-cloud-settlement.service';
import { preparedCloudSites } from '@app/core/testing/colonization-test-data';
import { configureColonizationTest } from './colonization-panel.spec-helpers';

describe('shared cloud-settlement draft submission', () => {
  it('funds components and reserves passenger support without creating residents', () => {
    configureColonizationTest('venus');
    const gameState = TestBed.inject(GameStateService);
    const cloud = TestBed.inject(VenusCloudSettlementService);
    const site = preparedCloudSites.find(candidate => candidate.authoringStatus === 'placeholder');
    if (!site) throw new Error('Expected prepared placeholder cloud site');
    const request = { name: 'New cloud settlement', siteId: site.definition.id,
      primaryFocus: 'agriculture' as const, settlers: 20_000, investmentPresetId: 'accelerated' as const };
    const beforeResources = gameState.mercuryResources();
    const beforePool = gameState.colonization().earthSettlerPool;
    const evaluation = cloud.evaluateStart(request);
    expect(evaluation).toMatchObject({ isValid: true, reason: null });
    expect(cloud.start(request)).toBe(true);
    const project = cloud.projects()[0];
    if (!project) throw new Error('Expected funded cloud project');
    expect(project).toMatchObject({ name: request.name, siteId: request.siteId,
      settlersCommitted: request.settlers, completedComponentIds: [] });
    expect(gameState.mercuryBuildQueue().map(item => item.componentId)).toEqual(project.requiredComponentIds);
    const allocation = gameState.colonization().earthSettlerPool.allocations[0];
    expect(allocation).toMatchObject({ settlers: request.settlers,
      reservedCost: evaluation.passengerSupportCost,
      target: { kind: 'cloud_project', projectId: project.id, settlementId: project.id } });
    expect(gameState.colonization().earthSettlerPool.availableSettlers)
      .toBe(beforePool.availableSettlers - request.settlers);
    for (const resource of ['commonOre', 'rareMetals', 'polarVolatiles'] as const) {
      expect(gameState.mercuryResources()[resource]).toBe(beforeResources[resource] - evaluation.componentCost[resource]);
      expect(gameState.mercuryAvailableResources()[resource]).toBe(beforeResources[resource] - evaluation.totalCost[resource]);
    }
    expect(gameState.colonization().venus.settlements).toEqual({});
    const after = gameState.serialise();
    expect(cloud.start(request)).toBe(false);
    expect({ ...gameState.serialise(), saveTimestamp: after.saveTimestamp }).toEqual(after);
  });

  it('rejects cloud founding atomically when Earth settlers are unavailable', () => {
    configureColonizationTest('venus');
    const gameState = TestBed.inject(GameStateService);
    const cloud = TestBed.inject(VenusCloudSettlementService);
    const state = gameState.colonization();
    gameState.setColonizationState({ ...state, earthSettlerPool: {
      ...state.earthSettlerPool, availableSettlers: 0,
    } });
    const site = preparedCloudSites[0];
    if (!site) throw new Error('Expected prepared placeholder cloud site');
    const request = { name: 'New cloud settlement', siteId: site.definition.id,
      primaryFocus: 'agriculture' as const, settlers: 20_000, investmentPresetId: 'standard' as const };
    const before = gameState.serialise();
    expect(cloud.evaluateStart(request).isValid).toBe(false);
    expect(cloud.start(request)).toBe(false);
    expect({ ...gameState.serialise(), saveTimestamp: before.saveTimestamp }).toEqual(before);
  });
});
