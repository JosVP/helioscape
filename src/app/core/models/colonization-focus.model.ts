import type { ColonyResource } from './colonization-economy.model';
import type { OrdinarySettlementEnvironment, SettlementFocus } from './colonization-settlement.model';

/** Authored role permissions only; these do not make any site available. */
export interface SettlementFocusDefinition {
  readonly id: SettlementFocus;
  readonly label: string;
  readonly description: string;
  readonly characteristic: 'fertility' | 'minerals' | 'habitability';
  readonly resource: ColonyResource;
  readonly allowedOrdinaryEnvironments: readonly OrdinarySettlementEnvironment[];
  readonly cloudAllowed: boolean;
}