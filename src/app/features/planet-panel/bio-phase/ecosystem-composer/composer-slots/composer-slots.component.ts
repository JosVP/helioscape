import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
} from '@angular/core';
import type { CompositionSlot } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { TerraformingService } from '@app/core/systems/terraforming.service';
import { BioPhaseService } from '@app/core/systems/bio-phase.service';

export interface SlotVM {
  slot: CompositionSlot;
  organismName: string | null;
  tierLabel: string;
  viability: 'empty' | 'viable' | 'marginal' | 'out-of-tolerance';
}

const TIER_LABELS: Record<string, string> = {
  producer: 'Producer',
  decomposer: 'Decomposer',
  consumer_herbivore: 'Herbivore',
  consumer_omnivore: 'Omnivore',
  apex: 'Apex Predator',
};

@Component({
  selector: 'app-composer-slots',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './composer-slots.component.html',
  styleUrl: './composer-slots.component.scss',
})
export class ComposerSlotsComponent {
  readonly planetId = input.required<string>();

  readonly slotSelected = output<CompositionSlot>();

  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly terraformingService = inject(TerraformingService);
  private readonly bioPhaseService = inject(BioPhaseService);

  readonly slotVMs = computed<SlotVM[]>(() => {
    const composer = this.gameState.bioComposer()[this.planetId()];
    if (!composer) return [];

    const conditions = this.terraformingService.getConditions(
      this.planetId(),
      this.gameState.gameYear(),
    );

    return composer.slots.map((slot): SlotVM => {
      if (!slot.assignedOrganismId) {
        return {
          slot,
          organismName: null,
          tierLabel: TIER_LABELS[slot.tier] ?? slot.tier,
          viability: 'empty',
        };
      }

      const organism = this.data.getAllOrganisms().find((o) => o.id === slot.assignedOrganismId);
      if (!organism) {
        return {
          slot,
          organismName: slot.assignedOrganismId,
          tierLabel: TIER_LABELS[slot.tier] ?? slot.tier,
          viability: 'empty',
        };
      }

      let viability: SlotVM['viability'] = 'viable';
      if (conditions) {
        const t = organism.tolerances;
        const tempOk =
          conditions.temperatureCelsius >= t.temperatureCelsiusMin &&
          conditions.temperatureCelsius <= t.temperatureCelsiusMax;
        const pressOk = conditions.pressureAtm >= t.pressureAtmMin;
        const o2Ok = conditions.o2Percent >= t.o2PercentMin;
        const moistOk = !t.moistureRequired || conditions.oceanCoveragePercent >= 1;

        const failCount = [tempOk, pressOk, o2Ok, moistOk].filter((v) => !v).length;
        if (failCount === 0) viability = 'viable';
        else if (failCount <= 1) viability = 'marginal';
        else viability = 'out-of-tolerance';
      }

      return {
        slot,
        organismName: organism.name,
        tierLabel: TIER_LABELS[slot.tier] ?? slot.tier,
        viability,
      };
    });
  });

  onSlotClick(vm: SlotVM): void {
    if (!this.gameState.bioComposer()[this.planetId()]?.committed) {
      this.slotSelected.emit(vm.slot);
    }
  }
}
