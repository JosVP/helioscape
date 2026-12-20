export function supportCohortsMatchSettlements(
  cohorts: readonly Record<string, unknown>[],
  residents: Record<string, unknown>,
): boolean {
  const ids = new Set<string>();
  const supportBySettlement = new Map<string, number>();
  return cohorts.every(cohort => {
    const id = cohort['id'];
    const settlementId = cohort['settlementId'];
    const residentCount = cohort['residentCount'];
    if (typeof id !== 'string' || ids.has(id) || typeof settlementId !== 'string' ||
        !Object.hasOwn(residents, settlementId) || !isArrivalYear(cohort['arrivalYear']) ||
        !Number.isSafeInteger(residentCount) || typeof residentCount !== 'number' || residentCount <= 0) {
      return false;
    }
    const resident = residents[settlementId];
    if (typeof resident !== 'object' || resident === null || !('population' in resident)) return false;
    const population = resident.population;
    if (typeof population !== 'number') return false;
    const supportedTotal = (supportBySettlement.get(settlementId) ?? 0) + residentCount;
    if (!Number.isSafeInteger(supportedTotal) || supportedTotal > population) return false;
    ids.add(id);
    supportBySettlement.set(settlementId, supportedTotal);
    return true;
  });
}

function isArrivalYear(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
    && Math.ceil(value) < Number.MAX_SAFE_INTEGER;
}
