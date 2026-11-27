import type { ColonizationActionEvaluation, DevelopmentRequest, FoundingRequest,
  InvestmentPreset, ResourceStore, SettlementDevelopmentStage } from '@app/core/models';
import type { CloudSettlementStartRequest } from '@app/core/systems/colonization/venus-cloud-settlement.service';

interface FoundingActionRequest {
  readonly kind: 'founding';
  readonly value: FoundingRequest;
}

interface DevelopmentActionRequest {
  readonly kind: 'development';
  readonly value: DevelopmentRequest;
}

interface CloudFoundingActionRequest {
  readonly kind: 'cloud-founding';
  readonly value: CloudSettlementStartRequest;
}

export type ColonizationPanelActionRequest = FoundingActionRequest | CloudFoundingActionRequest |
  DevelopmentActionRequest;

export interface ColonizationActionQuote {
  readonly isValid: boolean;
  readonly reasonLabel: string | null;
  readonly mercuryCost: Readonly<ResourceStore>;
  readonly durationYears: number | null;
  readonly completionYear: number | null;
  readonly resultPopulation: number;
  readonly resultStage: SettlementDevelopmentStage;
  readonly regionalEvaluation: ColonizationActionEvaluation | null;
}

export interface ColonizationInvestmentView {
  readonly preset: InvestmentPreset;
  readonly quote: ColonizationActionQuote | null;
}
