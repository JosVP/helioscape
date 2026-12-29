import { signal } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { DebugService } from '@app/core/services/debug.service';
import { GameLoopService } from '@app/core/services/game-loop.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { TimeControlsComponent } from './time-controls.component';

describe('TimeControlsComponent', () => {
  const isPausedSignal = signal(false);
  const gameSpeedSignal = signal<1 | 4 | 10 | 25>(1);
  const isFirstPlaythroughSignal = signal(true);
  const enableTimeControlSignal = signal(false);
  const mockGameState = {
    isPaused: isPausedSignal.asReadonly(),
    gameSpeed: gameSpeedSignal.asReadonly(),
    isFirstPlaythrough: isFirstPlaythroughSignal.asReadonly(),
  };
  const mockGameLoop = {
    pause: vi.fn(),
    resume: vi.fn(),
    setSpeed: vi.fn(),
  };

  function setup(): ComponentFixture<TimeControlsComponent> {
    TestBed.configureTestingModule({
      imports: [TimeControlsComponent],
      providers: [
        { provide: GameStateService, useValue: mockGameState },
        { provide: GameLoopService, useValue: mockGameLoop },
        {
          provide: DebugService,
          useValue: { enableTimeControl: enableTimeControlSignal.asReadonly() },
        },
      ],
    });
    const fixture = TestBed.createComponent(TimeControlsComponent);
    fixture.detectChanges();
    return fixture;
  }

  beforeEach(() => {
    isPausedSignal.set(false);
    gameSpeedSignal.set(1);
    isFirstPlaythroughSignal.set(true);
    enableTimeControlSignal.set(false);
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  it('locks 4× on first playthrough and rejects an unavailable selection', () => {
    const fixture = setup();
    const select: HTMLSelectElement = fixture.nativeElement.querySelector('select');
    expect(select.value).toBe('1');
    expect(select.options[1].disabled).toBe(true);
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => {});
    select.value = '4';
    select.dispatchEvent(new Event('change'));
    expect(mockGameLoop.setSpeed).not.toHaveBeenCalled();
    expect(select.value).toBe('1');
    expect(warning).toHaveBeenCalledOnce();
    warning.mockRestore();
  });

  it('unlocks 4× after first playthrough and delegates speed changes', () => {
    isFirstPlaythroughSignal.set(false);
    const fixture = setup();
    const select: HTMLSelectElement = fixture.nativeElement.querySelector('select');
    expect(select.options[1].disabled).toBe(false);
    select.value = '4';
    select.dispatchEvent(new Event('change'));
    expect(mockGameLoop.setSpeed).toHaveBeenCalledWith(4);
  });

  it('offers debug speeds and keeps the selected speed visible when debug is disabled', () => {
    enableTimeControlSignal.set(true);
    gameSpeedSignal.set(10);
    const fixture = setup();
    const select: HTMLSelectElement = fixture.nativeElement.querySelector('select');
    expect(select.value).toBe('10');
    expect(select.querySelector('option[value="25"]')).not.toBeNull();
    expect(select.options[1].disabled).toBe(false);
    enableTimeControlSignal.set(false);
    fixture.detectChanges();
    expect(select.value).toBe('10');
    expect(select.querySelector<HTMLOptionElement>('option[value="10"]')?.disabled).toBe(true);
    expect(select.querySelector('option[value="25"]')).toBeNull();
    enableTimeControlSignal.set(true);
    fixture.detectChanges();
    select.value = '25';
    select.dispatchEvent(new Event('change'));
    expect(mockGameLoop.setSpeed).toHaveBeenCalledWith(25);
  });

  it('updates the displayed speed when the game state changes', () => {
    enableTimeControlSignal.set(true);
    gameSpeedSignal.set(25);
    const fixture = setup();
    const select: HTMLSelectElement = fixture.nativeElement.querySelector('select');
    expect(select.value).toBe('25');
    gameSpeedSignal.set(4);
    fixture.detectChanges();
    expect(select.value).toBe('4');
  });
});
