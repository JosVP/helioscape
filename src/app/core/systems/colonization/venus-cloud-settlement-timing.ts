import type { MercuryComponentDelivery, MercuryQueueEntry } from '@app/core/models';

export function getCloudSettlementFabricationYears(buildTimeYears: number, durationMultiplier: number): number {
  return Math.max(1, Math.round(buildTimeYears * durationMultiplier));
}

export function getRemainingFabricationYears(queue: readonly MercuryQueueEntry[]): number {
  return queue.reduce((years, entry) =>
    years + Math.max(0, entry.totalYears - entry.progressYears), 0);
}

/** Fabrication is serial; launched components travel concurrently outside the queue. */
export function getCloudSettlementProjectCompletionYear(
  projectId: string,
  year: number,
  queue: readonly MercuryQueueEntry[],
  deliveries: readonly MercuryComponentDelivery[],
  transitYears: number,
): number | null {
  const lastIndex = queue.map((entry) => entry.projectId).lastIndexOf(projectId);
  let completionYear = lastIndex < 0 ? null
    : year + getRemainingFabricationYears(queue.slice(0, lastIndex + 1)) + transitYears;
  for (const delivery of deliveries) {
    if (delivery.projectId !== projectId || delivery.targetPlanet !== 'venus') continue;
    completionYear = Math.max(completionYear ?? delivery.arrivalYear, delivery.arrivalYear);
  }
  return completionYear;
}