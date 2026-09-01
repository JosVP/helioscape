import type { BioComposerPlanetConfig } from './bio-phase.model';
import type { ResearchEffect } from './research-track.model';

export interface KardashevMilestone {
  id: string;
  displayName: string;
  description: string;
  conditions: string[];
  approximateYearRange: string;
  effects: ResearchEffect[];
}

export interface ResourceData {
  id: string;
  displayName: string;
  description: string;
  rarity: string;
  baseAccumulationRate: number;
  color: string;
}

export interface BioPhaseDef {
  id: string;
  displayName: string;
  nominalDurationYears: number;
  actions: string[];
  requiresComponents: string[];
  componentExplanations?: Readonly<Record<string, string>>;
  requiresRequest?: string;
  canStartAtPreviousPercent?: number;
  spilloverTech?: string;
  completeCeId: string;
  vegetationCoverageTargetPercent?: number;
}

export interface BioPhasesJson {
  [planetId: string]: BioPhaseDef[] | Record<string, BioComposerPlanetConfig>;
  composerConfig: Record<string, BioComposerPlanetConfig>;
}
