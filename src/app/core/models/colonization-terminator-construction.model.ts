export interface TerminatorConstructionProjectBase {
  readonly id: string;
  readonly cityId: string;
  readonly name: string;
  readonly routeId: string;
  readonly startedYear: number;
  readonly requiredComponentIds: readonly string[];
  readonly completedComponentIds: readonly string[];
  readonly completedYear: number | null;
}

export interface TerminatorCommissionProject extends TerminatorConstructionProjectBase {
  readonly kind: 'terminator_commission';
}

export interface TerminatorExpansionProject extends TerminatorConstructionProjectBase {
  readonly kind: 'terminator_expansion';
}

export type TerminatorConstructionProject = TerminatorCommissionProject | TerminatorExpansionProject;
