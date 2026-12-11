import focusesJson from '../../../../../public/data/colonization/settlement-focuses.json';
import type { SettlementFocusDefinition } from '@app/core/models/colonization-focus.model';
import type { ColonizationPanelPreparation, PreparedRegionLocationDetail } from './colonization-preparation.model';
import { economyRow, planetQuery } from '@app/core/systems/colonization/colonization-economy-test-fixtures';
import { populationRegionSize, authoredPopulationTuning } from '@app/core/systems/colonization/colonization-population-test-fixtures';

export const focuses = focusesJson as readonly SettlementFocusDefinition[];
export function preparedRegion(multiplier = 1): PreparedRegionLocationDetail {
  const regionSize = populationRegionSize(multiplier, 'mars', 'mars_elysium');
  return { kind: 'region', id: 'mars_elysium', name: 'Elysium Planitia', environment: 'surface',
    regionScale: { mapId: regionSize.read.mapId, regionSize, populationTuning: authoredPopulationTuning },
    current: economyRow('agriculture').characteristics,
    eligibility: { isEligible: false, reason: 'Outside supplied two-step reach' },
    forecast: { phaseLabel: 'Future biome', biome: 'Forest',
      characteristics: economyRow('agriculture', 1_000_000, 5).characteristics,
      illustrationPath: '/assets/ai/vignettes/venus-cloud-settlement-aloft.png' } };
}
export function preparation(multiplier = 1): ColonizationPanelPreparation {
  const economy = planetQuery(4_000_000, 5);
  return { planetId: 'mars', focuses, detail: preparedRegion(multiplier),
    founding: { targetId: 'mars_elysium', environment: 'surface',
      eligibility: { isEligible: false, reason: 'Funded boundary not active' }, localCost: null,
      mercuryCost: null, launchProgress: 0.9999, launchStatus: 'Awaiting alignment' },
    economy: { ...economy, settlements: economy.settlements.map(row => ({ ...row,
      regionSize: populationRegionSize(multiplier, economy.planetId, row.regionSize.read.regionId) })) },
    importPayment: null, importStatus: null,
    milestone: null, history: null, firstRegionContext: 'surface',
    suggestionsApproved: false, suggestions: [] };
}