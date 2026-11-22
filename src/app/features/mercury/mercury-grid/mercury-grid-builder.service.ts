import { DOCUMENT } from '@angular/common';
import { Injectable, computed, inject, signal } from '@angular/core';
import type { MercuryMapData, MercuryTerrainOverride } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { DebugService } from '@app/core/services/debug.service';
import type { TerrainType } from './mercury-grid.config';
import { MercuryGridDataService } from './mercury-grid-data.service';

export interface MercuryTerrainOption {
  readonly type: TerrainType;
  readonly label: string;
}

export const MERCURY_TERRAIN_OPTIONS: readonly MercuryTerrainOption[] = [
  { type: 'flat', label: 'Sunlit Plains' },
  { type: 'crater_rim', label: 'Crater Rim' },
  { type: 'crater', label: 'Deep Crater' },
  { type: 'polar', label: 'Polar Ice' },
];

@Injectable()
export class MercuryGridBuilderService {
  private readonly documentRef = inject(DOCUMENT);
  private readonly data = inject(DataService);
  private readonly debug = inject(DebugService);
  private readonly gridData = inject(MercuryGridDataService);
  private readonly edits = signal<ReadonlyMap<string, MercuryTerrainOverride>>(new Map());

  readonly enabled = this.debug.mercuryGridBuilder;
  readonly selectedTerrain = signal<TerrainType | null>(null);
  readonly options = MERCURY_TERRAIN_OPTIONS;
  readonly editCount = computed(() => this.edits().size);
  readonly hasChanges = computed(() => this.editCount() > 0);

  selectTerrain(terrain: TerrainType): void {
    this.selectedTerrain.set(terrain);
  }

  paintTile(col: number, row: number): void {
    const type = this.selectedTerrain();
    if (!this.enabled() || !type) return;
    const override = { col, row, type };
    this.edits.update((current) => new Map(current).set(`${col},${row}`, override));
    this.gridData.setEditorTerrainOverride(col, row, type);
  }

  reset(): void {
    this.edits.set(new Map());
    this.gridData.clearEditorTerrainOverrides();
  }

  exportMap(): void {
    const map = this.data.getMercuryMapData();
    if (!map) return;
    const exported = buildMercuryMapExport(map, this.edits());
    const blob = new Blob([`${JSON.stringify(exported, null, 2)}\n`], { type: 'application/json' });
    const urlApi = this.documentRef.defaultView?.URL ?? URL;
    const url = urlApi.createObjectURL(blob);
    const anchor = this.documentRef.createElement('a');
    anchor.href = url;
    anchor.download = 'mercury-map.json';
    anchor.click();
    urlApi.revokeObjectURL(url);
  }
}

export function buildMercuryMapExport(
  map: MercuryMapData,
  edits: ReadonlyMap<string, MercuryTerrainOverride>
): MercuryMapData {
  const overrides = new Map<string, MercuryTerrainOverride>();
  for (const override of map.terrainOverrides ?? []) {
    overrides.set(`${override.col},${override.row}`, { ...override });
  }
  for (const [key, override] of edits) overrides.set(key, { ...override });
  return {
    ...map,
    terrainOverrides: [...overrides.values()].sort(
      (left, right) => left.row - right.row || left.col - right.col
    ),
  };
}
