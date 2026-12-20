import type { InvestmentPresetId } from '@app/core/models';
import type { ColonizationService } from '@app/core/systems/colonization.service';
import type { VenusCloudSettlementService } from '@app/core/systems/colonization/venus-cloud-settlement.service';
import type { ColonizationPanelStateService } from './colonization-panel-state.service';
import type { ColonizationActionQuote, ColonizationPanelActionRequest } from './colonization-panel-action.model';
import type { SettlementFocus } from '@app/core/models/colonization-settlement.model';

/** Preserve existing paid prototype behavior; never map focus drafts into old settlement types. */
export function buildPrototypeRequest(state: ColonizationPanelStateService, name: string,
  settlers: number, presetId: InvestmentPresetId,
  primaryFocus: SettlementFocus | null, selectedSiteId: string | null): ColonizationPanelActionRequest | null {
  const city = state.settlement(), next = state.nextTier();
  if (city) return city.kind === 'ordinary' && next ? { kind: 'development', value: {
    planetId: state.planetId(), settlementId: city.id, settlers,
    investmentPresetId: presetId, targetStage: next.id,
  } } : null;
  if (state.isVenus()) {
    const target = state.selectedPreparation()?.founding;
    const siteId = target?.environment === 'cloud' ? target.targetId : selectedSiteId;
    if (!siteId || (target && target.environment !== 'cloud') ||
        (primaryFocus !== 'agriculture' && primaryFocus !== 'city')) return null;
    return { kind: 'cloud-founding', value: {
      name, siteId, primaryFocus, settlers, investmentPresetId: presetId,
    } };
  }
  const region = state.selectedRegion();
  const projection = state.currentProjection();
  const surface = projection?.status === 'available' ? projection.projection.surfaceState : null;
  const environment = surface === 'submerged' ? 'underwater' : surface === 'coastal' ? 'coastal' : 'surface';
  return region && primaryFocus ? { kind: 'founding', value: {
    planetId: state.planetId(), settlementId: `${region.id}_settlement`,
    settlementName: name, regionId: region.id, environment, primaryFocus,
    settlers, investmentPresetId: presetId,
  } } : null;
}

export function evaluatePrototypeRequest(request: ColonizationPanelActionRequest | null,
  state: ColonizationPanelStateService, colonization: ColonizationService,
  cloud: VenusCloudSettlementService, resultPopulation: number): ColonizationActionQuote | null {
  if (!request) return null;
  if (request.kind === 'cloud-founding') {
    const evaluation = cloud.evaluateStart(request.value);
    return { isValid: evaluation.isValid, reasonLabel: evaluation.reason,
      mercuryCost: evaluation.totalCost, componentCost: evaluation.componentCost,
      passengerSupportCost: evaluation.passengerSupportCost,
      completionYear: evaluation.estimatedCompletionYear,
      durationYears: evaluation.estimatedCompletionYear === null ? null
        : evaluation.estimatedCompletionYear - state.gameYear(),
      resultPopulation: request.value.settlers, resultStage: 'pioneer', regionalEvaluation: null };
  }
  const evaluation = request.kind === 'development'
    ? colonization.evaluateDevelopment(request.value) : colonization.evaluateFounding(request.value);
  const isFounding = request.kind === 'founding';
  return { isValid: evaluation.isValid, reasonLabel: evaluation.reasonLabel,
    mercuryCost: evaluation.mercuryCost, durationYears: isFounding ? null : evaluation.durationYears,
    completionYear: isFounding ? null : state.gameYear() + evaluation.durationYears, resultPopulation,
    resultStage: request.kind === 'development' ? request.value.targetStage : 'pioneer',
    regionalEvaluation: evaluation };
}