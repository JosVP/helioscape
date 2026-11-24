import type { SettlementFocusDefinition } from './colonization-focus.model';
import type { OrdinarySettlementEnvironment } from './colonization-settlement.model';
import { hasContractKeys, isContractArray, isContractId, isContractObject } from './colonization-contract-validation';
import { isSettlementFocus } from './colonization-settlement.validation';

export function isSettlementFocusDefinition(value: unknown): value is SettlementFocusDefinition {
  if (!isContractObject(value) || !hasContractKeys(value, ['id', 'label', 'description',
    'characteristic', 'resource', 'allowedOrdinaryEnvironments', 'cloudAllowed'])
    || !isSettlementFocus(value['id']) || !isContractId(value['label'])
    || !isContractId(value['description'])) return false;
  const id = value['id'];
  const characteristic = id === 'agriculture' ? 'fertility' : id === 'mining' ? 'minerals' : 'habitability';
  const resource = id === 'agriculture' ? 'food' : id === 'mining' ? 'minerals' : 'components';
  const environments = value['allowedOrdinaryEnvironments'];
  const expected = id === 'mining' ? ['surface', 'coastal'] : ['surface', 'coastal', 'underwater'];
  return value['characteristic'] === characteristic && value['resource'] === resource
    && value['cloudAllowed'] === (id !== 'mining') && isContractArray(environments)
    && environments.length === expected.length && new Set(environments).size === environments.length
    && environments.every(environment => typeof environment === 'string' && expected.includes(environment));
}

export function isSettlementFocusDefinitions(value: unknown): value is readonly SettlementFocusDefinition[] {
  return isContractArray(value) && value.length === 3 && value.every(isSettlementFocusDefinition)
    && new Set(value.map(focus => focus.id)).size === 3;
}

/** Domain permission, not availability: Mars remains surface-only regardless of shared role permissions. */
export function isSettlementFocusPermitted(
  focus: SettlementFocusDefinition, planetId: 'mars' | 'venus',
  environment: OrdinarySettlementEnvironment | 'cloud',
): boolean {
  if (planetId === 'mars' && environment !== 'surface') return false;
  return environment === 'cloud' ? focus.cloudAllowed : focus.allowedOrdinaryEnvironments.includes(environment);
}