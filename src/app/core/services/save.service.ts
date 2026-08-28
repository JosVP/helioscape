import { inject, Injectable, signal } from '@angular/core';
import type { SerializedGameState, SlotInfo } from '@app/core/models';
import { CultureEventService } from '@app/core/systems/culture-event.service';
import { GameStateService } from './game-state.service';

export type { SlotInfo } from '@app/core/models';

const MAX_SLOTS = 3;
const AUTOSAVE_SLOT = 0;
const SERIALIZED_STATE_KEYS: readonly (keyof SerializedGameState)[] = [
  'saveTimestamp', 'gameYear', 'gameSpeed', 'isPaused', 'isFirstPlaythrough', 'planets',
  'completedTechs', 'completedResearchYears', 'activeResearch', 'arcLog', 'pendingFork',
  'planetUnlocks', 'mercuryResources', 'mercuryBuildings', 'mercuryBuildQueue',
  'mercuryComponentDeliveries', 'europaImpactMission', 'jovianExportNetworks',
  'venusNitrogenExportActivationYear', 'dysonPanelCount',
  'dysonPanelsAwaitingLaunch', 'dysonPanelTier', 'dysonCoveragePercent', 'dysonEnergyWatts',
  'kardashevLevel', 'completedMilestones', 'naturalistCount', 'architectCount',
  'colonistBonuses', 'earthFlags', 'cultureEventQueue', 'cultureEventHistory', 'bioPhases',
  'bioComposer', 'europaState', 'terraforming', 'colonization', 'currentSaveSlot',
  'mercurySelectedZone', 'mercurySelectedDestination', 'mercuryMiners', 'mercurySlotStates',
  'resourceReservations', 'mercuryPurchasedUpgrades', 'mercuryOverdriveTier',
  'mercuryStartingBuildStep', 'mercuryStartingBuildComplete',
];

/** Owns browser/Tauri save persistence access. */
@Injectable({ providedIn: 'root' })
export class SaveService {
  private readonly gameState = inject(GameStateService);
  private readonly cultureEvents = inject(CultureEventService);
  private readonly isTauri = '__TAURI__' in window;
  private appDataDirCache: string | null = null;
  private readonly autosaveCount = signal(0);
  readonly autosaveCompleted = this.autosaveCount.asReadonly();

  async save(slot: number): Promise<boolean> {
    if (!this.isValidSlot(slot)) return false;
    if (slot !== AUTOSAVE_SLOT) this.gameState.setCurrentSaveSlot(slot);
    const payload: SerializedGameState = {
      ...this.gameState.serialise(), saveTimestamp: Date.now(),
    };
    try {
      await this.writeRaw(slot, JSON.stringify(payload));
    } catch (error) {
      console.error(`[SaveService] save(slot=${slot}) failed:`, error);
      return false;
    }
    if (slot === AUTOSAVE_SLOT) this.autosaveCount.update((count) => count + 1);
    return true;
  }

  async load(slot: number): Promise<boolean> {
    if (!this.isValidSlot(slot)) return false;
    try {
      const text = await this.readRaw(slot);
      const raw = text ? JSON.parse(text) as unknown : null;
      if (!isCurrentSerializedGameState(raw)) {
        if (raw !== null) console.error(`[SaveService] load(slot=${slot}) rejected an invalid save file.`);
        return false;
      }
      this.gameState.hydrate(raw);
      // Pause-menu visibility is transient. A save written while its menu was open
      // must resume normally when entered from the title screen.
      this.gameState.setPaused(false);
      this.gameState.setCurrentSaveSlot(slot);
      this.cultureEvents.resumeQueueAfterLoad();
      return true;
    } catch (error) {
      console.error(`[SaveService] load(slot=${slot}) failed:`, error);
      return false;
    }
  }

  async autosave(): Promise<boolean> { return this.save(AUTOSAVE_SLOT); }

  async getSlotInfo(slot: number): Promise<SlotInfo> {
    const isAutosave = slot === AUTOSAVE_SLOT;
    if (!this.isValidSlot(slot)) return { exists: false, isAutosave };
    try {
      const text = await this.readRaw(slot);
      if (!text) return { exists: false, isAutosave };
      const data = JSON.parse(text) as unknown;
      if (!isCurrentSerializedGameState(data)) return { exists: false, isAutosave };
      return { exists: true, gameYear: data.gameYear, saveTimestamp: data.saveTimestamp, isAutosave };
    } catch (error) {
      console.error(`[SaveService] getSlotInfo(slot=${slot}) failed:`, error);
      return { exists: false, isAutosave };
    }
  }

  async getAllSlotInfos(): Promise<SlotInfo[]> {
    return Promise.all(this.slotNumbers().map((slot) => this.getSlotInfo(slot)));
  }

  async hasSave(): Promise<boolean> {
    for (const slot of this.slotNumbers()) if ((await this.getSlotInfo(slot)).exists) return true;
    return false;
  }

  async delete(slot: number): Promise<boolean> {
    if (!this.isValidSlot(slot)) return false;
    try {
      if (this.isTauri) {
        const { exists, remove } = await import('@tauri-apps/plugin-fs');
        const path = await this.getSlotPath(slot);
        if (await exists(path)) await remove(path);
      } else localStorage.removeItem(this.localKey(slot));
    } catch (error) {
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

  private async writeRaw(slot: number, value: string): Promise<void> {
    if (!this.isTauri) {
      localStorage.setItem(this.localKey(slot), value);
      return;
    }
    const { mkdir, writeTextFile } = await import('@tauri-apps/plugin-fs');
    const path = await this.getSlotPath(slot);
    await mkdir(path.substring(0, path.lastIndexOf('/')), { recursive: true });
    await writeTextFile(path, value);
  }

  private async getSlotPath(slot: number): Promise<string> {
    if (this.appDataDirCache === null) {
      try {
        const { appDataDir } = await import('@tauri-apps/api/path');
        this.appDataDirCache = await appDataDir();
      } catch (error) {
        console.error('[SaveService] Failed to resolve appDataDir:', error);
        this.appDataDirCache = '';
      }
    }
    return `${this.appDataDirCache}save_slot_${slot}.json`;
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
}

function isCurrentSerializedGameState(value: unknown): value is SerializedGameState {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  return SERIALIZED_STATE_KEYS.every((key) => key in value);
}
