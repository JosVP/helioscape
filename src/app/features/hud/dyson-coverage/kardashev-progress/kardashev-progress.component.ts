import {
  ChangeDetectionStrategy, Component, DestroyRef, ElementRef, OnInit,
  computed, effect, inject, signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EventBusService } from '@app/core/services/event-bus.service';
import { DysonCoverageService } from '@app/core/systems/dyson-coverage.service';
import { clamp } from '@app/shared/utils/math.utils';

interface KardashevMarker {
  readonly id: string;
  readonly label: string;
  readonly position: number;
}

const BASE = 0.73;
const SPAN = 1.27;

@Component({
  selector: 'app-kardashev-progress',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './kardashev-progress.component.html',
  styleUrl: './kardashev-progress.component.scss',
})
export class KardashevProgressComponent implements OnInit {
  private readonly coverage = inject(DysonCoverageService);
  private readonly eventBus = inject(EventBusService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly element = inject(ElementRef<HTMLElement>);
  private pulseTimer: ReturnType<typeof setTimeout> | null = null;

  readonly markers: KardashevMarker[] = [
    { id: 'type_1', label: 'Type I · K1.0', position: (1 - BASE) / SPAN * 100 },
    { id: 'first_era_complete', label: 'First Era · K1.5', position: (1.5 - BASE) / SPAN * 100 },
    { id: 'type_2', label: 'Type II · K2.0', position: 100 },
  ];
  readonly pulsingMarker = signal<string | null>(null);
  readonly level = computed(() => BASE + this.coverage.coveragePercent() / 100 * SPAN);
  readonly barPercent = computed(() => clamp((this.level() - BASE) / SPAN * 100, 0, 100));
  readonly levelDisplay = computed(() => `K ${this.level().toFixed(2)}`);

  constructor() {
    effect(() => this.element.nativeElement.style.setProperty('--bar-width', `${this.barPercent()}%`));
    this.eventBus.milestoneReached$
      .pipe(takeUntilDestroyed())
      .subscribe((id) => this.pulse(id));
    this.destroyRef.onDestroy(() => {
      if (this.pulseTimer !== null) clearTimeout(this.pulseTimer);
    });
  }

  ngOnInit(): void {
    this.element.nativeElement.style.setProperty('--bar-width', `${this.barPercent()}%`);
  }

  private pulse(id: string): void {
    if (this.pulseTimer !== null) clearTimeout(this.pulseTimer);
    this.pulsingMarker.set(id);
    this.pulseTimer = setTimeout(() => {
      this.pulsingMarker.set(null);
      this.pulseTimer = null;
    }, 2000);
  }
}
