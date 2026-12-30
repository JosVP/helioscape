import { describe, expect, it, vi } from 'vitest';
import type { ResearchMapNode } from '../research-hub-view.model';
import type { ResearchLayoutData } from '@app/core/models';
import { axialToPixel } from '@app/shared/utils/hex-grid.utils';
import { buildExportLayout, ResearchHubLayoutEditor } from './research-layout-editor';

const LAYOUT: ResearchLayoutData = {
  hexSize: 42,
  hexGap: 14,
  clusters: [{ id: 'materials', displayName: 'Materials', anchor: { q: 0, r: -2 } }],
  bands: [{ tier: 1, displayName: 'Foundations', startR: -1 }],
  nodes: [{ nodeId: 'node-a', q: 0, r: 0, clusterId: 'materials', outcomeKind: 'applied' }],
};

describe('research layout editor', () => {
  it('exports dragged pixel positions as rounded axial JSON coordinates', () => {
    const point = axialToPixel(2.345, -1.234, LAYOUT.hexSize, LAYOUT.hexGap);
    const exported = buildExportLayout(LAYOUT, new Map([['node-a', point]]));

    expect(exported.nodes[0]).toEqual({ ...LAYOUT.nodes[0], q: 2.35, r: -1.23 });
    expect(exported.clusters).toEqual(LAYOUT.clusters);
    expect(exported.bands).toEqual(LAYOUT.bands);
    expect(LAYOUT.nodes[0]).toMatchObject({ q: 0, r: 0 });
  });

  it('converts an editor drag at 150% UI scale and 50% map zoom, and releases pointer capture', () => {
    const editor = new ResearchHubLayoutEditor();
    const viewport = document.createElement('div');
    Object.defineProperties(viewport, { clientWidth: { value: 300 }, clientHeight: { value: 200 } });
    vi.spyOn(viewport, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 450, 300));
    viewport.setPointerCapture = vi.fn();
    viewport.releasePointerCapture = vi.fn();
    viewport.hasPointerCapture = () => true;
    const node: ResearchMapNode = {
      x: 10, y: 20, clusterId: 'materials', isKeystone: false,
      entry: { visibility: 'available', node: {
        id: 'node-a', planet: 'earth', displayName: 'Node A', category: 'capability', tier: 1,
        durationYears: 2, description: '', outcomeSummary: [], unlockCondition: '',
        prerequisites: [], spilloverPrerequisites: [], effects: [],
      } },
    };
    const pointer = (clientX: number, clientY: number) => new PointerEvent('pointermove', {
      pointerId: 1, isPrimary: true, button: 0, clientX, clientY,
    });
    editor.toggle();
    expect(editor.beginNodeDrag(pointer(100, 100), node, viewport)).toBe(true);
    editor.moveNode(pointer(130, 115), 0.5);
    expect(editor.overrides().get('node-a')).toEqual({ x: 50, y: 40 });
    expect(editor.endNodeDrag(pointer(130, 115), viewport)).toBe(true);
    expect(viewport.releasePointerCapture).toHaveBeenCalledWith(1);
    expect(editor.moveNode(pointer(140, 120), 0.5)).toBe(false);
  });
});
