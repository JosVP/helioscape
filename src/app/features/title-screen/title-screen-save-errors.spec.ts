// @vitest-environment jsdom
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SaveService } from '@app/core/services/save.service';
import type { SlotInfo } from '@app/core/services/save.service';
import { TitleScreenComponent } from './title-screen.component';

const empty: SlotInfo = { exists: false, isAutosave: false };
const occupied: SlotInfo = { exists: true, isAutosave: false, gameYear: 2040, saveTimestamp: 10 };
const flush = async (): Promise<void> => { for (let i = 0; i < 12; i++) await Promise.resolve(); };

describe('title-screen save entry errors', () => {
  const infos = vi.fn();
  const load = vi.fn();
  const navigate = vi.fn();
  beforeEach(() => {
    TestBed.resetTestingModule();
    vi.resetAllMocks();
    infos.mockResolvedValue([empty, occupied, empty, empty]);
    load.mockResolvedValue(true);
    navigate.mockResolvedValue(true);
    TestBed.configureTestingModule({ imports: [TitleScreenComponent], providers: [
      { provide: SaveService, useValue: { getAllSlotInfos: infos, load, error: signal('Storage unavailable') } },
      { provide: Router, useValue: { navigate } },
    ] });
  });

  it('does not overwrite slot 1 while the initial save scan is pending', () => {
    infos.mockReturnValue(new Promise<SlotInfo[]>(() => {}));
    const component = TestBed.createComponent(TitleScreenComponent).componentInstance;
    component.onNewGame();
    expect(navigate).not.toHaveBeenCalled();
  });

  it('excludes damaged saves from Continue while preserving the new-game overwrite prompt', async () => {
    infos.mockResolvedValue([empty, { ...occupied, error: 'invalid' }, empty, empty]);
    const component = TestBed.createComponent(TitleScreenComponent).componentInstance;
    await flush();
    expect(component.hasSave()).toBe(false);
    component.onNewGame();
    expect(component.showSavePanel()).toBe(true);
    expect(component.saveMode()).toBe('NEW_GAME');
    expect(navigate).not.toHaveBeenCalled();
  });

  it('shows Continue failure rather than silently doing nothing', async () => {
    load.mockResolvedValue(false);
    const fixture = TestBed.createComponent(TitleScreenComponent);
    await flush();
    fixture.componentInstance.onContinue();
    await flush();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain('Storage unavailable');
    expect(navigate).not.toHaveBeenCalled();
    expect(fixture.componentInstance.busy()).toBe(false);
  });

  it('only loads once when Continue is clicked twice', async () => {
    let finish: ((loaded: boolean) => void) | undefined;
    load.mockImplementation(() => new Promise<boolean>((resolve) => { finish = resolve; }));
    const component = TestBed.createComponent(TitleScreenComponent).componentInstance;
    await flush();
    component.onContinue();
    component.onContinue();
    expect(load).toHaveBeenCalledOnce();
    finish?.(true);
    await flush();
    expect(navigate).toHaveBeenCalledWith(['/game']);
  });

  it('shows navigation failures and retains retry controls', async () => {
    navigate.mockResolvedValue(false);
    const component = TestBed.createComponent(TitleScreenComponent).componentInstance;
    await flush();
    component.onContinue();
    await flush();
    expect(component.error()).toContain('cannot open');
    expect(component.busy()).toBe(false);
  });

  it.each([false, new Error('navigation')])('handles new-game navigation failure: %s', async (failure) => {
    infos.mockResolvedValue([empty, empty, empty, empty]);
    if (failure instanceof Error) navigate.mockRejectedValue(failure);
    else navigate.mockResolvedValue(failure);
    const fixture = TestBed.createComponent(TitleScreenComponent);
    await flush();
    fixture.componentInstance.onNewGame();
    fixture.componentInstance.onNewGame();
    expect(navigate).toHaveBeenCalledOnce();
    await flush();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain('cannot open');
    expect(fixture.componentInstance.busy()).toBe(false);
  });
});