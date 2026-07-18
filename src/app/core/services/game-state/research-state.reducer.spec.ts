import { describe, expect, it } from 'vitest';
import type { ActiveResearchTrack, ResearchArcLogEntry } from '@app/core/models';
import {
  addCompletedTech, addResearchArcFinding, completeResearchTrack,
  pauseResearchTrack, resumeResearchTrack, startResearchTrack,
} from './research-state.reducer';

const running: ActiveResearchTrack = {
  trackId: 'track', planetId: 'earth', slotId: 'earth_core_1', isPaused: false,
  startYear: 2040, elapsedBeforeStart: 2,
};

describe('research state reducers', () => {
  it('adds completed tech idempotently', () => {
    const techs = ['existing'];
    expect(addCompletedTech(techs, 'new')).toEqual(['existing', 'new']);
    expect(addCompletedTech(techs, 'existing')).toBe(techs);
  });

  it('starts a track with canonical timing fields', () => {
    expect(startResearchTrack([], 'track', 'mars', 2042, 'slot')).toEqual([{
      trackId: 'track', planetId: 'mars', slotId: 'slot', isPaused: false,
      startYear: 2042, elapsedBeforeStart: 0,
    }]);
  });

  it('snapshots elapsed time and releases slot when paused', () => {
    expect(pauseResearchTrack([running], 'track', 2045)[0]).toMatchObject({
      slotId: null, isPaused: true, startYear: 2045, elapsedBeforeStart: 7,
    });
  });

  it('resumes a paused track without discarding elapsed time', () => {
    const paused = { ...running, slotId: null, isPaused: true };
    expect(resumeResearchTrack([paused], 'track', 2050, 'slot')[0]).toMatchObject({
      slotId: 'slot', isPaused: false, startYear: 2050, elapsedBeforeStart: 2,
    });
  });

  it('completes active track and records completion year', () => {
    expect(completeResearchTrack([running], [], {}, 'track', 2051)).toEqual({
      active: [], completed: ['track'], completedYears: { track: 2051 },
    });
  });

  it('adds unique arc findings only once', () => {
    const entry: ResearchArcLogEntry = {
      arcId: 'arc',
      findingId: 'finding',
      year: 2051,
      title: 'Finding',
      summary: 'Found something.',
    };
    const log = addResearchArcFinding({}, entry);
    expect(log).toEqual({ arc: [entry] });
    expect(addResearchArcFinding(log, entry)).toBe(log);
  });
});
