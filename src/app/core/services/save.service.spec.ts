// @vitest-environment jsdom

import { TestBed } from '@angular/core/testing';
import { CultureEventService } from '@app/core/systems/culture-event.service';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GameStateService } from './game-state.service';
import { SaveService } from './save.service';

describe('SaveService load coordination', () => {
  const hydrate = vi.fn();
  const setCurrentSaveSlot = vi.fn();
  const resumeQueueAfterLoad = vi.fn();

  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        SaveService,
        {
          provide: GameStateService,
          useValue: { hydrate, setCurrentSaveSlot },
        },
        {
          provide: CultureEventService,
          useValue: { resumeQueueAfterLoad },
        },
      ],
    });
  });

  it('sets the active slot and resumes culture events after hydration', async () => {
    localStorage.setItem('helioscape_save_2', JSON.stringify({ gameYear: 2040 }));

    const loaded = await TestBed.inject(SaveService).load(2);

    expect(loaded).toBe(true);
    expect(hydrate).toHaveBeenCalledWith({ gameYear: 2040 });
    expect(setCurrentSaveSlot).toHaveBeenCalledWith(2);
    expect(resumeQueueAfterLoad).toHaveBeenCalledOnce();
  });
});
