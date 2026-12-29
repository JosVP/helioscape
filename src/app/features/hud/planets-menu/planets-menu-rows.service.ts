import { Injectable, inject } from '@angular/core';
import type { ColonizationState, MoonOperationalState, PlanetState, PlanetUnlockStatus } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { MoonSystemService } from '@app/core/systems/moon-system.service';
import { PLANET_NAVIGATION_ORDER } from '@app/shared/config/planet-navigation.config';
import { getEarthSettlerLaunchCountdownYears } from '@app/core/systems/colonization/earth-settler-transit-schedule';

export interface CelestialNavigationRow {
  readonly id: string;
  readonly kind: 'planet' | 'moon' | 'group';
  readonly displayName: string;
  readonly iconPath: string | null;
  readonly phaseName: string;
  readonly status: 'locked' | 'mission' | 'in_transit' | 'active' | 'flourishing';
  readonly unlockStatus: PlanetUnlockStatus;
  readonly arrivalYear: number | null;
  readonly isLocked: boolean;
  readonly isIndented: boolean;
  readonly isSelected: boolean;
  readonly isActive: boolean;
  readonly routeStatus: string | null;
}

@Injectable({ providedIn: 'root' })
export class PlanetsMenuRowsService {
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly moonSystem = inject(MoonSystemService);

  build(selected: string | null): CelestialNavigationRow[] {
    const planets = this.gameState.planets();
    const unlocks = this.gameState.planetUnlocks();
    const colonization = this.gameState.colonization?.();
    const moons = this.data.getAllMoons().map((moon) => ({
      moon,
      state: this.moonSystem.getState(moon.id),
    })).filter(({ state }) => state.status !== 'destroyed');
    const rows: CelestialNavigationRow[] = [];
    const selectedMoon = moons.find(({ moon }) => moon.id === selected);
    const expandedParentId = selectedMoon?.state.parentId ?? selected;
    for (const id of PLANET_NAVIGATION_ORDER) {
      if (id === 'mercury') rows.push(this.buildGroupRow('inner-system', 'Inner System'));
      if (id === 'jupiter') rows.push(this.buildGroupRow('outer-system', 'Outer System'));
      rows.push(this.buildPlanetRow(id, planets, unlocks, selected, selectedMoon?.state.parentId,
        colonization));
      if (expandedParentId !== id) continue;
      moons.filter(({ state }) => state.parentId === id)
        .forEach(({ moon, state }) => rows.push(this.buildMoonRow(
          moon.id, moon.displayName, moon.visual.menuIcon ?? null, state, selected,
        )));
    }
    return rows;
  }

  private buildGroupRow(id: string, displayName: string): CelestialNavigationRow {
    return {
      id, kind: 'group', displayName, iconPath: null, phaseName: '', status: 'locked',
      unlockStatus: 'locked', arrivalYear: null, isLocked: false, isIndented: false,
      isSelected: false, isActive: false, routeStatus: null,
    };
  }

  private buildMoonRow(
    id: string,
    displayName: string,
    iconPath: string | null,
    state: MoonOperationalState,
    selected: string | null,
  ): CelestialNavigationRow {
    return {
      id,
      kind: 'moon',
      displayName,
      iconPath,
      phaseName: state.statusLabel,
      status: 'active',
      unlockStatus: 'unlocked',
      arrivalYear: null,
      isLocked: false,
      isIndented: true,
      isSelected: selected === id,
      isActive: selected === id,
      routeStatus: null,
    };
  }

  private buildPlanetRow(
    id: string,
    planets: Record<string, PlanetState>,
    unlocks: Record<string, { status: PlanetUnlockStatus; arrivalYear?: number }>,
    selected: string | null,
    selectedMoonParentId?: string,
    colonization?: ColonizationState,
  ): CelestialNavigationRow {
    const planetData = this.data.getPlanet(id);
    const state = planets[id];
    const unlockState = unlocks[id];
    if (!unlockState || unlockState.status !== 'unlocked') {
      const arrivalYear = unlockState?.arrivalYear ?? null;
      const phaseName = unlockState?.status === 'in_transit' && arrivalYear !== null
        ? `En route - arrives Year ${arrivalYear}`
        : unlockState?.status === 'mission_available' ? 'Mission available' : 'Locked';
      return {
        id, kind: 'planet', displayName: planetData.displayName,
        iconPath: planetData.visual.menuIcon ?? null, phaseName,
        status: unlockState?.status === 'in_transit' ? 'in_transit'
          : unlockState?.status === 'mission_available' ? 'mission' : 'locked',
        unlockStatus: unlockState?.status ?? 'locked', arrivalYear, isLocked: true,
        isIndented: false, isSelected: id === selected, isActive: false,
        routeStatus: null,
      };
    }
    const phase = state?.terraformingPhase ?? 0;
    const phaseName = state ? (planetData.phases[phase]?.displayName ?? 'Unknown') : 'Unknown state';
    const flourishing = state !== undefined && planetData.phases.length > 1 &&
      phase >= planetData.phases.length - 1;
    return {
      id, kind: 'planet', displayName: planetData.displayName,
      iconPath: planetData.visual.menuIcon ?? null, phaseName,
      status: state ? (flourishing ? 'flourishing' : 'active') : 'locked',
      unlockStatus: state ? 'unlocked' : 'locked', arrivalYear: null,
      isLocked: state === undefined, isIndented: false, isSelected: id === selected,
      isActive: id === selectedMoonParentId || (id === selected && !flourishing),
      routeStatus: this.getRouteStatus(id, colonization),
    };
  }

  private getRouteStatus(id: string, colonization: ColonizationState | undefined): string | null {
    if (id !== 'mars' && id !== 'venus') return null;
    if (!colonization) return null;
    const state = colonization[id];
    if (!state?.isUnlocked) return null;
    const fusionReady = this.data.getTransportUnlockNodeIds('fusion')
      .some((techId) => this.gameState.completedTechs().includes(techId));
    if (fusionReady) return null;
    return `Launch in ${getEarthSettlerLaunchCountdownYears(id, this.gameState.gameYear())}yrs`;
  }
}
