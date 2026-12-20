import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { DataService } from '@app/core/services/data.service';
import { MoonSystemService } from '@app/core/systems/moon-system.service';
import { PlanetResearchOutpostsComponent } from '../overview/planet-research-outposts.component';

@Component({
  selector: 'app-moon-overview',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PlanetResearchOutpostsComponent],
  templateUrl: './moon-overview.component.html',
  styleUrl: './moon-overview.component.scss',
})
export class MoonOverviewComponent {
  private readonly data = inject(DataService);
  private readonly moonSystem = inject(MoonSystemService);

  readonly moonId = input('moon');
  readonly moon = computed(() => this.data.getMoonData(this.moonId()) ?? null);
  readonly operationalState = computed(() => {
    const moon = this.moon();
    return moon ? this.moonSystem.getState(moon.id) : null;
  });
  readonly researchMoon = computed<'europa' | 'enceladus' | null>(() => {
    const id = this.moonId();
    return id === 'europa' || id === 'enceladus' ? id : null;
  });
}
