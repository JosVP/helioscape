import { describe, expect, it } from 'vitest';
import layoutJson from '../../../../public/data/research-layout.json';
import nodesJson from '../../../../public/data/research-tracks.json';
import type { ResearchLayoutData, ResearchNode, TimedResearchNode } from '@app/core/models';
import { evaluateResearchGates } from '@app/core/systems/tech-unlock.rules';
import { prerequisitesFor } from './research-hub-details.presenter';
import { buildResearchMapNodes } from './research-hub-presenter';
import type { ResearchMapNode, ResearchNodeEntry } from './research-hub-view.model';
import { buildResearchMapLines, relatedResearchNodes } from './research-map-links';

const NODES = nodesJson as ResearchNode[];
const LAYOUT = layoutJson as ResearchLayoutData;

describe('research constellation links', () => {
  it('connects actual dependencies across clusters without inventing world endpoints or future projects', () => {
    const entries = new Map<string, ResearchNodeEntry>(NODES.map(node => [node.id, { node, visibility: 'locked' }]));
    const nodes = buildResearchMapNodes(LAYOUT, entries);
    const lines = buildResearchMapLines(nodes);
    const sourceClusters = new Map(nodes.map(node => [node.entry.node.id, node.clusterId]));

    expect(sourceClusters.get('earth_fusion_science')).not.toBe(sourceClusters.get('atomic_sorting'));
    expect(lines).toEqual(expect.arrayContaining([
      expect.objectContaining({ kind: 'prerequisite', fromNodeId: 'earth_fusion_science', toNodeId: 'atomic_sorting' }),
      expect.objectContaining({ kind: 'prerequisite', fromNodeId: 'atomic_sorting', toNodeId: 'circular_earth' }),
      expect.objectContaining({ kind: 'prerequisite', fromNodeId: 'molecular_fabrication', toNodeId: 'food_synthesis' }),
      expect.objectContaining({ kind: 'prerequisite', fromNodeId: 'earth_automated_food_systems', toNodeId: 'food_synthesis' }),
      expect.objectContaining({ kind: 'world', fromNodeId: 'mars_soil_restored', toNodeId: 'earth_soil_restoration' }),
    ]));
    expect(lines.some(line => line.fromNodeId === 'earth_fusion_drives' && line.toNodeId === 'molecular_fabrication')).toBe(false);
    expect(lines.filter(line => line.toNodeId === 'overdrive').map(line => line.fromNodeId))
      .toEqual(['earth_launch_mercury_mission']);
    expect(lines.some(line => line.toNodeId === 'venus_robust_terminator_propulsion')).toBe(false);
    expect(relatedResearchNodes(lines, 'atomic_sorting')).toEqual(new Map([
      ['earth_fusion_science', 'prerequisite'], ['circular_earth', 'downstream'],
      ['molecular_fabrication', 'downstream'], ['atomic_sorting', 'selected'],
    ]));
  });

  it('groups either-or knowledge once, and never shows a second influence line for the same prerequisite', () => {
    const make = (id: string, extras: Partial<TimedResearchNode> = {}): TimedResearchNode => ({
      id, planet: 'earth', displayName: id, tier: 1, category: 'capability', durationYears: 2,
      description: '', outcomeSummary: [], unlockCondition: '', prerequisites: [], spilloverPrerequisites: [],
      effects: [], ...extras,
    });
    const influence = { effect: 'time_reduction' as const, reason: 'Related tools', description: 'Old copy' };
    const node = make('project', {
      anyOfPrerequisites: ['a', 'b'],
      transfersFrom: [{ ...influence, fromNodeId: 'a' }, { ...influence, fromNodeId: 'c' }],
    });
    const variants = [make('a'), make('b'), make('c'), node];
    const mapNodes: ResearchMapNode[] = variants.map((item, index) => ({
      entry: { node: item, visibility: 'locked' }, x: index * 120, y: 0, clusterId: 'science', isKeystone: false,
    }));

    expect(buildResearchMapLines(mapNodes).map(line => [line.fromNodeId, line.kind])).toEqual([
      ['a', 'alternative'], ['b', 'alternative'], ['c', 'influence'],
    ]);
    const dossier = prerequisitesFor(node, new Map(variants.map(item => [item.id, item])),
      evaluateResearchGates(node, { completedTechs: ['b'] }));
    expect(dossier).toMatchObject([{ kind: 'alternative', met: true, links: [{ id: 'a' }, { id: 'b' }] }]);
  });
});
