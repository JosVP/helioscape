import { describe, expect, it } from 'vitest';
import { getOutpostConsumption, getPopulationConsumption, getSettlementConsumption } from './colonization-consumption';
import { cloudRecord, economyTuning, freezeData, outpostRecord, productionSettlement,
  secondaryRecord, terminatorRecord, underwaterRecord } from './colonization-production-consumption-test-fixtures';

describe('population and settlement consumption', () => {
  it.each(['agriculture', 'mining', 'city'] as const)('all %s residents consume identical amounts, no City factor', primaryFocus => {
    expect(getSettlementConsumption({ settlement: { ...productionSettlement, primaryFocus }, economyTuning }))
      .toEqual({ status: 'ready', annualConsumption: { food: 400_000, minerals: 1_000_000, components: 100_000 } });
  });

  it('ordinary and cloud share exact needs, no cloud penalty or tier gate', () => {
    expect(getSettlementConsumption({ settlement: cloudRecord, economyTuning }))
      .toEqual(getSettlementConsumption({ settlement: productionSettlement, economyTuning }));
    expect(getSettlementConsumption({ settlement: underwaterRecord, economyTuning }))
      .toEqual(getSettlementConsumption({ settlement: productionSettlement, economyTuning }));
  });

  it('counts primary and secondary assignees exactly once as total residents', () => {
    expect(getSettlementConsumption({ settlement: secondaryRecord, economyTuning }))
      .toEqual({ status: 'ready', annualConsumption: { food: 600_000, minerals: 1_500_000, components: 150_000 } });
  });

  it.each([0, 1, 2, 7, 1_000_000])('finite fractional needs scale and double with %s residents', population => {
    const first = getPopulationConsumption({ population, economyTuning });
    const doubled = getPopulationConsumption({ population: population * 2, economyTuning });
    expect(first).toEqual({ status: 'ready', annualConsumption: { food: population * 0.4,
      minerals: population, components: population * 0.1 } });
    if (first.status === 'ready') expect(doubled).toEqual({ status: 'ready', annualConsumption: {
      food: first.annualConsumption.food * 2, minerals: first.annualConsumption.minerals * 2,
      components: first.annualConsumption.components * 2 } });
  });

  it('accepts zero rates as explicit supplied tuning, not implicit demand defaults', () => {
    expect(getPopulationConsumption({ population: 100, economyTuning: { ...economyTuning,
      consumptionPerResidentYear: { food: 0, minerals: 0, components: 0 } } }))
      .toEqual({ status: 'ready', annualConsumption: { food: 0, minerals: 0, components: 0 } });
  });

  it('omitted/null tuning gates even an empty population; supplied undefined/invalid rejects', () => {
    expect(getPopulationConsumption({ population: 0 })).toEqual({ status: 'approval_required', reason: 'economy_tuning' });
    expect(getPopulationConsumption({ population: 0, economyTuning: null }))
      .toEqual({ status: 'approval_required', reason: 'economy_tuning' });
    for (const tuning of [undefined, {}]) {
      expect(getPopulationConsumption({ population: 0, economyTuning: tuning }))
        .toEqual({ status: 'rejected', reason: 'invalid_input' });
    }
  });

  it.each([outpostRecord, terminatorRecord])('excludes $kind from ordinary pool consumption', settlement => {
    expect(getSettlementConsumption({ settlement, economyTuning })).toEqual({ status: 'rejected', reason: 'invalid_input' });
  });

  it('rejects output overflow but permits large finite fractional tonnes', () => {
    const tuning = { ...economyTuning, consumptionPerResidentYear: { food: Number.MAX_VALUE, minerals: 0, components: 0 } };
    expect(getPopulationConsumption({ population: 2, economyTuning: tuning }))
      .toEqual({ status: 'rejected', reason: 'arithmetic_overflow' });
    expect(getPopulationConsumption({ population: 1, economyTuning: tuning })).toMatchObject({ status: 'ready' });
  });

  it('does not freeze or mutate supplied records/config; frozen data works too', () => {
    const input = structuredClone({ settlement: secondaryRecord, economyTuning });
    const before = structuredClone(input);
    const first = getSettlementConsumption(input);
    expect(input).toEqual(before);
    expect(Object.isFrozen(input.settlement)).toBe(false);
    expect(getSettlementConsumption(freezeData(input))).toEqual(first);
  });
});

describe('isolated outpost imports', () => {
  it('uses explicit per-resident Food/Components rates and no Minerals', () => {
    expect(getOutpostConsumption({ outpost: outpostRecord, importRates: { food: 0.25, components: 0.125 } }))
      .toEqual({ status: 'ready', annualImports: { food: 1.75, minerals: 0, components: 0.875 } });
  });

  it('missing/null rates gate, including zero residents, without ordinary-rate substitution', () => {
    expect(getOutpostConsumption({ outpost: outpostRecord }))
      .toEqual({ status: 'approval_required', reason: 'outpost_import_tuning' });
    expect(getOutpostConsumption({ outpost: { ...outpostRecord, population: 0 }, importRates: null }))
      .toEqual({ status: 'approval_required', reason: 'outpost_import_tuning' });
  });

  it.each([undefined, {}, { food: 1, components: 1, minerals: 0 }, { food: -1, components: 0 },
    { food: 0, components: Infinity }])('invalid supplied rate data rejects: %j', importRates => {
    expect(getOutpostConsumption({ outpost: outpostRecord, importRates }))
      .toEqual({ status: 'rejected', reason: 'invalid_input' });
  });

  it('uses real outpost identity/timing guard rather than a fabricated population-only shape', () => {
    for (const outpost of [{ population: 7 }, productionSettlement, cloudRecord, terminatorRecord,
      { ...outpostRecord, findings: [{ ...outpostRecord.findings[0], dueYear: 1 },
        ...outpostRecord.findings.slice(1)] }, { ...outpostRecord, siteId: '' }]) {
      expect(getOutpostConsumption({ outpost, importRates: { food: 1, components: 1 } }))
        .toEqual({ status: 'rejected', reason: 'invalid_input' });
    }
  });

  it('explicit zero rates ready; overflow rejects; caller facts remain unchanged', () => {
    const input = freezeData(structuredClone({ outpost: outpostRecord, importRates: { food: 0, components: 0 } }));
    const before = structuredClone(input);
    expect(getOutpostConsumption(input)).toEqual({ status: 'ready', annualImports: { food: 0, minerals: 0, components: 0 } });
    expect(input).toEqual(before);
    expect(getOutpostConsumption({ outpost: outpostRecord, importRates: { food: Number.MAX_VALUE, components: 0 } }))
      .toEqual({ status: 'rejected', reason: 'arithmetic_overflow' });
  });
});