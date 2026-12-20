import type { ColonizationPlanetDefinition } from './colonization.model';

export function validateConnectedGraph(planet: ColonizationPlanetDefinition, errors: string[]): void {
  const first = planet.regions[0];
  if (!first) {
    errors.push(`planet "${planet.planetId}" has no colonization regions`);
    return;
  }
  const reached = new Set<string>();
  const pending = [first.id];
  while (pending.length > 0) {
    const id = pending.pop();
    if (!id || reached.has(id)) continue;
    reached.add(id);
    const region = planet.regions.find((item) => item.id === id);
    region?.neighborRegionIds.forEach((neighbor) => {
      if (!reached.has(neighbor)) pending.push(neighbor);
    });
  }
  if (reached.size !== planet.regions.length) {
    const missing = planet.regions.filter((region) => !reached.has(region.id))
      .map((region) => region.id).join(', ');
    errors.push(`planet "${planet.planetId}" adjacency graph is disconnected: ${missing}`);
  }
}
