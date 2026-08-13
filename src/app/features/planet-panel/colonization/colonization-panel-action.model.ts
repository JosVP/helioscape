import type { DevelopmentRequest, FoundingRequest } from '@app/core/models';

interface FoundingActionRequest {
  readonly kind: 'founding';
  readonly value: FoundingRequest;
}

interface DevelopmentActionRequest {
  readonly kind: 'development';
  readonly value: DevelopmentRequest;
}

export type ColonizationPanelActionRequest = FoundingActionRequest | DevelopmentActionRequest;
