import { describe, expect, it } from 'vitest';
import type { CultureEventEntry } from '@app/core/models';
import { currentSaveFixture } from './save.spec-fixtures';
import { isCurrentSerializedGameState } from './save-schema';

function occurrence(id: string): CultureEventEntry {
  return { eventId: 'ce_mars_highly_developed', occurrenceId: `ce_mars_highly_developed:${id}:first`,
    context: { kind: 'settlement', planetId: 'mars', settlementId: id, settlementName: id },
    queuedAtYear: 2040, priority: false, wasInterrupted: false };
}
describe('exact culture occurrence save contract', () => {
  it('round-trips two pending settlements sharing one authored template with displayed unresolved history', () => {
    const state = currentSaveFixture();
    state.cultureEventQueue = [occurrence('aurora'), occurrence('borealis')];
    state.cultureEventHistory = [{ ...occurrence('aurora'), year: 2040, resolved: false }]
      .map(({ eventId, occurrenceId, context, year, resolved }) => ({ eventId, occurrenceId, context, year, resolved }));
    expect(isCurrentSerializedGameState(JSON.parse(JSON.stringify(state)))).toBe(true);
  });

  it.each(['occurrenceId', 'context'])('rejects missing %s rather than repairing old saves', key => {
    const entry: Record<string, unknown> = { ...occurrence('aurora') };
    delete entry[key];
    expect(isCurrentSerializedGameState({ ...currentSaveFixture(), cultureEventQueue: [entry] })).toBe(false);
  });

  it('rejects duplicate occurrences, mismatched context and resolved history still pending', () => {
    const entry = occurrence('aurora');
    const history = { eventId: entry.eventId, occurrenceId: entry.occurrenceId, context: entry.context, year: 2040, resolved: false };
    for (const patch of [
      { cultureEventQueue: [entry, entry] },
      { cultureEventHistory: [history, history] },
      { cultureEventHistory: [history] },
      { cultureEventQueue: [entry], cultureEventHistory: [{ ...history, context: occurrence('borealis').context }] },
      { cultureEventQueue: [entry], cultureEventHistory: [{ ...history, resolved: true }] },
    ]) expect(isCurrentSerializedGameState({ ...currentSaveFixture(), ...patch })).toBe(false);
  });

  it('compares context values rather than JSON property insertion order', () => {
    const entry = occurrence('aurora');
    const context = { settlementName: 'aurora', settlementId: 'aurora', planetId: 'mars', kind: 'settlement' };
    expect(isCurrentSerializedGameState({ ...currentSaveFixture(), cultureEventQueue: [entry],
      cultureEventHistory: [{ eventId: entry.eventId, occurrenceId: entry.occurrenceId, context, year: 2040, resolved: false }] })).toBe(true);
  });

  it('preserves moon context and requires the actual acknowledgement year for contamination', () => {
    const history = {
      eventId: 'ce_europa_contamination_uncertain', occurrenceId: 'europa-finding',
      context: { kind: 'settlement' as const, planetId: 'europa' as const,
        settlementId: 'europa-lab', settlementName: 'Europa Lab' },
      year: 2040, resolved: true, acknowledgedYear: 2043,
    };
    expect(isCurrentSerializedGameState({ ...currentSaveFixture(), cultureEventHistory: [history] })).toBe(true);
    const { acknowledgedYear: _removed, ...missing } = history;
    expect(isCurrentSerializedGameState({ ...currentSaveFixture(), cultureEventHistory: [missing] })).toBe(false);
    expect(isCurrentSerializedGameState({
      ...currentSaveFixture(), cultureEventHistory: [{ ...history, acknowledgedYear: 2039 }],
    })).toBe(false);
  });
});