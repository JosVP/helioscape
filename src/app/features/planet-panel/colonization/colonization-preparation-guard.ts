import type { PlanetEconomyQuery } from '@app/core/models/colonization-economy-query.model';
import { isPlanetEconomyQuery } from '@app/core/models/colonization-economy-query.validation';
import type { MilestoneAchievement } from '@app/core/models/colonization-milestone.model';
import type { ColonizationPanelPreparation, ColonizationPreparedDetail } from './colonization-preparation.model';
import { hasCoherentPreparedScale, hasCoherentScaleEconomy } from './colonization-preparation-scale-guard';

export function preparedDetailId(detail: ColonizationPreparedDetail): string {
  return detail.kind === 'settlement' ? detail.settlement.id : detail.id;
}

function coherentEconomy(query: PlanetEconomyQuery, planetId: string): boolean {
  return isPlanetEconomyQuery(query) && query.planetId === planetId && query.settlements.every(({ settlement }) =>
    settlement.planetId === planetId && (settlement.kind !== 'cloud' || planetId === 'venus'))
    && query.outposts.every(({ outpost }) => outpost.planetId === planetId);
}

function coherentAchievement(achievement: MilestoneAchievement | null, planetId: string): boolean {
  return !achievement || (planetId === 'mars' ? achievement.profileId === 'mars'
    : achievement.profileId === 'venus_spun' || achievement.profileId === 'venus_unspun');
}

/** Reject foreign nested facts; never relabel a supplied world, region or atmospheric site. */
export function getCoherentColonizationPreparation(
  model: ColonizationPanelPreparation | null, planetId: string,
): ColonizationPanelPreparation | null {
  if (!model || model.planetId !== planetId) return null;
  const detail = model.detail, founding = model.founding;
  if (detail?.kind === 'region' && !['surface', 'coastal', 'underwater'].includes(detail.environment)) return null;
  if (detail?.kind === 'site' && (detail.environment !== 'cloud' || planetId !== 'venus')) return null;
  if (detail?.kind === 'settlement' && (detail.settlement.planetId !== planetId
    || detail.settlement.kind === 'cloud' && planetId !== 'venus')) return null;
  if (detail?.kind === 'terminator' && planetId !== 'venus') return null;
  if (detail && !hasCoherentPreparedScale(detail, planetId)) return null;
  if (founding?.environment === 'cloud' && planetId !== 'venus') return null;
  if (detail && founding && (detail.kind === 'region' || detail.kind === 'site')
    && (detail.id !== founding.targetId || detail.environment !== founding.environment)) return null;
  if (model.economy && !coherentEconomy(model.economy, planetId)) return null;
  if (model.milestone && (!coherentEconomy(model.milestone.economy, planetId)
    || !coherentAchievement(model.milestone.achievement, planetId)
    || planetId === 'mars' && model.milestone.terminators.length > 0)) return null;
  if (model.economy && !hasCoherentScaleEconomy(detail, model.economy)
    || model.milestone && !hasCoherentScaleEconomy(detail, model.milestone.economy)) return null;
  if (model.history && (!coherentAchievement(model.history.civilizationAchievement, planetId)
    || !coherentAchievement(model.history.terraformingCompletionAchievement, planetId))) return null;
  if (model.firstRegionContext === 'cloud' && planetId !== 'venus') return null;
  return model;
}

/** Selection gates local facts only; planetary economics and historical records stay independent. */
export function getSelectedColonizationPreparation(
  model: ColonizationPanelPreparation | null, targetId: string | null,
): ColonizationPanelPreparation | null {
  return model ? { ...model,
    detail: model.detail && preparedDetailId(model.detail) === targetId ? model.detail : null,
    founding: model.founding?.targetId === targetId ? model.founding : null,
  } : null;
}