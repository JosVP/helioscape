import { inject, Injectable, signal } from '@angular/core';
import type { SerializedGameState, SlotInfo } from '@app/core/models';
import { hasColonizationStateReferences, hasValidColonizationStateReferences }
  from '@app/core/models/colonization-state-references.validation';
import { CultureEventService } from '@app/core/systems/culture-event.service';
import { SimulationCommandBoundaryService } from '@app/core/systems/simulation-command-boundary.service';
import { DataService } from './data.service';
import { GameStateService } from './game-state.service';
import { hasValidResearchReferences } from './game-state/research-state.validation';
import { hasLaunchedMercuryMission } from '../models/mercury-opening.model';
import { GameLoopService } from './game-loop.service';
import { isCurrentSerializedGameState } from './save-schema';
import { SaveSlotQueue } from './save-slot-queue';

export type { SlotInfo } from '@app/core/models';
const MAX_SLOTS = 3;
const AUTOSAVE_SLOT = 0;

/** Owns browser/Tauri save persistence access. */
@Injectable({ providedIn: 'root' })
export class SaveService {
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly cultureEvents = inject(CultureEventService);
  private readonly gameLoop = inject(GameLoopService);
  private readonly simulationBoundary = inject(SimulationCommandBoundaryService);
  private readonly slots = new SaveSlotQueue();
  // Tauri 2 exposes internals even when withGlobalTauri is disabled (the default).
  private readonly isTauri = '__TAURI__' in window || '__TAURI_INTERNALS__' in window;
  private readonly autosaveCount = signal(0);
  readonly autosaveCompleted = this.autosaveCount.asReadonly();
  private readonly timelineCount = signal(0);
  readonly timelineRevision = this.timelineCount.asReadonly();
  private readonly operationError = signal<string | null>(null);
  readonly error = this.operationError.asReadonly();

  async save(slot: number): Promise<boolean> {
    const revision = this.timelineRevision();
    this.operationError.set(null);
    if (!this.isValidSlot(slot)) return false;
    try {
      this.simulationBoundary.synchronize();
      const payload: SerializedGameState = {
        ...this.gameState.serialise(), saveTimestamp: Date.now(),
        currentSaveSlot: slot === AUTOSAVE_SLOT ? this.gameState.currentSaveSlot() : slot,
      };
      if (!this.isCurrentSave(payload)) throw new Error('Invalid current game state');
      const text = JSON.stringify(payload);
      const written = await this.slots.run(slot, async () => {
        if (revision !== this.timelineRevision()) return false;
        return this.writeRaw(slot, text, revision);
      });
      if (!written) return false;
      if (revision !== this.timelineRevision()) return true;
      if (slot !== AUTOSAVE_SLOT) this.gameState.setCurrentSaveSlot(slot);
    } catch (error) {
      if (revision === this.timelineRevision()) {
        this.operationError.set('We cannot save this timeline. Check available storage and access, then try again.');
      }
      console.error(`[SaveService] save(slot=${slot}) failed:`, error);
      return false;
    }
    if (slot === AUTOSAVE_SLOT) this.autosaveCount.update((count) => count + 1);
    return true;
  }

  async load(slot: number): Promise<boolean> {
    const revision = this.timelineRevision();
    this.operationError.set(null);
    if (!this.isValidSlot(slot)) return false;
    try {
      const text = await this.slots.run(slot, () => this.readRaw(slot));
      if (revision !== this.timelineRevision()) return false;
      const raw = text ? JSON.parse(text) as unknown : null;
      if (!this.isCurrentSave(raw)) {
        this.operationError.set(raw === null ? 'We cannot find this save.' :
          'We cannot load this save: its data does not match the current game.');
        if (raw !== null) console.error(`[SaveService] load(slot=${slot}) rejected an invalid save file.`);
        return false;
      }
      // Dismiss the previous timeline's culture card before replacing its queue/state.
      // Closing after hydration would remove an event from the newly loaded campaign.
      const cultureAction = this.cultureEvents.currentAction();
      if (cultureAction) this.cultureEvents.closeCurrentEvent(cultureAction);
      const continueClock = this.gameLoop.runId() !== null && hasLaunchedMercuryMission(raw.planetUnlocks['mercury']);
      this.gameLoop.stop();
      this.gameState.hydrate(raw);
      // Autosave retains its manual destination. Loading must not make slot 0 the next manual save.
      this.gameState.setCurrentSaveSlot(slot === AUTOSAVE_SLOT ? raw.currentSaveSlot : slot);
      // The singleton loop retains pause reasons after the previous shell was destroyed.
      this.gameLoop.resume();
      if (continueClock) this.gameLoop.start();
      this.cultureEvents.resumeQueueAfterLoad();
      this.invalidateTimeline();
      return true;
    } catch (error) {
      if (revision === this.timelineRevision()) {
        this.operationError.set('We cannot load this save. Check storage access, then try again.');
      }
      console.error(`[SaveService] load(slot=${slot}) failed:`, error);
      return false;
    }
  }

