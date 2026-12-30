import { describe, expect, it } from 'vitest';
import { getResearchedColonyEconomy, getResearchedColonyGrowth } from './colonization-research-improvements';
import { getCloudSettlementProduction, getSettlementProduction } from './colonization-production';
import { getNaturalGrowthIncrement } from './colonization-natural-growth';
import { getPlanetEconomy } from './colonization-economy-snapshot';
import { economyTuning, productionQuery, productionSettlement, secondaryRecord, cloudRecord }
  from './colonization-production-consumption-test-fixtures';
import { growthFixture } from './colonization-population-test-fixtures';
import { venusColonization } from '../../testing/colonization-test-data';

describe('ordinary colony applied research', () => {
  it('keeps Food Synthesis and Molecular Fabrication independent and matching-role only', () => {
    for (const focus of ['agriculture', 'mining', 'city'] as const) {
      const query = { ...productionQuery, settlement: { ...productionSettlement, primaryFocus: focus } };
      const base = getSettlementProduction(query);
      const fabrication = getSettlementProduction({ ...query,
        economyTuning: getResearchedColonyEconomy(economyTuning, ['molecular_fabrication']) });
      const food = getSettlementProduction({ ...query,
        economyTuning: getResearchedColonyEconomy(economyTuning, ['food_synthesis']) });
      if (base.status !== 'ready' || fabrication.status !== 'ready' || food.status !== 'ready') {
        throw new Error('Expected matching-role production');
      }
      const resource = focus === 'agriculture' ? 'food' : focus === 'mining' ? 'minerals' : 'components';
      expect(fabrication.annualProduction[resource]).toBeCloseTo(base.annualProduction[resource]
        * (focus === 'agriculture' ? 1 : 1.05));
      expect(food.annualProduction[resource]).toBeCloseTo(base.annualProduction[resource]
        * (focus === 'agriculture' ? 1.05 : 1));
    }
    expect(getResearchedColonyEconomy(economyTuning, [])).toBe(economyTuning);
  });

  it('raises capped secondary output and its regional potential together, not the cap ratio', () => {
    const settlement = { ...secondaryRecord, population: 4_000_000,
      secondaryFocus: { ...secondaryRecord.secondaryFocus, focus: 'mining' as const,
        assignedPopulation: 1_333_333, splitRemainder: 1 } };
    const base = getSettlementProduction({ ...productionQuery, settlement });
    const boosted = getSettlementProduction({ ...productionQuery, settlement,
      economyTuning: getResearchedColonyEconomy(economyTuning, ['molecular_fabrication']) });
    if (base.status !== 'ready' || boosted.status !== 'ready') throw new Error('Expected capped production');
    expect(boosted.primaryAnnualProduction.food).toBe(base.primaryAnnualProduction.food);
    expect(boosted.secondaryAnnualProduction.minerals).toBeCloseTo(base.secondaryAnnualProduction.minerals * 1.05);
  });

  it('shows improved ordinary coverage without boosting cloud production or changing consumption', () => {
    const populationConfig = venusColonization.cloudSettlements.population;
    const cloud = { ...cloudRecord, population: 100_000 };
    const cloudBase = getCloudSettlementProduction(cloud, populationConfig, economyTuning);
    const query = { planetId: 'mars', year: 2033, settlements: [{
      settlement: { ...productionSettlement, primaryFocus: 'city' }, characteristics: productionQuery.characteristics,
      regionSize: productionQuery.regionSize,
    }], outposts: [], reserveStock: { food: 0, minerals: 0, components: 0 },
    economyTuning, populationTuning: productionQuery.populationTuning };
    const base = getPlanetEconomy(query);
    const boosted = getPlanetEconomy({ ...query,
      ordinaryEconomyTuning: getResearchedColonyEconomy(economyTuning, ['molecular_fabrication']) });
    if (base.status !== 'ready' || boosted.status !== 'ready') throw new Error('Expected economy snapshot');
    expect(boosted.snapshot.productionCoverage.components).toBeCloseTo(
      (base.snapshot.productionCoverage.components ?? 0) * 1.05);
    expect(boosted.snapshot.annualConsumption).toEqual(base.snapshot.annualConsumption);
    const cloudQuery = { ...query, planetId: 'venus', settlements: [], cloudSettlements: [cloud],
      cloudPopulationConfig: populationConfig };
    const boostedCloud = getPlanetEconomy({ ...cloudQuery,
      ordinaryEconomyTuning: getResearchedColonyEconomy(economyTuning, ['molecular_fabrication', 'food_synthesis']) });
    expect(boostedCloud).toMatchObject({ status: 'ready', snapshot: { annualProduction: cloudBase } });
  });

  it('multiplies the ordinary base growth rate by 1.05 without changing capacity pressure', () => {
    const base = getNaturalGrowthIncrement(growthFixture);
    const growth = growthFixture.growthTuning;
    if (!growth) throw new Error('Expected authored growth tuning');
    const boosted = getNaturalGrowthIncrement({ ...growthFixture,
      growthTuning: getResearchedColonyGrowth(growth, economyTuning, ['dense_living']) });
    if (base.status !== 'proposed' || boosted.status !== 'proposed') throw new Error('Expected natural growth');
    expect(boosted.annualGrowthRate).toBeCloseTo(base.annualGrowthRate * 1.05);
    expect(boosted.increment).toBeCloseTo(base.increment * 1.05);
    expect(boosted.softCapacity).toBe(base.softCapacity);
  });

  it('keeps the measured long-term growth benefit modest across capacity profiles', () => {
    const growth = growthFixture.growthTuning;
    const population = growthFixture.populationTuning;
    if (!growth || !population) throw new Error('Expected authored growth and population tuning');
    const boosted = getResearchedColonyGrowth(growth, economyTuning, ['dense_living']);
    for (const [habitabilityStars, base100, improved100, base300, improved300,
      baseDeveloped, improvedDeveloped, baseHighlyDeveloped, improvedHighlyDeveloped]
      of [[1, 130905, 132641, 217499, 225555, 436, 416, 729, 694],
        [3, 146922, 149715, 303395, 319514, 642, 611, 872, 831],
        [5, 162294, 166181, 402564, 429360, 636, 606, 827, 787]]) {
      let basePopulation = 100_000;
      let boostedPopulation = basePopulation;
      let baseCarry = 0;
      let boostedCarry = 0;
      let baseDevelopmentYear = 0;
      let improvedDevelopmentYear = 0;
      let baseHighlyDevelopmentYear = 0;
      let improvedHighlyDevelopmentYear = 0;
      for (let year = 1; year <= 900; year++) {
        const base = getNaturalGrowthIncrement({ ...growthFixture, habitabilityStars, population: basePopulation });
        const improved = getNaturalGrowthIncrement({ ...growthFixture, habitabilityStars,
          population: boostedPopulation, growthTuning: boosted });
        if (base.status !== 'proposed' || improved.status !== 'proposed') throw new Error('Expected balance profile');
        const baseTotal = baseCarry + base.increment;
        const improvedTotal = boostedCarry + improved.increment;
        basePopulation += Math.floor(baseTotal);
        boostedPopulation += Math.floor(improvedTotal);
        baseCarry = baseTotal - Math.floor(baseTotal);
        boostedCarry = improvedTotal - Math.floor(improvedTotal);
        const threshold = base.softCapacity * population.tierThresholds.developed;
        if (!baseDevelopmentYear && basePopulation >= threshold) baseDevelopmentYear = year;
        if (!improvedDevelopmentYear && boostedPopulation >= threshold) improvedDevelopmentYear = year;
        const highlyThreshold = base.softCapacity * population.tierThresholds.highly_developed;
        if (!baseHighlyDevelopmentYear && basePopulation >= highlyThreshold) baseHighlyDevelopmentYear = year;
        if (!improvedHighlyDevelopmentYear && boostedPopulation >= highlyThreshold) improvedHighlyDevelopmentYear = year;
        if (year === 100 || year === 300) {
          expect(basePopulation).toBe(year === 100 ? base100 : base300);
          expect(boostedPopulation).toBe(year === 100 ? improved100 : improved300);
          expect(boostedPopulation).toBeGreaterThan(basePopulation);
          expect(boostedPopulation / basePopulation).toBeLessThan(1.07);
        }
      }
      expect(baseDevelopmentYear).toBe(baseDeveloped);
      expect(improvedDevelopmentYear).toBe(improvedDeveloped);
      expect(baseHighlyDevelopmentYear).toBe(baseHighlyDeveloped);
      expect(improvedHighlyDevelopmentYear).toBe(improvedHighlyDeveloped);
    }
  });
});
