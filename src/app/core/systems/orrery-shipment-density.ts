import type { ActiveOrreryShipmentDot } from '@app/core/models';

export function limitVisibleShipmentDots(dots: readonly ActiveOrreryShipmentDot[],
  gameYear: number): ActiveOrreryShipmentDot[] {
  const visible = new Map<string, number>();
  const sorted = [...dots].sort((left, right) => left.launchedYear - right.launchedYear || left.id.localeCompare(right.id));
  return sorted.filter((dot) => {
    const cap = getRouteCap(dot.kind, gameYear);
    const count = visible.get(dot.routeId) ?? 0;
    if (count >= cap) return false;
    visible.set(dot.routeId, count + 1);
    return true;
  });
}

export function getRouteCap(kind: ActiveOrreryShipmentDot['kind'], gameYear: number): number {
  const eraProgress = Math.max(0, gameYear - 2033);
  if (kind === 'ship') return 1;
  if (kind === 'cargo') return Number.MAX_SAFE_INTEGER;
  if (kind === 'dyson_panel') return 5;
  if (kind === 'processed_ice' || kind === 'icy_asteroid') {
    return Math.min(3, 1 + Math.floor(eraProgress / 150));
  }
  return Math.min(5, 1 + Math.floor(eraProgress / 90));
}
