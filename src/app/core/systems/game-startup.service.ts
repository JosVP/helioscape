import { Injectable, inject } from '@angular/core';
import { GameStateService } from '@app/core/services/game-state.service';
import { DebugService } from '@app/core/services/debug.service';
import { SaveService } from '@app/core/services/save.service';
import { GameLoopService } from '@app/core/services/game-loop.service';
import { BioPhaseService } from './bio-phase.service';
import { CultureEventService } from './culture-event.service';
import { ColonizationService } from './colonization.service';
import { DebugResourceService } from './debug-resource.service';
import { DysonService } from './dyson.service';
import { KardashevService } from './kardashev.service';
import { MercuryBuildService } from './mercury-build.service';
import { MercuryUpgradeService } from './mercury-upgrade.service';
import { NotificationService } from './notification.service';
import { PlanetUnlockService } from './planet-unlock.service';
import { ResearchArcService } from './research-arc.service';
import { ResearchService } from './research.service';
import { TerraformingService } from './terraforming.service';
import { TerminatorPropulsionService } from './colonization/terminator-propulsion.service';
import { SimulationYearCoordinatorService } from './simulation-year-coordinator.service';

const DEFAULT_SAVE_SLOT = 1;
const MAX_SAVE_SLOT = 3;
export const DEBUG_MERCURY_SETUP_RESOURCE_AMOUNT = 500;

/** Activates session systems and owns deterministic fresh-campaign setup. */
@Injectable({ providedIn: 'root' })
export class GameStartupService {
  private readonly gameState = inject(GameStateService);
  private readonly saveService = inject(SaveService);
  private readonly gameLoop = inject(GameLoopService);
  private readonly bioPhase = inject(BioPhaseService);
  private readonly debug = inject(DebugService);
  private readonly yearCoordinator = inject(SimulationYearCoordinatorService);

  // Construction activates effects and subscriptions before the first game tick.
  private readonly activeSystems = [
    inject(CultureEventService),
    inject(ColonizationService),
    inject(DebugResourceService),
    inject(DysonService),
    inject(KardashevService),
    inject(MercuryBuildService),
    inject(MercuryUpgradeService),
    inject(NotificationService),
    inject(PlanetUnlockService),
    inject(ResearchArcService),
    inject(ResearchService),
    inject(TerraformingService),
    inject(TerminatorPropulsionService),
  ] as const;

  constructor() {
    this.gameState.ensureInitialised();
    this.yearCoordinator.activate();
  }

  async enterGame(slotParam: string | null): Promise<boolean> {
    void this.activeSystems;
    const hasRuntimeState = Object.keys(this.gameState.planetUnlocks()).length > 0;
    if (slotParam === null && hasRuntimeState) return true;

    const slot = this.parseSlot(slotParam);
    this.gameLoop.stop();
    this.saveService.invalidateTimeline();
    this.gameState.reset();
    // Reset replaces persisted flags, not the loop's named pause owners.
    this.gameLoop.resume();
    this.bioPhase.initNewGame();
    if (this.debug.mercurySkipSetup()) {
      this.gameState.updateMercuryResources({
        commonOre: DEBUG_MERCURY_SETUP_RESOURCE_AMOUNT,
        rareMetals: DEBUG_MERCURY_SETUP_RESOURCE_AMOUNT,
        polarVolatiles: DEBUG_MERCURY_SETUP_RESOURCE_AMOUNT,
      });
    }
    this.gameState.setCurrentSaveSlot(slot);
    return this.saveService.save(slot);
  }

  private parseSlot(value: string | null): number {
    if (value === null) return DEFAULT_SAVE_SLOT;
    const parsed = Number(value);
    return Number.isInteger(parsed) && parsed >= 1 && parsed <= MAX_SAVE_SLOT
      ? parsed
      : DEFAULT_SAVE_SLOT;
  }
}
