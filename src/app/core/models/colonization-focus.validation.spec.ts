import { describe, expect, it } from 'vitest';
import focusesJson from '../../../../public/data/colonization/settlement-focuses.json';
import {
  isSettlementFocusDefinition, isSettlementFocusDefinitions, isSettlementFocusPermitted,
} from './colonization-focus.validation';

describe('prepared settlement focuses', () => {
  it('accepts all three authored roles without automatically selecting one', () => {
    expect(isSettlementFocusDefinitions(focusesJson)).toBe(true);
    expect(focusesJson.map(focus => focus.id)).toEqual(['agriculture', 'mining', 'city']);
  });

  it.each([null, undefined, {}, [], focusesJson.slice(1), [...focusesJson, focusesJson[0]],
    [focusesJson[0], focusesJson[0], focusesJson[2]]])('rejects missing/duplicate focuses: %j', value => {
    expect(isSettlementFocusDefinitions(value)).toBe(false);
  });

  it.each([
    { id: 'balanced' }, { label: '' }, { description: '  ' }, { characteristic: 'minerals' },
    { resource: 'components' }, { cloudAllowed: false }, { cloudAllowed: undefined },
    { allowedOrdinaryEnvironments: ['surface', 'coastal'] },
    { allowedOrdinaryEnvironments: ['surface', 'surface', 'underwater'] },
    { allowedOrdinaryEnvironments: ['surface', 'cloud', 'underwater'] }, { default: true },
  ])('rejects mismatched Agriculture shapes: %j', override => {
    expect(isSettlementFocusDefinition({ ...focusesJson[0], ...override })).toBe(false);
  });

  it('rejects Mining underwater/cloud permissions and mismatched City output', () => {
    expect(isSettlementFocusDefinition({ ...focusesJson[1], cloudAllowed: true })).toBe(false);
    expect(isSettlementFocusDefinition({ ...focusesJson[1],
      allowedOrdinaryEnvironments: ['surface', 'coastal', 'underwater'] })).toBe(false);
    expect(isSettlementFocusDefinition({ ...focusesJson[2], resource: 'food' })).toBe(false);
    expect(isSettlementFocusDefinition({ ...focusesJson[2], characteristic: 'fertility' })).toBe(false);
  });

  it('enforces Mars surface-only at the domain boundary, with Venus underwater/cloud role permissions', () => {
    if (!isSettlementFocusDefinitions(focusesJson)) throw new Error('Invalid authored test focuses');
    for (const focus of focusesJson) {
      expect(isSettlementFocusPermitted(focus, 'mars', 'surface')).toBe(true);
      for (const environment of ['coastal', 'underwater', 'cloud'] as const) {
        expect(isSettlementFocusPermitted(focus, 'mars', environment)).toBe(false);
      }
      expect(isSettlementFocusPermitted(focus, 'venus', 'surface')).toBe(true);
      expect(isSettlementFocusPermitted(focus, 'venus', 'coastal')).toBe(true);
      expect(isSettlementFocusPermitted(focus, 'venus', 'underwater')).toBe(focus.id !== 'mining');
      expect(isSettlementFocusPermitted(focus, 'venus', 'cloud')).toBe(focus.id !== 'mining');
    }
  });
});