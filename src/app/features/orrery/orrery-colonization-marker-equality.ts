import type { SettlementFocus } from '@app/core/models/colonization-settlement.model';
import type { ColonizationMarkerView } from './orrery-colonization-marker.model';

export function sameMarkers(a: readonly ColonizationMarkerView[],
  b: readonly ColonizationMarkerView[]): boolean {
  return a.length === b.length && a.every((marker, index) => {
    const next = b[index];
    return !!next && marker.planetId === next.planetId &&
      marker.regionId === next.regionId && marker.settlementId === next.settlementId &&
      marker.label === next.label && marker.ariaLabel === next.ariaLabel && marker.kind === next.kind &&
      marker.xPercent === next.xPercent && marker.yPercent === next.yPercent &&
      marker.selected === next.selected && marker.populationScale === next.populationScale &&
      marker.stage === next.stage && marker.projectionOverlay === next.projectionOverlay &&
      marker.sourcePurpose === next.sourcePurpose && marker.sourceNotice === next.sourceNotice &&
      sameFocusIcons(marker.roleIcons, next.roleIcons);
  });
}

function sameFocusIcons(a: readonly SettlementFocus[], b: readonly SettlementFocus[]): boolean {
  return a.length === b.length && a.every((focus, index) => focus === b[index]);
}
