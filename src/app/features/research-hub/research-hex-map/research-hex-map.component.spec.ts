import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ResearchLayoutData } from '@app/core/models';
import type { ResearchMapNode } from '../research-hub-view.model';
import { ResearchHexMapComponent } from './research-hex-map.component';
import { applyLinePositions } from './research-map-geometry';

const LAYOUT: ResearchLayoutData = {
  hexSize: 38, hexGap: 12,
  clusters: [{ id: 'second', displayName: 'Second cluster', anchor: { q: 12, r: -2 } }],
  bands: [{ tier: 1, displayName: 'Foundations', startR: -1 }],
  nodes: [],
};

function mapNode(id: string, x: number, y: number, clusterId = 'first'): ResearchMapNode {
  return {
    x,
    y,
    clusterId,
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
  afterEach(() => vi.unstubAllGlobals());

  it('frames another cluster without changing selection and zooms about the current map center', () => {
    vi.stubGlobal('ResizeObserver', class {
      observe(): void {}
      disconnect(): void {}
    });
    const fixture = TestBed.createComponent(ResearchHexMapComponent);
    const component = fixture.componentInstance;
    const selected = vi.spyOn(component.nodeSelected, 'emit');
    fixture.componentRef.setInput('nodes', [mapNode('a', 0, 0), mapNode('b', 950, 100, 'second')]);
    fixture.componentRef.setInput('lines', []);
    fixture.componentRef.setInput('layout', LAYOUT);
    fixture.componentRef.setInput('selectedNodeId', 'a');
    fixture.detectChanges();
    component.camera.resize({ width: 480, height: 360 });
    component.frameCluster('second');
    fixture.detectChanges();
    const mapXAtCenter = (240 - component.camera.pan().x) / component.camera.scale();

    expect(mapXAtCenter).toBeGreaterThan(900);
    expect(950 * component.camera.scale() + component.camera.pan().x).toBeGreaterThan(0);
    component.adjustZoom(-0.2);
    component.camera.resize({ width: 400, height: 360 });
    expect((200 - component.camera.pan().x) / component.camera.scale()).toBeCloseTo(mapXAtCenter);
    expect(component.selectedNodeId()).toBe('a');
    expect(selected).not.toHaveBeenCalled();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelector('[data-node-id="a"]')?.classList.contains('research-hex-tile--selected')).toBe(true);
    expect(root.querySelector('select')?.value).toBe('second');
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
      }],
      [
        mapNode('a', 25, 30),
        mapNode('b', 80, 90),
      ]
    );

    expect(lines[0]).toMatchObject({ fromX: 25, fromY: 30, toX: 80, toY: 90 });
  });

  it('updates selection and linked highlights without moving or zooming the map', () => {
    vi.stubGlobal('ResizeObserver', class {
      observe(): void {}
      disconnect(): void {}
    });
    const fixture = TestBed.createComponent(ResearchHexMapComponent);
    const component = fixture.componentInstance;
    fixture.componentRef.setInput('nodes', [mapNode('a', 0, 0), mapNode('b', 950, 100, 'second')]);
    fixture.componentRef.setInput('lines', [{
      id: 'a-b', kind: 'prerequisite', fromNodeId: 'a', toNodeId: 'b',
      fromX: 0, fromY: 0, toX: 950, toY: 100,
    }]);
    fixture.componentRef.setInput('layout', LAYOUT);
    fixture.componentRef.setInput('selectedNodeId', 'a');
    fixture.detectChanges();
    component.camera.resize({ width: 480, height: 360 });
    component.frameCluster('second');
    const before = component.camera.transform();
    const root: HTMLElement = fixture.nativeElement;
    component.nodeSelected.subscribe(id => fixture.componentRef.setInput('selectedNodeId', id));

    root.querySelector<HTMLButtonElement>('[data-node-id="b"]')?.click();
    fixture.detectChanges();

    expect(component.selectedNodeId()).toBe('b');
    expect(component.camera.transform()).toBe(before);
    expect(component.framedCluster()).toBe('second');
    expect(root.querySelector('[data-node-id="b"]')?.classList.contains('research-hex-tile--selected')).toBe(true);
    expect(component.relations().get('a')).toBe('prerequisite');
    component.resetView();
    expect(component.camera.transform()).not.toBe(before);
  });
});
