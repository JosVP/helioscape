import { describe, expect, it } from 'vitest';
import type { ResearchLayoutData } from '@app/core/models';
import { axialToPixel } from '@app/shared/utils/hex-grid.utils';
import { buildExportLayout } from './research-layout-editor';

const LAYOUT: ResearchLayoutData = {
  hexSize: 42,
  hexGap: 14,
  regions: [{ id: 'earth', displayName: 'Earth', anchor: { q: 0, r: 0 } }],
  nodes: [{ nodeId: 'node-a', q: 0, r: 0, region: 'earth' }],
};

describe('research layout editor', () => {
  it('exports dragged pixel positions as rounded axial JSON coordinates', () => {
    const point = axialToPixel(2.345, -1.234, LAYOUT.hexSize, LAYOUT.hexGap);
    const exported = buildExportLayout(LAYOUT, new Map([['node-a', point]]));

    expect(exported.nodes[0].q).toBe(2.35);
    expect(exported.nodes[0].r).toBe(-1.23);
    expect(LAYOUT.nodes[0]).toEqual({ nodeId: 'node-a', q: 0, r: 0, region: 'earth' });
  });
});
