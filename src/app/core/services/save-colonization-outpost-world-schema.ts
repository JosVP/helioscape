import { object, oneOf, record, shape } from './save-validation';
import { isResearchOutpostRecord } from '../models/colonization-site.validation';
import { isResearchOutpostConstructionProject } from '../models/colonization-outpost-construction.validation';

const worldShape = shape({
  planetId: oneOf('jupiter', 'saturn', 'uranus', 'neptune', 'europa', 'enceladus'),
  researchOutposts: record(isResearchOutpostRecord),
  researchOutpostProjects: record(isResearchOutpostConstructionProject),
});

export const outerResearchOutposts = shape({
  jupiter: value => isWorldState(value, 'jupiter'),
  saturn: value => isWorldState(value, 'saturn'),
  uranus: value => isWorldState(value, 'uranus'),
  neptune: value => isWorldState(value, 'neptune'),
  europa: value => isWorldState(value, 'europa'),
  enceladus: value => isWorldState(value, 'enceladus'),
});

function isWorldState(value: unknown, planetId: string): boolean {
  if (!object(value) || !worldShape(value)) return false;
  const state = value as Record<string, unknown>;
  if (state['planetId'] !== planetId) return false;
  const outposts = state['researchOutposts'] as Record<string, unknown>;
  const projects = state['researchOutpostProjects'] as Record<string, unknown>;
  return recordsMatchOwner(outposts, planetId) && recordsMatchOwner(projects, planetId);
}

function recordsMatchOwner(records: Record<string, unknown>, expectedPlanet: string): boolean {
  return Object.entries(records).every(([id, value]) => {
    if (!object(value)) return false;
    const record = value as Record<string, unknown>;
    return record['id'] === id && record['planetId'] === expectedPlanet;
  });
}
