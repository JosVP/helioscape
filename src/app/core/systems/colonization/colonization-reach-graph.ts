import type { ReachRegionIdentity, RegionGraphReport, RegionHop,
  RegionReachGraph } from '../../models/colonization-reach.model';
import { isContractId } from '../../models/colonization-contract-validation';

/** Fail malformed authored edges; disconnected components are an authoring report. */
export function validateRegionReachGraph(graph: RegionReachGraph): RegionGraphReport {
  if (!isContractId(graph.planetId)) throw new Error('Reach graph requires a planet ID');
  const regions = new Map<string, ReachRegionIdentity>();
  for (const region of graph.regions) {
    if (!isContractId(region.id) || region.planetId !== graph.planetId || regions.has(region.id)) {
      throw new Error(`Invalid or duplicate reach region: ${region.id}`);
    }
    regions.set(region.id, region);
  }
  for (const region of graph.regions) {
    const seen = new Set<string>();
    for (const neighborId of region.neighborRegionIds) {
      const neighbor = regions.get(neighborId);
      if (!neighbor || neighborId === region.id || seen.has(neighborId)
        || !neighbor.neighborRegionIds.includes(region.id)) {
        throw new Error(`Invalid authored reach edge: ${region.id} -> ${neighborId}`);
      }
      seen.add(neighborId);
    }
  }
  const unseen = new Set([...regions.keys()].sort());
  const components: (readonly string[])[] = [];
  for (const id of [...unseen]) {
    if (!unseen.has(id)) continue;
    const component = collectRegionHops(graph, [id], graph.regions.length)
      .map((entry) => entry.regionId);
    component.forEach((member) => unseen.delete(member));
    components.push(Object.freeze(component));
  }
  return Object.freeze({ components: Object.freeze(components),
    disconnected: components.length > 1 });
}

/** Selection/inspection never filters on settlement facts or eligibility. */
export function getAllReachRegions(graph: RegionReachGraph): readonly ReachRegionIdentity[] {
  validateRegionReachGraph(graph);
  return Object.freeze(graph.regions.map((region) => Object.freeze({ ...region,
    neighborRegionIds: Object.freeze([...region.neighborRegionIds]) })));
}

/** Includes anchors at zero hops; empty intermediate regions remain traversable. */
export function getBoundedRegionHops(graph: RegionReachGraph,
  anchorRegionIds: readonly string[], maximumHops: number): readonly RegionHop[] {
  validateRegionReachGraph(graph);
  return collectRegionHops(graph, anchorRegionIds, maximumHops);
}

/** Internal validated-graph traversal shared by graph reports and eligibility. */
export function collectRegionHops(graph: RegionReachGraph,
  anchorRegionIds: readonly string[], maximumHops: number): readonly RegionHop[] {
  if (!Number.isSafeInteger(maximumHops) || maximumHops < 0) {
    throw new Error('Reach hop bound must be a nonnegative safe integer');
  }
  const regions = new Map(graph.regions.map((region) => [region.id, region]));
  const visited = new Map<string, number>();
  const queue: RegionHop[] = [];
  for (const regionId of anchorRegionIds) {
    if (!regions.has(regionId)) throw new Error(`Unknown reach anchor: ${regionId}`);
    if (visited.has(regionId)) continue;
    visited.set(regionId, 0);
    queue.push({ regionId, hops: 0 });
  }
  for (let index = 0; index < queue.length; index += 1) {
    const entry = queue[index];
    if (entry.hops >= maximumHops) continue;
    for (const regionId of regions.get(entry.regionId)?.neighborRegionIds ?? []) {
      if (visited.has(regionId)) continue;
      const hops = entry.hops + 1;
      visited.set(regionId, hops);
      queue.push({ regionId, hops });
    }
  }
  return Object.freeze(queue.sort((left, right) => left.regionId.localeCompare(right.regionId))
    .map((entry) => Object.freeze(entry)));
}