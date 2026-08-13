import type { EventSign, ResponseTier, TerraformingCost } from './terraforming-common.model';

export interface EventResponseOption {
  id: string;
  tier: ResponseTier;
  label: string;
  cost?: TerraformingCost;
  timelineExtensionPercent?: number;
  dysonCostOngoing?: number;
  stateEffect?: Record<string, unknown>;
  availableForFirstYears?: number;
  description: string;
}

export interface TerraformingPhaseEvent {
  id: string;
  name: string;
  description: string;
  sign: EventSign;
  applicableChoiceIds: string[];
  triggerWeight: number;
  triggerWindowFraction: number;
  triggerMode?: 'weighted' | 'guaranteed';
  deadlineYears: number;
  responseOptions: EventResponseOption[];
  ignoredEffect: { extensionPercent: number; description: string };
  cultureEventId?: string;
}
