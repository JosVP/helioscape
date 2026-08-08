export type LogisticsSectionId = 'orbital' | 'surface';

export interface LogisticsItemStatus {
  readonly id: string;
  readonly displayName: string;
  readonly operational: boolean;
  readonly statusLabel: string;
}

export interface LogisticsSectionStatus {
  readonly id: LogisticsSectionId;
  readonly displayName: string;
  readonly items: readonly LogisticsItemStatus[];
}

export interface PlanetLogisticsStatus {
  readonly planetId: string;
  readonly sections: readonly LogisticsSectionStatus[];
}
