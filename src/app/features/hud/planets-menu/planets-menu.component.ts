import {
  ChangeDetectionStrategy, Component, DestroyRef, computed, inject, input, signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EventBusService } from '@app/core/services/event-bus.service';
import { PlanetPreviewComponent } from '@app/shared/components/planet-preview/planet-preview.component';
import { PlanetsMenuRowsService } from './planets-menu-rows.service';

@Component({
  selector: 'app-planets-menu',
  standalone: true,
  imports: [PlanetPreviewComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './planets-menu.component.html',
  styleUrl: './planets-menu.component.scss',
})
export class PlanetsMenuComponent {
  private readonly rowsService = inject(PlanetsMenuRowsService);
  private readonly eventBus = inject(EventBusService);
  private readonly destroyRef = inject(DestroyRef);

  readonly selectedPlanetId = input<string | null>(null);
  readonly orreryPresentation = input(false);
  readonly hoveredPlanetId = signal<string | null>(null);
  readonly rows = computed(() => {
    const rows = this.rowsService.build(this.selectedPlanetId());
    return this.orreryPresentation() ? rows : rows.filter((row) => row.kind !== 'group');
  });

  constructor() {
    this.eventBus.planetHovered$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((id) => this.hoveredPlanetId.set(id));
  }

  onRowClick(id: string): void {
    const row = this.rows().find((entry) => entry.id === id);
    if (!row || row.kind === 'group') return;
    if (row.isLocked) {
      if (row.kind === 'moon') return;
      this.eventBus.lockedPlanetSelected$.next({
        planetId: id,
        status: row.unlockStatus,
        arrivalYear: row.arrivalYear ?? undefined,
      });
      return;
    }
    this.eventBus.planetSelected$.next(id);
  }

  onRowMouseEnter(id: string): void {
    const row = this.rows().find((entry) => entry.id === id);
    if (row?.kind !== 'group') this.eventBus.planetHovered$.next(id);
  }

  onRowMouseLeave(): void {
    this.eventBus.planetHovered$.next(null);
  }
}