  async autosave(): Promise<boolean> { return this.save(AUTOSAVE_SLOT); }

  /** Invalidate queued saves and rebase feedback when load/reset replaces the campaign. */
  invalidateTimeline(): void {
    this.timelineCount.update((count) => count + 1);
    this.operationError.set(null);
  }

  async getSlotInfo(slot: number): Promise<SlotInfo> {
    const isAutosave = slot === AUTOSAVE_SLOT;
    if (!this.isValidSlot(slot)) return { exists: false, isAutosave };
    try {
      const text = await this.slots.run(slot, () => this.readRaw(slot));
      if (text === null) return { exists: false, isAutosave };
      let data: unknown;
      try { data = JSON.parse(text) as unknown; }
      catch { return { exists: true, isAutosave, error: 'invalid' }; }
      if (!this.isCurrentSave(data)) return { exists: true, isAutosave, error: 'invalid' };
      return { exists: true, gameYear: data.gameYear, saveTimestamp: data.saveTimestamp, isAutosave };
    } catch (error) {
      console.error(`[SaveService] getSlotInfo(slot=${slot}) failed:`, error);
      return { exists: false, isAutosave, error: 'unavailable' };
    }
  }

  async getAllSlotInfos(): Promise<SlotInfo[]> {
    return Promise.all(this.slotNumbers().map((slot) => this.getSlotInfo(slot)));
  }

  async hasSave(): Promise<boolean> {
    for (const info of await this.getAllSlotInfos()) if (info.exists && !info.error) return true;
    return false;
  }

  async delete(slot: number): Promise<boolean> {
    const revision = this.timelineRevision();
    this.operationError.set(null);
    if (!this.isValidSlot(slot)) return false;
    try {
      await this.slots.run(slot, async () => {
        if (this.isTauri) {
          const { exists, remove } = await import('@tauri-apps/plugin-fs');
          const path = await this.getSlotPath(slot);
          if (await exists(path)) await remove(path);
        } else localStorage.removeItem(this.localKey(slot));
      });
    } catch (error) {
      if (revision === this.timelineRevision()) {
        this.operationError.set('We cannot delete this save. Check storage access, then try again.');
      }
      console.error(`[SaveService] delete(slot=${slot}) failed:`, error);
      return false;
    }
    return true;
  }

  private async readRaw(slot: number): Promise<string | null> {
    if (!this.isTauri) return localStorage.getItem(this.localKey(slot));
    const { exists, readTextFile } = await import('@tauri-apps/plugin-fs');
    const path = await this.getSlotPath(slot);
    return await exists(path) ? readTextFile(path) : null;
  }

  private async writeRaw(slot: number, value: string, revision: number): Promise<boolean> {
    if (!this.isTauri) {
      localStorage.setItem(this.localKey(slot), value);
      return true;
    }
    const { mkdir, writeTextFile } = await import('@tauri-apps/plugin-fs');
    const { appDataDir } = await import('@tauri-apps/api/path');
    const path = await this.getSlotPath(slot);
    await mkdir(await appDataDir(), { recursive: true });
    if (revision !== this.timelineRevision()) return false;
    // NOTE: In-process ordering only. Atomic replace needs verified native support/permissions.
    await writeTextFile(path, value);
    return true;
  }

  private async getSlotPath(slot: number): Promise<string> {
    const { appDataDir, join } = await import('@tauri-apps/api/path');
    return join(await appDataDir(), `save_slot_${slot}.json`);
  }

  private localKey(slot: number): string {
    return slot === AUTOSAVE_SLOT ? 'helioscape_autosave' : `helioscape_save_${slot}`;
  }

  private slotNumbers(): number[] {
    return [AUTOSAVE_SLOT, ...Array.from({ length: MAX_SLOTS }, (_, index) => index + 1)];
  }

  private isValidSlot(slot: number): boolean {
    return Number.isInteger(slot) && slot >= AUTOSAVE_SLOT && slot <= MAX_SLOTS;
  }

  private isCurrentSave(value: unknown): value is SerializedGameState {
    if (!isCurrentSerializedGameState(value) || !hasValidResearchReferences(value, this.data)) return false;
    if (!hasColonizationStateReferences(value.colonization)) return true;
    return hasValidColonizationStateReferences(value.colonization, {
      planets: this.data.getAllColonizationPlanets(),
      contracts: this.data.getColonizationContractDefinitions(),
    });
  }
}
