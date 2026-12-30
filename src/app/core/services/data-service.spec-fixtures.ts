import type { PlanetData, ResearchNode } from '@app/core/models';

export const fakePlanets: PlanetData[] = [
  {
    id: 'earth', displayName: 'Earth', unlock: { type: 'start_unlocked' },
    initialState: {
      atmospherePressure: 1, temperatureCelsius: 15, terraformingPhase: 0,
      axisSpinSpeed: 1, axisRotationDirection: 'prograde', cloudOpacity: 1,
      cloudRotationSpeed: 0.002, atmosphereColor: '#4488ff', atmosphereDensity: 0.35,
    },
    visual: { baseColor: '#4a6fb3', layerTextures: {}, waterSpotUvs: [], greenSpotUvs: [] },
    phases: [{ displayName: 'Industrial Age', description: '' },
      { displayName: 'Space Age', description: '' }],
  },
  {
    id: 'mars', displayName: 'Mars',
    unlock: { type: 'phase', planetId: 'mercury', phase: 2 },
    initialState: {
      atmospherePressure: 0.006, temperatureCelsius: -60, terraformingPhase: 0,
      axisSpinSpeed: 0.97, axisRotationDirection: 'prograde', cloudOpacity: 0,
      cloudRotationSpeed: 0, atmosphereColor: '#cc6644', atmosphereDensity: 0.05,
    },
    visual: { baseColor: '#c1440e', layerTextures: {}, waterSpotUvs: [], greenSpotUvs: [] },
    phases: [{ displayName: 'Barren', description: '' },
      { displayName: 'Flourishing', description: '' }],
  },
];

function makeOuterPlanet(id: PlanetData['id'], displayName: string): PlanetData {
  return {
    id, displayName, unlock: { type: 'start_unlocked' },
    initialState: {
      atmospherePressure: 1000, temperatureCelsius: -150, terraformingPhase: 0,
      axisSpinSpeed: 1, axisRotationDirection: 'prograde', cloudOpacity: 0,
      cloudRotationSpeed: 0, atmosphereColor: '#88aacc', atmosphereDensity: 0.2,
    },
    visual: { baseColor: '#88aacc', layerTextures: {}, waterSpotUvs: [], greenSpotUvs: [] },
    phases: [{ displayName: 'Outer system', description: '' }],
  };
}

export const fakeOuterPlanets = {
  jupiter: makeOuterPlanet('jupiter', 'Jupiter'),
  saturn: makeOuterPlanet('saturn', 'Saturn'),
  uranus: makeOuterPlanet('uranus', 'Uranus'),
  neptune: makeOuterPlanet('neptune', 'Neptune'),
  pluto: makeOuterPlanet('pluto', 'Pluto'),
};

export const fakeResearchNodes: ResearchNode[] = [
  {
    id: 'earth_launch_mercury_mission', planet: 'earth', displayName: 'Launch Mercury Mission',
    openingAction: true,
    category: 'capability', tier: 1, description: 'We launch the Mercury mission.',
    outcomeSummary: ['Unlocks Mercury.'], unlockCondition: 'Available from the beginning.',
    prerequisites: [], spilloverPrerequisites: [], effects: [],
  },
  {
    id: 'mars_polar_detonation', planet: 'mars', displayName: 'Polar Detonation',
    category: 'reactive', tier: 1,
    description: 'We choose a fast warming path for Mars.',
    outcomeSummary: ['Applies a Mars terraforming choice.'],
    unlockCondition: 'Reach Mars terraforming planning.', prerequisites: [],
    spilloverPrerequisites: [], durationYears: 20,
    effects: [{ type: 'tag_decision', tag: 'architect' }],
  },
  {
    id: 'moon_low_grav_medicine_track', planet: 'moon',
    displayName: 'Low-Gravity Medicine Program', category: 'capability', tier: 1,
    description: 'We study how bones adapt.', outcomeSummary: ['Improves lunar medicine.'],
    unlockCondition: 'Launch the Mercury mission.', requiresMercuryLaunch: true,
    prerequisites: [], spilloverPrerequisites: [],
    durationYears: 30, effects: [], transportUnlockModes: ['fusion'],
  },
];

export const fakeCultureEvents = [{
  id: 'ce_mercury_landing', title: 'First Steps on Mercury',
  narratorText: 'We have touched down.',
  portrait: '/assets/ai/svg/portraits/ce_mercury_landing.svg', choices: [], tags: [],
  trigger: { type: 'tech_completed', techId: 'earth_launch_mercury_mission' },
  priority: false,
}];

export const fakeMilestones = [{
  id: 'type_1', displayName: 'Type I Civilisation', description: 'We draw on our star.',
  conditions: ['dyson_15_percent'], approximateYearRange: 'Year 80-120', effects: [],
}];

export const fakeResources = [{
  id: 'common_ore', displayName: 'Common Ore', description: 'Iron', rarity: 'common',
  baseAccumulationRate: 10, color: '#8A8F98',
}];
