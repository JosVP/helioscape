import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import type { ResearchLayoutData } from '@app/core/models';
import type { ResearchMapNode } from '../research-hub-view.model';
import { ResearchHexMapComponent } from './research-hex-map.component';
import { applyLinePositions } from './research-map-geometry';

const LAYOUT: ResearchLayoutData = { hexSize: 38, hexGap: 12, regions: [], nodes: [] };

function mapNode(id: string, x: number, y: number): ResearchMapNode {
  return {
    x,
    y,
    region: 'earth',
    isKeystone: false,
    entry: {
      visibility: 'available',
      node: {
        id,
        planet: 'earth',
        displayName: id,
        category: 'capability',
        tier: 1,
        durationYears: 1,
        description: '',
        outcomeSummary: [],
        unlockCondition: '',
        prerequisites: [],
        spilloverPrerequisites: [],
        effects: [],
      },
    },
  };
}

describe('ResearchHexMapComponent', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('calculates bounds around map nodes', () => {
    const component = TestBed.runInInjectionContext(() => new ResearchHexMapComponent());
    Object.defineProperty(component, 'nodes', {
      value: () => [
        { x: 0, y: 0, region: 'earth', entry: { visibility: 'available', node: { id: 'a' } } },
        { x: 200, y: 100, region: 'earth', entry: { visibility: 'locked', node: { id: 'b' } } },
      ],
    });
    Object.defineProperty(component, 'lines', { value: () => [] });
    Object.defineProperty(component, 'layout', { value: () => LAYOUT });

    expect(component.bounds()).toEqual({ minX: -180, minY: -180, width: 560, height: 460 });
  });

  it('moves both ends of connecting lines with edited nodes', () => {
    const lines = applyLinePositions(
      [{
        id: 'a-b',
        kind: 'prerequisite',
        fromNodeId: 'a',
        toNodeId: 'b',
        fromX: 0,
        fromY: 0,
        toX: 10,
        toY: 10,
        planetId: 'earth',
      }],
      [
        mapNode('a', 25, 30),
        mapNode('b', 80, 90),
      ]
    );

    expect(lines[0]).toMatchObject({ fromX: 25, fromY: 30, toX: 80, toY: 90 });
  });
});
