import { afterEach, describe, expect, it, vi } from 'vitest';
import { DataService } from '@app/core/services/data.service';
import { mockFetchFor } from '@app/core/services/data-service.spec-fetch';
import { renderCultureOccurrence } from './culture-event-context';
import { makeCultureEvent } from './culture-event.service.spec-helpers';

describe('immutable culture templates and occurrence views', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('freezes authored catalog definitions and all nested trigger/choice values', async () => {
    const authored = makeCultureEvent({ id: 'ce_test', trigger: { type: 'state', conditions: [{ kind: 'year_min', year: 2040 }] },
      choices: [{ id: 'c', label: 'Remember', tag: '', effects: [{ type: 'set_venus_spin', value: 'wild' }] }] });
    const data = new DataService();
    mockFetchFor(data, { '/data/culture-events.json': [authored] });
    await data.loadAll();
    const event = data.getCultureEvent(authored.id);
    if (!event || event.trigger.type !== 'state') throw new Error('Missing authored template');
    expect(event).not.toBe(authored);
    expect(Object.isFrozen(data.getAllCultureEvents())).toBe(true);
    expect(Object.isFrozen(event)).toBe(true);
    expect(Object.isFrozen(event.choices[0].effects[0])).toBe(true);
    expect(Object.isFrozen(event.trigger.conditions[0])).toBe(true);
    expect(Reflect.set(event.choices[0].effects[0], 'value', 'europa_impact')).toBe(false);
    expect(Reflect.set(event, 'title', 'Corrupted')).toBe(false);
    expect(event.choices[0].effects[0]).toEqual({ type: 'set_venus_spin', value: 'wild' });
  });

  it.each(['global', 'planet', 'settlement'] as const)('deep copies and freezes every %s occurrence', (kind) => {
    const template = makeCultureEvent({ title: '{settlementName}', tags: ['naturalist'],
      trigger: { type: 'state', conditions: [{ kind: 'year_min', year: 2040 }] },
      choices: [{ id: 'c', label: '{settlementName}', tag: '', effects: [{ type: 'set_venus_spin', value: 'wild' }] }] });
    const context = kind === 'global' ? { kind } : kind === 'planet' ? { kind, planetId: 'mars' as const }
      : { kind, planetId: 'mars' as const, settlementId: 'Aurora', settlementName: 'Aurora' };
    const first = renderCultureOccurrence(template, context);
    const second = renderCultureOccurrence(template, { kind: 'settlement', planetId: 'mars',
      settlementId: 'Borealis', settlementName: 'Borealis' });
    expect(first).not.toBe(template);
    expect(first.choices[0].effects).not.toBe(template.choices[0].effects);
    expect(first.choices[0].effects).not.toBe(second.choices[0].effects);
    expect(first.trigger).not.toBe(second.trigger);
    expect(Object.isFrozen(first.tags)).toBe(true);
    expect(Object.isFrozen(first.trigger)).toBe(true);
    expect(Object.isFrozen(first.choices[0].effects[0])).toBe(true);
    expect(Reflect.set(first.choices[0].effects[0], 'value', 'europa_impact')).toBe(false);
    expect(second.title).toBe('Borealis');
    expect(template.title).toBe('{settlementName}');
    expect(second.choices[0].effects[0]).toEqual({ type: 'set_venus_spin', value: 'wild' });
  });
});