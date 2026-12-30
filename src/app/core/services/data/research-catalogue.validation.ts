import type { ResearchEffect, ResearchNode } from '@app/core/models';
import {
  isTimedResearchNode, RESEARCH_MILESTONE_IDS, RESEARCH_WORLD_FACT_IDS,
} from '@app/core/models/research-track.model';
import { MERCURY_OPENING_MISSION_ID } from '@app/core/models/mercury-opening.model';
import type { GameDataSnapshot } from './game-data-loader';
import { validateResearchLayout } from './research-layout.validation';

type ResearchCatalogueData = Pick<GameDataSnapshot,
  'researchNodes' | 'researchArcs' | 'researchLayout' | 'cultureEvents' | 'terraforming'>;

export function validateResearchCatalogue(data: ResearchCatalogueData): void {
  const { researchNodes, researchArcs, researchLayout } = data;
  const nodes = new Map(researchNodes.map(node => [node.id, node]));
  const arcs = new Map(researchArcs.map(arc => [arc.id, arc]));
  const eventIds = new Set(data.cultureEvents.map(event => event.id));
  unique(researchNodes.map(node => node.id), 'research IDs');
  unique(researchArcs.map(arc => arc.id), 'arc IDs');

  const visited = new Set<string>();
  const visiting = new Set<string>();
  function visit(node: ResearchNode): void {
    if (visiting.has(node.id)) invalid(`cyclic prerequisites at ${node.id}`);
    if (visited.has(node.id)) return;
    visiting.add(node.id);
    const dependencies = [...node.prerequisites, ...node.spilloverPrerequisites, ...node.anyOfPrerequisites ?? []];
    unique(dependencies, `prerequisites on ${node.id}`);
    if (node.anyOfPrerequisites?.length === 0) invalid(`empty any-of prerequisites on ${node.id}`);
    for (const id of dependencies) {
      const prerequisite = nodes.get(id);
      if (id === node.id || !isTimedResearchNode(prerequisite)) invalid(`invalid prerequisite ${id} on ${node.id}`);
      visit(prerequisite);
    }
    unique(node.requiredWorldFacts ?? [], `world facts on ${node.id}`);
    for (const id of node.requiredWorldFacts ?? []) {
      if (!RESEARCH_WORLD_FACT_IDS.includes(id) ||
          RESEARCH_MILESTONE_IDS.some(milestone => milestone === id) && !nodes.get(id)?.automaticMilestone) {
        invalid(`invalid world fact ${id} on ${node.id}`);
      }
    }
    visiting.delete(node.id);
    visited.add(node.id);
  }

  for (const node of researchNodes) {
    if (node.earthOutcome !== undefined) {
      const outcome = node.earthOutcome;
      if (!outcome || node.planet !== 'earth' || !isTimedResearchNode(node)
        || typeof outcome.title !== 'string' || !outcome.title.trim()
        || typeof outcome.description !== 'string' || !outcome.description.trim()
        || typeof outcome.imagePath !== 'string' || !outcome.imagePath.startsWith('/assets/')) {
        invalid(`invalid Earth outcome on ${node.id}`);
      }
    }
    if (!!node.automaticMilestone !== RESEARCH_MILESTONE_IDS.some(id => id === node.id) ||
        !!node.openingAction !== (node.id === MERCURY_OPENING_MISSION_ID)) {
      invalid(`invalid kind on ${node.id}`);
    }
    if (isTimedResearchNode(node)) {
      if (!Number.isSafeInteger(node.durationYears) || node.durationYears <= 0) invalid(`invalid duration on ${node.id}`);
      const coverage = node.requiredDysonCoveragePercent;
      if (coverage !== undefined && (!Number.isFinite(coverage) || coverage <= 0 || coverage > 100)) {
        invalid(`invalid Dyson coverage requirement on ${node.id}`);
      }
    } else if (node.durationYears !== undefined || node.effects.length > 0 || node.prerequisites.length > 0 ||
        node.spilloverPrerequisites.length > 0 || node.anyOfPrerequisites || node.requiredWorldFacts ||
        node.requiredDysonCoveragePercent !== undefined) {
      invalid(`non-timed entry has research requirements or effects: ${node.id}`);
    }
    visit(node);
    unique(node.arcIds ?? [], `arc references on ${node.id}`);
    for (const id of node.arcIds ?? []) {
      if (!arcs.get(id)?.nodeIds.includes(node.id)) invalid(`invalid arc ${id} on ${node.id}`);
    }
    for (const transfer of node.transfersFrom ?? []) {
      if (transfer.fromNodeId === node.id || !isTimedResearchNode(nodes.get(transfer.fromNodeId))) {
        invalid(`invalid transfer source ${transfer.fromNodeId} on ${node.id}`);
      }
    }
    validateEffects(node.effects, node.id, nodes, eventIds, data.terraforming);
  }

  validateResearchLayout(researchLayout, nodes);

  for (const arc of researchArcs) {
    if (arc.recordSource !== undefined && (arc.recordSource !== 'outposts' || arc.progressMode !== 'ongoing' ||
        arc.nodeIds.length > 0 || arc.knownFindings.length > 0 || (arc.unlockNodeIds?.length ?? 0) > 0 ||
        arc.totalFindings !== undefined)) {
      invalid(`invalid ongoing record source on ${arc.id}`);
    }
    unique(arc.nodeIds, `nodes in ${arc.id}`);
    unique(arc.unlockNodeIds ?? [], `unlock nodes in ${arc.id}`);
    unique(arc.knownFindings.map(finding => finding.id), `findings in ${arc.id}`);
    for (const id of arc.nodeIds) {
      const node = nodes.get(id);
      if (!node || node.openingAction || !node.arcIds?.includes(arc.id)) invalid(`invalid node ${id} in ${arc.id}`);
    }
    for (const id of arc.unlockNodeIds ?? []) {
      if (!arc.nodeIds.includes(id)) invalid(`invalid unlock node ${id} in ${arc.id}`);
    }
    for (const finding of arc.knownFindings) {
      const source = nodes.get(finding.requirement.slice('node:'.length));
      if (!finding.requirement.startsWith('node:') || !source || !arc.nodeIds.includes(source.id) ||
          finding.eventId && (!eventIds.has(finding.eventId) || source.automaticMilestone)) {
        invalid(`invalid source for ${arc.id}/${finding.id}`);
      }
    }
  }
}

