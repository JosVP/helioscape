import { describe, expect, it } from 'vitest';
import type { GeographicPosition } from './colonization-geometry.model';
import type { GeographicSegment } from './colonization-geometry-math';
import { intersectionLongitude, ringSegments } from './colonization-geometry-math';

function segment(start: GeographicPosition, end: GeographicPosition): GeographicSegment {
  return { start, end };
}

function reversed(edge: GeographicSegment): GeographicSegment {
  return { start: edge.end, end: edge.start };
}

describe('geometry intersection longitude events', () => {
  it.each([false, true])('retains authored decimal shared endpoint, reversed=%s', reverse => {
    const edges = ringSegments([[-0.3, 1.5], [0.7, 1.5], [-0.3, 3.3], [-0.3, 1.5]]);
    for (let i = 0; i < edges.length; i += 1) {
      const a = reverse ? reversed(edges[i]) : edges[i];
      const b = edges[(i + 1) % edges.length];
      expect(intersectionLongitude(a, b)).toBe(edges[i].end[0]);
      expect(intersectionLongitude(b, a)).toBe(edges[i].end[0]);
    }
  });

  it.each([false, true])('retains endpoint on another segment interior, reversed=%s', reverse => {
    const horizontal = segment([-1, 0], [1, 0]);
    const vertical = segment([-0.3, 1], [-0.3, 0]);
    const a = reverse ? reversed(horizontal) : horizontal;
    const b = reverse ? reversed(vertical) : vertical;
    expect(intersectionLongitude(a, b)).toBe(-0.3);
    expect(intersectionLongitude(b, a)).toBe(-0.3);
  });

  it('handles shared collinear endpoints without computing an interior event', () => {
    expect(intersectionLongitude(segment([-1, 0], [-0.3, 0]), segment([-0.3, 0], [1, 0]))).toBe(-0.3);
    expect(intersectionLongitude(segment([-1, 0], [1, 0]), segment([-0.5, 0], [0.5, 0]))).toBeNull();
  });

  it('computes proper crossings and rejects parallel or out-of-segment crossings', () => {
    expect(intersectionLongitude(segment([-1, -1], [1, 1]), segment([-1, 1], [1, -1]))).toBe(0);
    expect(intersectionLongitude(segment([0, 0], [1, 1]), segment([0, 1], [1, 2]))).toBeNull();
    expect(intersectionLongitude(segment([0, 0], [1, 1]), segment([2, 0], [2, 3]))).toBeNull();
  });

  it('does not snap a real nearby intersection to an authored vertex', () => {
    const x = -0.3 + 5e-10;
    const a = segment([-0.3, 0], [0.7, 0]), b = segment([x, -1], [x, 1]);
    expect(intersectionLongitude(a, b)).toBe(x);
    expect(intersectionLongitude(a, b)).not.toBe(a.start[0]);
  });
});