import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
} from '@angular/core';
import type { ResearchTrack, ActiveResearchTrack } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { ResearchService } from '@app/core/systems/research.service';
import { TechTreeService } from '@app/core/systems/tech-tree.service';
import { ResearchTrackItemComponent } from './research-track-item.component';

// ---------------------------------------------------------------------------
// View-model — exported so ResearchTrackItemComponent can type its input
// ---------------------------------------------------------------------------

export interface ResearchTrackVM {
  readonly def: ResearchTrack;
  readonly active: ActiveResearchTrack | null;
  readonly status: 'running' | 'paused' | 'available' | 'completed' | 'locked';
  readonly progressPercent: number;
  readonly yearsRemaining: number | null;
  readonly completionYear: number | null;
  readonly canResume: boolean;
  readonly canStart?: boolean;
  readonly blockedReason?: string;
}

// ---------------------------------------------------------------------------
// Pure helper — module-private
// ---------------------------------------------------------------------------

function buildVM(
  def: ResearchTrack,
  active: readonly ActiveResearchTrack[],
  completed: readonly string[],
  currentYear: number,
  eligible: boolean,
  canOccupy: boolean,
  blockedReason: string | undefined,
): ResearchTrackVM {
  const entry = active.find((t) => t.trackId === def.id) ?? null;

  let status: ResearchTrackVM['status'];
  if (completed.includes(def.id)) {
    status = 'completed';
  } else if (entry && !entry.isPaused) {
    status = 'running';
  } else if (entry?.isPaused) {
    status = 'paused';
  } else {
    status = eligible ? 'available' : 'locked';
  }

  const progressYears = entry
    ? entry.elapsedBeforeStart + (entry.isPaused ? 0 : currentYear - entry.startYear)
    : 0;
  const progressPercent = def.durationYears > 0 ? Math.min(100, (progressYears / def.durationYears) * 100) : 0;
  const yearsRemaining =
    status === 'running' || status === 'paused'
      ? Math.max(0, Math.ceil(def.durationYears - progressYears))
      : null;

  // Completion year: only meaningful when the track is actively counting down.
  const completionYear =
    status === 'running' && yearsRemaining !== null
      ? currentYear + yearsRemaining
      : null;

  return { def, active: entry, status, progressPercent, yearsRemaining, completionYear,
    canResume: status === 'paused' && canOccupy, canStart: status === 'available' && canOccupy,
    blockedReason };
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

@Component({
  selector: 'app-research',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ResearchTrackItemComponent],
  templateUrl: './research.component.html',
  styleUrl: './research.component.scss',
})
export class ResearchComponent {
  private readonly gameState       = inject(GameStateService);
  private readonly data            = inject(DataService);
  private readonly researchService = inject(ResearchService);
  private readonly techTree        = inject(TechTreeService);

  readonly planetId      = input.required<string>();

  // ---------------------------------------------------------------------------
  // Track view-models — recompute every tick via activeResearch + gameYear
  // ---------------------------------------------------------------------------

  private readonly allTracks = computed<ResearchTrackVM[]>(() => {
    const defs         = this.data.getResearchTracksForPlanet(this.planetId());
    const active       = this.gameState.activeResearch();
    const completed    = this.gameState.completedTechs();
    const year         = this.gameState.gameYear();
    const launched     = this.gameState.mercuryMissionLaunched();
    return defs.flatMap((def) => {
      const node = this.data.getResearchNode(def.id);
      if (!node || node.openingAction || node.postV1) return [];
      const eligible = launched && this.techTree.canUnlock(def.planet, def.id);
      return [buildVM(def, active, completed, year, eligible, this.researchService.canStartTrack(def.id),
        launched ? node.unlockCondition : 'Launch the Mercury mission.')];
    });
  });

  readonly runningTracks   = computed(() => this.allTracks().filter((t) => t.status === 'running'));
  readonly pausedTracks    = computed(() => this.allTracks().filter((t) => t.status === 'paused'));
  readonly availableTracks = computed(() => this.allTracks().filter((t) => t.status === 'available'));
  readonly lockedTracks    = computed(() => this.allTracks().filter((t) => t.status === 'locked'));

  // ---------------------------------------------------------------------------
  // Actions
  // ---------------------------------------------------------------------------

  start(trackId: string): void  { this.researchService.startTrack(trackId, this.planetId()); }
  pause(trackId: string): void  { this.researchService.pauseTrack(trackId); }
  resume(trackId: string): void { this.researchService.resumeTrack(trackId); }
}
