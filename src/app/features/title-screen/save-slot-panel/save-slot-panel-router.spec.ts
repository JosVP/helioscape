// @vitest-environment jsdom
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SaveService } from '@app/core/services/save.service';
import { SaveSlotPanelComponent } from './save-slot-panel.component';

describe('save-slot loads with the real router', () => {
  afterEach(() => TestBed.resetTestingModule());

  it.each(['/game', '/game?slot=2', '/game#overview'])(
    'completes an in-game load from %s without redundant navigation', async (url) => {
      const load = vi.fn().mockResolvedValue(true);
      const occupied = { exists: true, isAutosave: false, gameYear: 2040 };
      TestBed.configureTestingModule({ imports: [SaveSlotPanelComponent], providers: [
        provideRouter([{ path: 'game', component: SaveSlotPanelComponent }]),
        { provide: SaveService, useValue: { load, getAllSlotInfos: async () => [occupied] } },
      ] });
      const router = TestBed.inject(Router);
      expect(await router.navigateByUrl(url)).toBe(true);
      expect(await router.navigateByUrl(url)).toBe(false); // Real same-URL navigation is skipped.
      const navigate = vi.spyOn(router, 'navigate');
      const fixture = TestBed.createComponent(SaveSlotPanelComponent);
      fixture.componentRef.setInput('mode', 'LOAD');
      await fixture.whenStable();
      const component = fixture.componentInstance;
      const selected = vi.fn();
      const closed = vi.fn();
      component.slotSelected.subscribe(selected);
      component.closed.subscribe(closed);
      component.onAction(1, occupied);
      await fixture.whenStable();
      expect(load).toHaveBeenCalledWith(1);
      expect(navigate).not.toHaveBeenCalled();
      expect(selected).toHaveBeenCalledWith(1);
      expect(closed).toHaveBeenCalledOnce();
      expect(component.error()).toBeNull();
      expect(component.busy()).toBe(false);
    },
  );
});