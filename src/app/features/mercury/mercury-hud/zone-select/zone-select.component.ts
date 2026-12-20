import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  output,
  signal,
} from '@angular/core';
import { DataService } from '@app/core/services/data.service';
import type { MercuryStartingZone } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { SimulationCommandBoundaryService } from '@app/core/systems/simulation-command-boundary.service';
import { MercuryMinimapComponent } from '../minimap/minimap.component';

@Component({
  selector: 'app-mercury-zone-select',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MercuryMinimapComponent],
  templateUrl: './zone-select.component.html',
  styleUrl: './zone-select.component.scss',
})
export class MercuryZoneSelectComponent {
  private readonly data = inject(DataService);
  readonly gameState = inject(GameStateService);
  private readonly el = inject(ElementRef<HTMLElement>);
  private readonly commandBoundary = inject(SimulationCommandBoundaryService);

  readonly zones = signal<MercuryStartingZone[]>(this.data.getAllMercuryStartingZones());
  readonly hoveredZoneId = signal<string | null>(null);
  readonly selectedZoneId = signal<string | null>(null);
  readonly zoneSelected = output<{ col: number; row: number }>();

  constructor() {
    // Move focus into the dialog as soon as it renders so keyboard users can
    // select a zone without tabbing past the (inert) canvas behind it.
    afterNextRender(() => {
      const firstCard = this.el.nativeElement.querySelector('[tabindex="0"]') as HTMLElement | null;
      firstCard?.focus();
    });
  }

  selectZone(zoneId: string): void {
    const zone = this.data.getMercuryStartingZone(zoneId);
    if (!zone) return;

    const centerCol = Math.floor((zone.seedArea.colMin + zone.seedArea.colMax) / 2);
    const centerRow = Math.floor((zone.seedArea.rowMin + zone.seedArea.rowMax) / 2);

    if (!this.commandBoundary.synchronize()) return;
    this.selectedZoneId.set(zoneId);
    this.gameState.selectMercuryZone(zoneId);
    this.zoneSelected.emit({ col: centerCol, row: centerRow });
    // Component is removed from DOM via @if in mercury.component.html after state change
  }
}
