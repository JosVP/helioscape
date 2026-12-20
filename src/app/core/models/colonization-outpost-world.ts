import type {
  ColonizationState, OuterResearchOutpostPlanetId, OuterResearchOutpostWorldState,
  OuterResearchOutpostWorlds, ResearchOutpostPlanetId, ResearchOutpostWorldState,
} from './colonization.model';

export const OUTER_RESEARCH_OUTPOST_PLANETS: readonly OuterResearchOutpostPlanetId[] = [
  'jupiter', 'saturn', 'uranus', 'neptune', 'europa', 'enceladus',
];

export function createInitialOuterResearchOutposts(): OuterResearchOutpostWorlds {
  return {
    jupiter: createEmptyWorld('jupiter'),
    saturn: createEmptyWorld('saturn'),
    uranus: createEmptyWorld('uranus'),
    neptune: createEmptyWorld('neptune'),
    europa: createEmptyWorld('europa'),
    enceladus: createEmptyWorld('enceladus'),
  };
}

export function getResearchOutpostWorldState(
  state: ColonizationState,
  planetId: ResearchOutpostPlanetId,
): ResearchOutpostWorldState {
  return planetId === 'mars' || planetId === 'venus'
    ? state[planetId]
    : state.outerWorldResearchOutposts[planetId];
}

export function getResearchOutpostWorldStates(
  state: ColonizationState,
): readonly ResearchOutpostWorldState[] {
  return [state.mars, state.venus, ...OUTER_RESEARCH_OUTPOST_PLANETS
    .map(planetId => state.outerWorldResearchOutposts[planetId])];
}

export function isResearchOutpostIdentityReserved(state: ColonizationState, id: string): boolean {
  return getResearchOutpostWorldStates(state).some(world =>
    Object.hasOwn(world.researchOutposts, id) || Object.hasOwn(world.researchOutpostProjects, id)
    || Object.values(world.researchOutpostProjects).some(project => project.outpostId === id));
}

export function updateResearchOutpostWorldState(
  state: ColonizationState,
  planetId: ResearchOutpostPlanetId,
  world: ResearchOutpostWorldState,
): ColonizationState {
  if (world.planetId !== planetId) throw new Error('Research outpost world identity mismatch');
  if (planetId === 'mars' || planetId === 'venus') {
    return { ...state, [planetId]: { ...state[planetId],
      researchOutposts: world.researchOutposts,
      researchOutpostProjects: world.researchOutpostProjects,
    } };
  }
  const outerWorld: OuterResearchOutpostWorldState = {
    planetId,
    researchOutposts: world.researchOutposts,
    researchOutpostProjects: world.researchOutpostProjects,
  };
  return { ...state, outerWorldResearchOutposts: {
    ...state.outerWorldResearchOutposts, [planetId]: outerWorld,
  } };
}

export function isResearchOutpostPlanetId(value: string): value is ResearchOutpostPlanetId {
  return value === 'mars' || value === 'venus' || value === 'jupiter' || value === 'saturn'
    || value === 'uranus' || value === 'neptune' || value === 'europa' || value === 'enceladus';
}

export function isOuterResearchOutpostPlanetId(value: string | null): value is OuterResearchOutpostPlanetId {
  return value === 'jupiter' || value === 'saturn' || value === 'uranus' || value === 'neptune'
    || value === 'europa' || value === 'enceladus';
}

function createEmptyWorld(planetId: OuterResearchOutpostPlanetId): OuterResearchOutpostWorldState {
  return { planetId, researchOutposts: {}, researchOutpostProjects: {} };
}
