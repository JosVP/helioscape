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

  it('emits pauseRequested without changing the loop directly', () => {
    const fixture = setup();
    const pauseSpy = vi.fn();
    fixture.componentInstance.pauseRequested.subscribe(pauseSpy);
    const button: HTMLButtonElement = fixture.nativeElement.querySelector(
      '.time-controls__btn--pause',
    );
    button.click();
    expect(pauseSpy).toHaveBeenCalledOnce();
    expect(mockGameLoop.pause).not.toHaveBeenCalled();
    expect(mockGameLoop.resume).not.toHaveBeenCalled();
  });

  it('shows 1× and keeps 4× locked on first playthrough', () => {
    const fixture = setup();
    const oneButton: HTMLButtonElement = fixture.nativeElement.querySelector(
      '.time-controls__btn--speed-1',
    );
    const fourButton: HTMLButtonElement = fixture.nativeElement.querySelector(
      '.time-controls__btn--speed-4',
    );
    expect(oneButton.disabled).toBe(false);
    expect(fourButton.disabled).toBe(true);
  });

  it('unlocks 4× when debug time controls are enabled', () => {
    enableTimeControlSignal.set(true);
    const fixture = setup();
    const fourButton: HTMLButtonElement = fixture.nativeElement.querySelector(
      '.time-controls__btn--speed-4',
    );
    expect(fourButton.disabled).toBe(false);
    fourButton.click();
    expect(mockGameLoop.setSpeed).toHaveBeenCalledWith(4);
  });

  it('unlocks 4× after first playthrough', () => {
    isFirstPlaythroughSignal.set(false);
    const fixture = setup();
    const fourButton: HTMLButtonElement = fixture.nativeElement.querySelector(
      '.time-controls__btn--speed-4',
    );
    expect(fourButton.disabled).toBe(false);
  });

  it('shows debug-only 10x/25x speeds when debug time controls are enabled', () => {
    let fixture = setup();
    expect(fixture.nativeElement.querySelector('.time-controls__btn--speed-10')).toBeNull();
    expect(fixture.nativeElement.querySelector('.time-controls__btn--speed-25')).toBeNull();
    fixture.destroy();
    TestBed.resetTestingModule();

    enableTimeControlSignal.set(true);
    fixture = setup();
    const tenButton: HTMLButtonElement = fixture.nativeElement.querySelector(
      '.time-controls__btn--speed-10',
    );
    const twentyFiveButton: HTMLButtonElement = fixture.nativeElement.querySelector(
      '.time-controls__btn--speed-25',
    );
    tenButton.click();
    twentyFiveButton.click();
    expect(mockGameLoop.setSpeed).toHaveBeenCalledWith(10);
    expect(mockGameLoop.setSpeed).toHaveBeenCalledWith(25);
  });

  it('marks current speed active', () => {
    isFirstPlaythroughSignal.set(false);
    gameSpeedSignal.set(4);
    const fixture = setup();
    const oneButton: HTMLButtonElement = fixture.nativeElement.querySelector(
      '.time-controls__btn--speed-1',
    );
    const fourButton: HTMLButtonElement = fixture.nativeElement.querySelector(
      '.time-controls__btn--speed-4',
    );
    expect(oneButton.classList.contains('time-controls__btn--active')).toBe(false);
    expect(fourButton.classList.contains('time-controls__btn--active')).toBe(true);
  });

  it('sets each requested speed', () => {
    isFirstPlaythroughSignal.set(false);
    const fixture = setup();
    const oneButton: HTMLButtonElement = fixture.nativeElement.querySelector(
      '.time-controls__btn--speed-1',
    );
    const fourButton: HTMLButtonElement = fixture.nativeElement.querySelector(
      '.time-controls__btn--speed-4',
    );
    fourButton.click();
    oneButton.click();
    expect(mockGameLoop.setSpeed).toHaveBeenNthCalledWith(1, 4);
    expect(mockGameLoop.setSpeed).toHaveBeenNthCalledWith(2, 1);
  });

  it('reports paused state accessibly', () => {
    isPausedSignal.set(true);
    const fixture = setup();
    const button: HTMLButtonElement = fixture.nativeElement.querySelector(
      '.time-controls__btn--pause',
    );
    expect(button.getAttribute('aria-pressed')).toBe('true');
    expect(button.getAttribute('aria-label')).toBe('Resume game');
  });
});
