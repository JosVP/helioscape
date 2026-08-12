import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AudioService } from './audio.service';

interface FakeGain {
  readonly gain: { value: number };
  connect: ReturnType<typeof vi.fn>;
  disconnect: ReturnType<typeof vi.fn>;
}

describe('AudioService', () => {
  const gains: FakeGain[] = [];
  const fetchSpy = vi.fn();
  const closeSpy = vi.fn(() => Promise.resolve());

  beforeEach(() => {
    gains.length = 0;
    fetchSpy.mockReset();
    closeSpy.mockClear();
    vi.stubGlobal('fetch', fetchSpy);
    vi.stubGlobal('AudioContext', class {
      readonly state = 'running';
      readonly destination = {};
      createGain(): GainNode {
        const gain: FakeGain = { gain: { value: 1 }, connect: vi.fn(), disconnect: vi.fn() };
        gains.push(gain);
        return gain as unknown as GainNode;
      }
      resume(): Promise<void> { return Promise.resolve(); }
      close(): Promise<void> { return closeSpy(); }
    });
    TestBed.resetTestingModule();
  });

  afterEach(() => vi.unstubAllGlobals());

  it('does not fetch or play before user-gesture initialisation', () => {
    const service = TestBed.inject(AudioService);

    service.playSfx('culture_notification');

    expect(service.isInitialised()).toBe(false);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('creates routed gains and applies clamped volume values', () => {
    const service = TestBed.inject(AudioService);

    service.initialise();
    expect(gains.map((gain) => gain.gain.value)).toEqual([0, 1, 1]);

    service.setVolumes({ master: 2, music: 0.25, sfx: -1 });

    expect(service.isInitialised()).toBe(true);
    expect(gains.map((gain) => gain.gain.value)).toEqual([1, 0.25, 0]);
  });

  it('closes the audio graph when the root injector is destroyed', () => {
    const service = TestBed.inject(AudioService);
    service.initialise();

    TestBed.resetTestingModule();

    expect(closeSpy).toHaveBeenCalledOnce();
    expect(gains.every((gain) => gain.disconnect.mock.calls.length === 1)).toBe(true);
  });
});
