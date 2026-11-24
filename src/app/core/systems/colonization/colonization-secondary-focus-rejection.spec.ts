import { describe, expect, it, vi } from 'vitest';
import { activateSecondaryFocus, allocatePopulationIncrement } from './colonization-secondary-focus';
import { secondaryActivationFixture } from './colonization-secondary-focus-test-fixtures';

describe('secondary rejection preserves own data on any malformed envelope', () => {
  for (const mutate of [activateSecondaryFocus, allocatePopulationIncrement]) {
    for (const shape of ['custom prototype', 'array', 'function']) {
      it(`${mutate.name}: ${shape} retains exact unfrozen settlement`, () => {
        const settlement = structuredClone(secondaryActivationFixture.settlement);
        const before = structuredClone(settlement);
        const query = mutate === activateSecondaryFocus ? { ...secondaryActivationFixture, settlement }
          : { settlement, increment: 1, fundingConfirmed: true };
        const envelope = shape === 'array' ? Object.assign([], query)
          : shape === 'function' ? Object.assign((): void => {}, query)
            : Object.setPrototypeOf({ ...query }, { marker: true });
        const result = mutate(envelope);
        expect(result).toEqual({ status: 'rejected', reason: 'invalid_input', settlement });
        expect(result.settlement).toBe(settlement);
        expect(Object.isFrozen(settlement)).toBe(false);
        expect(settlement).toEqual(before);
        expect(Object.getOwnPropertyDescriptor(envelope, 'settlement')?.value).toBe(settlement);
      });
    }

    it(`${mutate.name}: own accessor is not invoked on object/array/function`, () => {
      const getter = vi.fn(() => secondaryActivationFixture.settlement);
      for (const envelope of [{}, [], (): void => {}]) {
        Object.defineProperty(envelope, 'settlement', { enumerable: true, get: getter });
        expect(mutate(envelope)).toEqual({ status: 'rejected', reason: 'invalid_input', settlement: undefined });
      }
      expect(getter).not.toHaveBeenCalled();
    });

    it(`${mutate.name}: inherited data/accessor is never retrieved`, () => {
      const getter = vi.fn(() => secondaryActivationFixture.settlement);
      const inheritedAccessor = Object.defineProperty({}, 'settlement', { get: getter });
      for (const prototype of [{ settlement: secondaryActivationFixture.settlement }, inheritedAccessor]) {
        const envelope: object = Object.create(prototype);
        expect(mutate(envelope)).toEqual({ status: 'rejected', reason: 'invalid_input', settlement: undefined });
      }
      expect(getter).not.toHaveBeenCalled();
    });

    it(`${mutate.name}: hidden own data retains identity without making query valid`, () => {
      const settlement = structuredClone(secondaryActivationFixture.settlement);
      const envelope = Object.defineProperty([], 'settlement', { value: settlement });
      const result = mutate(envelope);
      expect(result).toEqual({ status: 'rejected', reason: 'invalid_input', settlement });
      expect(result.settlement).toBe(settlement);
      expect(Object.isFrozen(settlement)).toBe(false);
    });
  }
});