function validateEffects(effects: readonly ResearchEffect[], source: string, nodes: ReadonlyMap<string, ResearchNode>,
  eventIds: ReadonlySet<string>, terraforming: ResearchCatalogueData['terraforming'], inFork = false): void {
  if (effects.filter(effect => effect.type === 'present_fork').length > 1) invalid(`multiple forks on ${source}`);
  for (const effect of effects) {
    switch (effect.type) {
      case 'unlock_tech':
      case 'spillover_unlock': {
        const target = nodes.get(effect.type === 'unlock_tech' ? effect.target : effect.targetTech);
        if (!isTimedResearchNode(target) || target.id === source ||
            effect.type === 'spillover_unlock' && target.planet !== effect.targetPlanet) invalid(`invalid unlock on ${source}`);
        break;
      }
      case 'emit_event':
        if (!eventIds.has(effect.eventId)) invalid(`missing event ${effect.eventId} on ${source}`);
        break;
      case 'apply_terraforming_choice': {
        const planet = Object.values(terraforming.planets).find(item => item.planetId === effect.planet);
        if (![planet?.openingDecision, ...planet?.phases ?? []].some(phase =>
          phase?.choices.some(choice => choice.id === effect.choiceId))) invalid(`missing choice ${effect.choiceId} on ${source}`);
        break;
      }
      case 'present_fork':
        if (inFork || !effect.forkId || effect.choices.length < 2) invalid(`invalid fork on ${source}`);
        unique(effect.choices.map(choice => choice.id), `choices on ${source}`);
        for (const choice of effect.choices) validateEffects(choice.effects, source, nodes, eventIds, terraforming, true);
        break;
      case 'complete_terminator_propulsion_research':
        if (source !== 'venus_robust_terminator_propulsion') invalid(`invalid propulsion effect on ${source}`);
        break;
      case 'apply_colonist_bonus':
      case 'tag_decision':
      case 'set_flag':
        break;
      default:
        invalid(`unsupported effect on ${source}`);
    }
  }
}

function unique(ids: readonly string[], label: string): void {
  if (ids.some(id => !id.trim()) || new Set(ids).size !== ids.length) invalid(`empty or duplicate ${label}`);
}

function invalid(reason: string): never {
  throw new Error(`Invalid research catalogue: ${reason}`);
}
