import type {
  InvestmentPresetId, OrdinarySettlementEnvironment, SettlementFocus,
} from '@app/core/models';
import type { PreparedSettlerTarget } from '@app/core/models/colonization-settler.model';

export function buildTerminatorRelocationTarget(input: {
  readonly destinationKind: 'existing_settlement' | 'ordinary_founding';
  readonly settlementId: string;
  readonly regionId: string | null;
  readonly environment: OrdinarySettlementEnvironment | null;
  readonly eligibleEnvironments: readonly OrdinarySettlementEnvironment[];
  readonly focus: SettlementFocus | null;
  readonly permittedFocuses: readonly SettlementFocus[];
  readonly preset: InvestmentPresetId | null;
  readonly name: string;
  readonly draftId: string;
  readonly sequence: number;
}): PreparedSettlerTarget | null {
  if (input.destinationKind === 'existing_settlement') {
    return input.settlementId
      ? { kind: 'existing_settlement', planetId: 'venus', settlementId: input.settlementId } : null;
  }
  const { regionId, environment, focus, preset } = input;
  if (!regionId || !environment || !focus || !preset || !input.name.trim()
    || !input.eligibleEnvironments.includes(environment)
    || !input.permittedFocuses.includes(focus)) return null;
  return {
    kind: 'ordinary_founding', planetId: 'venus',
    projectId: `${input.draftId}:${input.sequence}:project`,
    settlementId: `${input.draftId}:${input.sequence}:settlement`,
    settlementName: input.name.trim(), regionId, environment,
    primaryFocus: focus, investmentPresetId: preset,
  };
}
