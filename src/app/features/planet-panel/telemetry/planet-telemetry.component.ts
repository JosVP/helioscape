import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import type { PlanetDossierData, PlanetState } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';

interface TelemetryItem {
  readonly id: string;
  readonly iconPath: string;
  readonly label: string;
  readonly value: string;
  readonly level: number;
  readonly status: 'nominal' | 'warning' | 'danger';
}

@Component({
  selector: 'app-planet-telemetry',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './planet-telemetry.component.html',
  styleUrl: './planet-telemetry.component.scss',
})
export class PlanetTelemetryComponent {
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);

  readonly planetId = input.required<string>();
  readonly mode = input.required<'overview' | 'terraforming'>();
  readonly planet = computed(() => this.gameState.planets()[this.planetId()] ?? null);
  readonly dossier = computed(() => this.getDossier());
  readonly items = computed(() => {
    const items = this.buildItems(this.planet(), this.dossier());
    return this.mode() === 'terraforming'
      ? items
      : items.filter((item) => ['temperature', 'oxygen', 'water'].includes(item.id));
  });

  private getDossier(): PlanetDossierData | null {
    try {
      return this.data.getPlanet(this.planetId()).dossier ?? null;
    } catch {
      return null;
    }
  }

  private buildItems(planet: PlanetState | null, dossier: PlanetDossierData | null): TelemetryItem[] {
    if (!planet) return [];
    const temperature = planet.temperatureCelsius;
    const pressure = planet.atmospherePressure;
    const oxygen = planet.oxygenPercent ?? 0;
    const water = planet.waterCoveragePercent ?? 0;
    const magneticField = dossier?.magneticFieldPercent ?? 0;
    const radiationIndex = dossier?.radiationIndex ?? 1;

    return [
      this.item('temperature', 'Surface temp', `${temperature.toFixed(1)} °C`,
        1 - Math.min(1, Math.abs(temperature - 15) / 450), this.climateStatus(temperature)),
      this.item('pressure', 'Atmospheric pressure', `${pressure.toFixed(2)} atm`,
        Math.min(1, pressure), pressure > 5 ? 'danger' : pressure < 0.2 ? 'warning' : 'nominal'),
      this.item('oxygen', 'Oxygen', `${oxygen.toFixed(1)}%`,
        Math.min(1, oxygen / 21), oxygen < 10 ? 'warning' : 'nominal'),
      this.item('water', 'Water coverage', `${water.toFixed(0)}%`,
        water / 100, water < 5 ? 'warning' : 'nominal'),
      this.item('magnetic', 'Magnetic field', `${magneticField.toFixed(0)}%`,
        magneticField / 100, magneticField < 20 ? 'warning' : 'nominal'),
      this.item('radiation', 'Radiation level', dossier?.radiationLevel ?? 'Unknown',
        radiationIndex, radiationIndex > 0.7 ? 'danger' : radiationIndex > 0.35 ? 'warning' : 'nominal'),
    ];
  }

  private item(
    id: string,
    label: string,
    value: string,
    level: number,
    status: TelemetryItem['status'],
  ): TelemetryItem {
    return {
      id,
      iconPath: `/assets/ai/svg/icons/telemetry-${id}.svg`,
      label,
      value,
      level: Math.max(0.04, Math.min(1, level)),
      status,
    };
  }

  private climateStatus(temperature: number): TelemetryItem['status'] {
    if (temperature < -90 || temperature > 100) return 'danger';
    if (temperature < -20 || temperature > 45) return 'warning';
    return 'nominal';
  }
}
