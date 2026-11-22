import { describe, expect, it } from 'vitest';
import { GAME_YEAR_DURATION_MS } from '@app/core/config/game-loop.config';
import { createOrreryShipmentRenderState, updateOrreryShipmentVisualGameYear } from './orrery-shipments';

const YEAR_PER_FRAME = (1000 / 60) / GAME_YEAR_DURATION_MS;

describe('orrery authoritative visual-year reconciliation', () => {
  it.each([true, false])('snaps exactly one year backwards when paused=%s', (paused) => {
    const state = createOrreryShipmentRenderState();
    updateOrreryShipmentVisualGameYear(state, 2034, 1, false);
    updateOrreryShipmentVisualGameYear(state, 2034, 30, false);

    expect(updateOrreryShipmentVisualGameYear(state, 2033, 4, paused)).toBe(2033);
    expect(state.lastAuthoritativeGameYear).toBe(2033);
    expect(updateOrreryShipmentVisualGameYear(state, 2033, 4, paused))
      .toBeCloseTo(2033 + (paused ? 0 : 4 * YEAR_PER_FRAME), 8);
  });

  it.each([0.001, 0.5, 1, 20])('resets any backward authoritative change of %s years', (delta) => {
    const state = createOrreryShipmentRenderState();
    updateOrreryShipmentVisualGameYear(state, 2050, 1, false);
    updateOrreryShipmentVisualGameYear(state, 2050, 30, false);

    expect(updateOrreryShipmentVisualGameYear(state, 2050 - delta, 10, false)).toBe(2050 - delta);
  });

  it('reconciles repeated backward loads independently of previous interpolation', () => {
    const state = createOrreryShipmentRenderState();
    updateOrreryShipmentVisualGameYear(state, 2050, 1, false);
    for (const year of [2049, 2048.5, 2048]) {
      expect(updateOrreryShipmentVisualGameYear(state, year, 4, false)).toBe(year);
      expect(updateOrreryShipmentVisualGameYear(state, year, 4, false)).toBeGreaterThan(year);
    }
  });

  it('preserves a fractional lead across a normal authoritative yearly tick', () => {
    const state = createOrreryShipmentRenderState();
    updateOrreryShipmentVisualGameYear(state, 2033, 1, false);
    const beforeTick = updateOrreryShipmentVisualGameYear(state, 2033, 150, false);

    expect(beforeTick).toBeCloseTo(2034.25, 8);
    expect(updateOrreryShipmentVisualGameYear(state, 2034, 4, false))
      .toBeCloseTo(beforeTick + 4 * YEAR_PER_FRAME, 8);
  });

  it('keeps unchanged paused years frozen and scales only resumed interpolation', () => {
    const state = createOrreryShipmentRenderState();
    updateOrreryShipmentVisualGameYear(state, 2033, 1, false);
    const visualYear = updateOrreryShipmentVisualGameYear(state, 2033, 4, false);

    expect(updateOrreryShipmentVisualGameYear(state, 2033, 10, true)).toBe(visualYear);
    expect(updateOrreryShipmentVisualGameYear(state, 2033, 10, false))
      .toBeCloseTo(visualYear + 10 * YEAR_PER_FRAME, 8);
  });

  it('retains exact snapping for forward loads that skip more than one year', () => {
    const state = createOrreryShipmentRenderState();
    updateOrreryShipmentVisualGameYear(state, 2033, 1, false);
    updateOrreryShipmentVisualGameYear(state, 2033, 30, false);

    expect(updateOrreryShipmentVisualGameYear(state, 2040, 10, false)).toBe(2040);
    expect(updateOrreryShipmentVisualGameYear(state, 2041, 10, false))
      .toBeCloseTo(2041 + 10 * YEAR_PER_FRAME, 8);
  });
});