import focusesJson from '../../../../../public/data/colonization/settlement-focuses.json';
import type { SettlementFocusDefinition } from '@app/core/models/colonization-focus.model';
import type { ColonizationPanelPreparation, PreparedLocationDetail } from './colonization-preparation.model';
import { economyRow, planetQuery } from '@app/core/systems/colonization/colonization-economy-test-fixtures';

export const focuses = focusesJson as readonly SettlementFocusDefinition[];
export function preparedRegion(): PreparedLocationDetail {
  return { kind: 'region', id: 'mars_elysium', name: 'Elysium Planitia', environment: 'surface',
    current: economyRow('agriculture').characteristics,
    eligibility: { isEligible: false, reason: 'Outside supplied two-step reach' },
    forecast: { phaseLabel: 'Future biome', biome: 'Forest',
      characteristics: economyRow('agriculture', 1_000_000, 5).characteristics,
      illustrationPath: '/assets/ai/vignettes/venus-cloud-settlement-aloft.png' } };
}
export function preparation(): ColonizationPanelPreparation {
  return { planetId: 'mars', focuses, detail: preparedRegion(),
    founding: { targetId: 'mars_elysium', environment: 'surface',
      eligibility: { isEligible: false, reason: 'Funded boundary not active' }, localCost: null,
      mercuryCost: null, launchProgress: 0.9999, launchStatus: 'Awaiting alignment' },
    economy: planetQuery(4_000_000, 5), importPayment: null, importStatus: null,
    milestone: null, history: null, firstRegionContext: 'surface',
    suggestionsApproved: false, suggestions: [] };
}