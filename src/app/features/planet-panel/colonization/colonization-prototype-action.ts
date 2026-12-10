import type { InvestmentPresetId } from '@app/core/models';
import type { ColonizationService } from '@app/core/systems/colonization.service';
import type { VenusCloudSettlementService } from '@app/core/systems/colonization/venus-cloud-settlement.service';
import type { ColonizationPanelStateService } from './colonization-panel-state.service';
import type { ColonizationActionQuote, ColonizationPanelActionRequest } from './colonization-panel-action.model';

/** Preserve existing paid prototype behavior; never map focus drafts into old settlement types. */
export function buildPrototypeRequest(state: ColonizationPanelStateService, name: string,
  settlers: number, presetId: InvestmentPresetId): ColonizationPanelActionRequest | null {
  const city = state.settlement(), next = state.nextStage();
  if (city) return next ? { kind: 'development', value: {
    planetId: state.planetId(), settlementId: city.id, settlers,
    investmentPresetId: presetId, targetStage: next.id,
  } } : null;
  if (state.isVenus()) return { kind: 'cloud-founding', value: {
    name, settlers, investmentPresetId: presetId,
  } };
  const region = state.selectedRegion();
  return region ? { kind: 'founding', value: {
    planetId: state.planetId(), settlementId: `${region.id}_settlement`,
    settlementName: name, settlementType: 'surface', regionId: region.id,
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
      mercuryCost: evaluation.totalCost, completionYear: evaluation.estimatedCompletionYear,
      durationYears: evaluation.estimatedCompletionYear === null ? null
        : evaluation.estimatedCompletionYear - state.gameYear(),
      resultPopulation: request.value.settlers, resultStage: 'pioneer', regionalEvaluation: null };
  }
  const evaluation = request.kind === 'development'
    ? colonization.evaluateDevelopment(request.value) : colonization.evaluateFounding(request.value);
  return { isValid: evaluation.isValid, reasonLabel: evaluation.reasonLabel,
    mercuryCost: evaluation.mercuryCost, durationYears: evaluation.durationYears,
    completionYear: state.gameYear() + evaluation.durationYears, resultPopulation,
    resultStage: request.kind === 'development' ? request.value.targetStage : 'pioneer',
    regionalEvaluation: evaluation };
}