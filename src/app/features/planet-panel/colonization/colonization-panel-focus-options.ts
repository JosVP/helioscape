import type { SettlementFocusDefinition } from '@app/core/models/colonization-focus.model';
import type { CloudSettlementFocus, SettlementFocus } from '@app/core/models/colonization-settlement.model';
import type { PreparedAtmosphericSiteDefinition } from '@app/core/models/colonization-prepared-atmospheric-site.model';
import type { DataService } from '@app/core/services/data.service';
import type { ColonizationPanelStateService } from './colonization-panel-state.service';

export function getColonizationPanelFocusOptions(state: ColonizationPanelStateService, data: DataService,
  site: PreparedAtmosphericSiteDefinition | null): readonly SettlementFocusDefinition[] {
  const preparation = state.selectedPreparation();
  const environment = preparation?.founding?.environment ?? (state.settlement() ? null
    : state.isVenus() ? 'cloud' : state.selectedRegion() ? 'surface' : null);
  if (!environment) return [];
  const focuses = preparation?.focuses ?? data.getColonizationSettlementFocuses();
  return focuses.filter(focus => environment === 'cloud'
    ? focus.cloudAllowed && (!site || isAllowedCloudFocus(focus.id, site.definition.allowedFocuses))
    : focus.allowedOrdinaryEnvironments.includes(environment));
}

function isAllowedCloudFocus(focus: SettlementFocus, allowed: readonly CloudSettlementFocus[]): boolean {
  return focus === 'agriculture' || focus === 'city' ? allowed.includes(focus) : false;
}
