import { Injectable, inject } from '@angular/core';
import type { PlacedBuilding } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { getMercuryBuildingSlot } from '@app/shared/utils/mercury-building-slot.utils';

@Injectable({ providedIn: 'root' })
export class MercuryRefineryService {
  private readonly data = inject(DataService);
  private readonly gameState = inject(GameStateService);

  assignMiner(slotId: string): boolean {
    const miners = this.gameState.mercuryMiners();
    const placed = this.gameState.mercuryBuildings().find((building) =>
      this.slotFor(building)?.id === slotId);
    const capacity = placed
      ? this.data.getMercuryBuilding(placed.buildingId)?.minerCapacity ?? 0 : 0;
    if (miners.poolCount <= 0 || placed?.status !== 'operational'
      || (miners.assignments[slotId] ?? 0) >= capacity) return false;
    this.gameState.assignMiner(slotId);
    return true;
  }

  unassignMiner(slotId: string): boolean {
    if ((this.gameState.mercuryMiners().assignments[slotId] ?? 0) <= 0) return false;
    this.gameState.unassignMiner(slotId);
    return true;
  }

  commissionIncludedMiners(building: PlacedBuilding): void {
    const count = this.data.getMercuryBuilding(building.buildingId)?.includedMiners ?? 0;
    if (count <= 0) return;
    const slot = this.slotFor(building);
    if (!slot) return;
    const assigned = this.gameState.mercuryMiners().assignments[slot.id] ?? 0;
    const minersToAdd = Math.max(0, count - assigned);
    this.gameState.addMinerToPool(minersToAdd);
    for (let index = 0; index < minersToAdd; index += 1) this.gameState.assignMiner(slot.id);
  }

  private slotFor(building: PlacedBuilding) {
    return getMercuryBuildingSlot(building, this.data.getMercuryBuilding(building.buildingId),
      this.data.getMercuryMapData()?.slots ?? []);
  }
}