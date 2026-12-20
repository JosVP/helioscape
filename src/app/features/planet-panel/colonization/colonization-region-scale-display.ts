import type { OrdinaryPopulationCapacityResult } from '@app/core/models/colonization-population-capacity.model';
import type { PreparedRegionScaleRead } from '@app/core/models/colonization-region-scale.model';
import type { RegionSizeCategory, RegionSizeUnavailableReason } from '@app/core/models/colonization-region-size.model';
import type { PopulationPreparationGate } from '@app/core/models/colonization-tier.model';

export interface PreparedRegionScaleDisplay {
  readonly regionSizeLabel: string;
  readonly currentLabel: string;
  readonly forecastLabel: string | null;
  readonly authorityNotice: string | null;
}

const categories: Readonly<Record<RegionSizeCategory, string>> = {
  small: 'Small', medium: 'Medium', large: 'Large',
};
const sizeReasons: Readonly<Record<RegionSizeUnavailableReason, string>> = {
  'missing-geometry': 'region geometry is missing',
  'incomplete-group': 'the normalization group is incomplete',
  'absent-authority': 'authoritative region geography is absent',
  'invalid-geometry': 'region geometry is invalid',
  'invalid-area': 'region area is invalid',
  'unsupported-precision': 'region area precision is unsupported',
  'invalid-tuning': 'region-size tuning is invalid',
};
const capacityReasons: Readonly<Record<PopulationPreparationGate['reason'], string>> = {
  population_tuning: 'population tuning requires approval',
  economy_tuning: 'economy tuning requires approval',
  cloud_development: 'cloud development requires approval',
  natural_growth_tuning: 'natural growth tuning requires approval',
  region_size: 'region size is unavailable',
  invalid_input: 'supplied scale facts or region identity are invalid or missing',
  arithmetic_overflow: 'capacity exceeds supported whole-resident range',
  arithmetic_precision: 'capacity precision is unsupported',
};

function capacityLabel(
  label: string, capacity: OrdinaryPopulationCapacityResult, sizeReason: string | null,
): string {
  if (capacity.status === 'ready') {
    return `${label}: approximately ${Math.floor(capacity.softCapacity).toLocaleString()} residents`;
  }
  return `${label} unavailable: ${sizeReason ?? capacityReasons[capacity.reason]}.`;
}

/** Presentation only: capacity and geographic category stay owned by the pure core read. */
export function getPreparedRegionScaleDisplay(read: PreparedRegionScaleRead): PreparedRegionScaleDisplay {
  const size = read.regionSize?.read;
  const sizeReason = size?.status === 'unavailable' ? sizeReasons[size.reason] : null;
  return {
    regionSizeLabel: size?.status === 'ready' ? `Region size: ${categories[size.category]}`
      : `Region size unavailable: ${sizeReason ?? 'supplied scale facts or region identity are invalid or missing'}.`,
    currentLabel: capacityLabel('Estimated settlement scale', read.current, sizeReason),
    forecastLabel: read.forecast === null ? null
      : capacityLabel('Projected estimated settlement scale', read.forecast, sizeReason),
    authorityNotice: read.regionSize?.purpose === 'sample'
      ? 'Preparation sample—not live founding authority.'
      : read.regionSize?.purpose === 'mock'
        ? 'POC geography estimate—not production-authoritative; replace before release.' : null,
  };
}