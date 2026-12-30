import type { ColonyEconomyTuning } from '../../models/colonization-economy-tuning.model';
import type { ColonyNaturalGrowthTuning } from '../../models/colonization-natural-growth.model';

/** Ordinary settlement inputs only; cloud and fixed-staff paths retain authored base tuning. */
export function getResearchedColonyEconomy(tuning: ColonyEconomyTuning,
  completedTechs: readonly string[]): ColonyEconomyTuning {
  const fabrication = completedTechs.includes('molecular_fabrication');
  const foodSynthesis = completedTechs.includes('food_synthesis');
  if (!fabrication && !foodSynthesis) return tuning;
  const improvements = tuning.researchImprovements;
  return { ...tuning, productionPerResidentYear: {
    food: tuning.productionPerResidentYear.food * (foodSynthesis ? improvements.foodSynthesisOutputMultiplier : 1),
    minerals: tuning.productionPerResidentYear.minerals * (fabrication ? improvements.molecularFabricationOutputMultiplier : 1),
    components: tuning.productionPerResidentYear.components * (fabrication ? improvements.molecularFabricationOutputMultiplier : 1),
  } };
}

export function getResearchedColonyGrowth(growth: ColonyNaturalGrowthTuning,
  economy: ColonyEconomyTuning, completedTechs: readonly string[]): ColonyNaturalGrowthTuning {
  return completedTechs.includes('dense_living') ? {
    ...growth, baseAnnualGrowthRate: growth.baseAnnualGrowthRate * economy.researchImprovements.denseLivingGrowthMultiplier,
  } : growth;
}
