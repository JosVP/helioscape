import { TestBed, ComponentFixture } from '@angular/core/testing';
import { signal } from '@angular/core';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { TimeControlsComponent } from './time-controls.component';
import { GameLoopService } from '@app/core/services/game-loop.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { DebugService } from '@app/core/services/debug.service';

describe('TimeControlsComponent', () => {
  const isPausedSignal = signal(false);
  const gameSpeedSignal = signal<1 | 4>(1);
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

  it('clicking pause emits pauseRequested when not paused', () => {
    const fixture = setup();
    const pauseSpy = vi.fn();
    fixture.componentInstance.pauseRequested.subscribe(pauseSpy);
    const btn: HTMLButtonElement = fixture.nativeElement.querySelector('.time-controls__btn--pause');
    btn.click();
    expect(pauseSpy).toHaveBeenCalledOnce();
    expect(mockGameLoop.pause).not.toHaveBeenCalled();
    expect(mockGameLoop.resume).not.toHaveBeenCalled();
  });

  it('clicking pause emits pauseRequested when already paused', () => {
    isPausedSignal.set(true);
    const fixture = setup();
    const pauseSpy = vi.fn();
    fixture.componentInstance.pauseRequested.subscribe(pauseSpy);
    const btn: HTMLButtonElement = fixture.nativeElement.querySelector('.time-controls__btn--pause');
    btn.click();
    expect(pauseSpy).toHaveBeenCalledOnce();
    expect(mockGameLoop.resume).not.toHaveBeenCalled();
    expect(mockGameLoop.pause).not.toHaveBeenCalled();
  });

  it('speed button is absent on first playthrough', () => {
    isFirstPlaythroughSignal.set(true);
    const fixture = setup();
    const speedBtn = fixture.nativeElement.querySelector('.time-controls__btn--speed');
    expect(speedBtn).toBeNull();
  });

  it('shows separate 1× and 4× buttons when debug time control is enabled', () => {
    enableTimeControlSignal.set(true);
    const fixture = setup();

    const oneBtn: HTMLButtonElement = fixture.nativeElement.querySelector(
      '.time-controls__btn--speed-1',
    );
    const fourBtn: HTMLButtonElement = fixture.nativeElement.querySelector(
      '.time-controls__btn--speed-4',
    );
    expect(oneBtn.textContent?.trim()).toBe('1×');
    expect(fourBtn.textContent?.trim()).toBe('4×');

    fourBtn.click();
    expect(mockGameLoop.setSpeed).toHaveBeenCalledWith(4);
  });

  it('speed button is present when not first playthrough', () => {
    isFirstPlaythroughSignal.set(false);
    const fixture = setup();
    const speedBtn = fixture.nativeElement.querySelector('.time-controls__btn--speed');
    expect(speedBtn).not.toBeNull();
  });

  it('speed button label reflects current speed', () => {
    isFirstPlaythroughSignal.set(false);
    gameSpeedSignal.set(4);
    const fixture = setup();
    const speedBtn: HTMLButtonElement = fixture.nativeElement.querySelector('.time-controls__btn--speed');
    expect(speedBtn.textContent?.trim()).toBe('4×');
  });

  it('toggleSpeed flips 1× to 4×', () => {
    isFirstPlaythroughSignal.set(false);
    gameSpeedSignal.set(1);
    const fixture = setup();
    const speedBtn: HTMLButtonElement = fixture.nativeElement.querySelector('.time-controls__btn--speed');
    speedBtn.click();
    expect(mockGameLoop.setSpeed).toHaveBeenCalledWith(4);
  });

  it('toggleSpeed flips 4× to 1×', () => {
    isFirstPlaythroughSignal.set(false);
    gameSpeedSignal.set(4);
    const fixture = setup();
    const speedBtn: HTMLButtonElement = fixture.nativeElement.querySelector('.time-controls__btn--speed');
    speedBtn.click();
    expect(mockGameLoop.setSpeed).toHaveBeenCalledWith(1);
  });

  it('pause button has aria-pressed=true when paused', () => {
    isPausedSignal.set(true);
    const fixture = setup();
    const btn: HTMLButtonElement = fixture.nativeElement.querySelector('.time-controls__btn--pause');
    expect(btn.getAttribute('aria-pressed')).toBe('true');
  });
});
