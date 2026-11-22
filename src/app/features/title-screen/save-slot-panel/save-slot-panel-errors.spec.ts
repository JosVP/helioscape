// @vitest-environment jsdom
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SaveService } from '@app/core/services/save.service';
import type { SlotInfo } from '@app/core/services/save.service';
import { SaveSlotPanelComponent } from './save-slot-panel.component';
import type { SaveSlotMode } from './save-slot-panel.component';

const empty: SlotInfo = { exists: false, isAutosave: false };
const occupied: SlotInfo = { exists: true, isAutosave: false, gameYear: 2040, saveTimestamp: 1 };
const flush = async (): Promise<void> => { for (let i = 0; i < 12; i++) await Promise.resolve(); };

describe('save-slot operation feedback and guards', () => {
  const save = vi.fn();
  const load = vi.fn();
  const remove = vi.fn();
  const navigate = vi.fn();
  const infos = vi.fn();
  beforeEach(() => {
    TestBed.resetTestingModule();
    vi.resetAllMocks();
    save.mockResolvedValue(true);
    load.mockResolvedValue(true);
    remove.mockResolvedValue(true);
    navigate.mockResolvedValue(true);
    infos.mockResolvedValue([{ ...empty, isAutosave: true }, occupied, empty, empty]);
    TestBed.configureTestingModule({ imports: [SaveSlotPanelComponent], providers: [
      { provide: SaveService, useValue: { save, load, delete: remove, getAllSlotInfos: infos,
        error: signal('Storage access denied') } },
      { provide: Router, useValue: { navigate } },
    ] });
  });
  async function setup(mode: SaveSlotMode = 'SAVE') {
    const fixture = TestBed.createComponent(SaveSlotPanelComponent);
    fixture.componentRef.setInput('mode', mode);
    await flush();
    fixture.detectChanges();
    return fixture;
  }

  it('requires confirmation before overwriting an occupied manual save', async () => {
    const component = (await setup()).componentInstance;
    component.onAction(1, occupied);
    expect(save).not.toHaveBeenCalled();
    expect(component.pendingConfirm()).toEqual({ slot: 1, type: 'overwrite' });
    component.onConfirmOverwrite(1);
    await flush();
    expect(save).toHaveBeenCalledWith(1);
    expect(navigate).not.toHaveBeenCalled();
  });

  it('shows persistence failure and leaves the panel open for retry', async () => {
    save.mockResolvedValue(false);
    const fixture = await setup();
    const closed = vi.fn();
    fixture.componentInstance.closed.subscribe(closed);
    fixture.componentInstance.onAction(2, empty);
    await flush();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain('Storage access denied');
    expect(closed).not.toHaveBeenCalled();
    expect(fixture.componentInstance.busy()).toBe(false);
  });

  it('blocks duplicate saves and dismissal until the pending write finishes', async () => {
    let finish: ((saved: boolean) => void) | undefined;
    save.mockImplementation(() => new Promise<boolean>((resolve) => { finish = resolve; }));
    const component = (await setup()).componentInstance;
    const closed = vi.fn();
    component.closed.subscribe(closed);
    component.onAction(2, empty);
    component.onAction(3, empty);
    component.requestClose();
    expect(save).toHaveBeenCalledTimes(1);
    expect(closed).not.toHaveBeenCalled();
    finish?.(true);
    await flush();
    expect(closed).toHaveBeenCalledOnce();
  });

  it('does not navigate or close on failed load, and catches rejected operations', async () => {
    load.mockRejectedValue(new Error('storage error'));
    const component = (await setup('LOAD')).componentInstance;
    const closed = vi.fn();
    component.closed.subscribe(closed);
    component.onAction(1, occupied);
    await flush();
    expect(component.error()).toContain('cannot load');
    expect(component.busy()).toBe(false);
    expect(navigate).not.toHaveBeenCalled();
    expect(closed).not.toHaveBeenCalled();
  });

  it('keeps damaged saves visible and deletable, but disables loading them', async () => {
    infos.mockResolvedValue([{ ...empty, isAutosave: true }, { ...occupied, error: 'invalid' }, empty, empty]);
    const fixture = await setup('LOAD');
    expect(fixture.nativeElement.querySelector('.save-slot-panel__action-btn').disabled).toBe(true);
    expect(fixture.nativeElement.querySelector('.save-slot-panel__delete-btn')).not.toBeNull();
    fixture.componentInstance.onAction(1, { ...occupied, error: 'invalid' });
    expect(load).not.toHaveBeenCalled();
  });

  it('reports failed deletes without pretending that the slot is empty', async () => {
    remove.mockResolvedValue(false);
    const component = (await setup('DELETE')).componentInstance;
    component.onConfirmDelete(1);
    await flush();
    expect(component.error()).toContain('Storage access denied');
    expect(infos).toHaveBeenCalledOnce();
    expect(component.visibleSlots()[0].info.exists).toBe(true);
  });

  it('reports slot-list read rejection rather than spinning forever', async () => {
    infos.mockRejectedValue(new Error('unavailable'));
    const component = (await setup()).componentInstance;
    expect(component.loading()).toBe(false);
    expect(component.error()).toContain('cannot read');
  });
});