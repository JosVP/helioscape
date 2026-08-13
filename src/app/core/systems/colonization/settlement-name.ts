import type {
  ColonizationIdentityTuning, SettlementNameValidation,
} from '@app/core/models';

const ALLOWED_NAME = /^[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N} .'’-]*$/u;

export function normalizeSettlementName(value: string): string {
  return value.normalize('NFKC').trim().replace(/\s+/g, ' ');
}

export function validateSettlementName(value: string, tuning: ColonizationIdentityTuning,
  existingNames: readonly string[] = []): SettlementNameValidation {
  const normalizedName = normalizeSettlementName(value);
  if (normalizedName.length < tuning.minimumNameLength) {
    return invalid(normalizedName, `Use at least ${tuning.minimumNameLength} characters.`);
  }
  if (normalizedName.length > tuning.maximumNameLength) {
    return invalid(normalizedName, `Use no more than ${tuning.maximumNameLength} characters.`);
  }
  if (!ALLOWED_NAME.test(normalizedName)) {
    return invalid(normalizedName, 'Use letters, numbers, spaces, periods, apostrophes, or hyphens.');
  }
  const comparison = normalizedName.toLocaleLowerCase();
  if (existingNames.some((name) => normalizeSettlementName(name).toLocaleLowerCase() === comparison)) {
    return invalid(normalizedName, 'Choose a name not already used on this planet.');
  }
  return { isValid: true, normalizedName, reason: null };
}

function invalid(normalizedName: string, reason: string): SettlementNameValidation {
  return { isValid: false, normalizedName, reason };
}
