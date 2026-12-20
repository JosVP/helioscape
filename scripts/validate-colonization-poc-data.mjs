import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const publicDataRoot = resolve(repositoryRoot, 'public/data');
const geographyRoot = resolve(publicDataRoot, 'ai/colonization');
const requiredPlanets = ['mars', 'venus'];

function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error(`Invalid JSON in "${path}": ${error.message}`);
    }
    throw error;
  }
}

function isRecord(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function validatePocGeography() {
  for (const planetId of requiredPlanets) {
    const pocPath = resolve(geographyRoot, 'poc-geography', `${planetId}.json`);
    const pocMap = readJson(pocPath);
    if (!isRecord(pocMap) || pocMap.purpose !== 'poc' || pocMap.planetId !== planetId) {
      throw new Error(`AI POC geography for ${planetId} must declare matching purpose and planetId.`);
    }

    const mockPath = resolve(geographyRoot, 'mock-geography', `${planetId}.json`);
    const mockManifest = readJson(mockPath);
    if (!isRecord(mockManifest) || mockManifest.purpose !== 'mock'
      || mockManifest.planetId !== planetId || !Array.isArray(mockManifest.files)
      || mockManifest.files.length === 0) {
      throw new Error(`AI mock geography manifest for ${planetId} is invalid.`);
    }

    for (const assetPath of mockManifest.files) {
      const filePath = typeof assetPath === 'string'
        ? resolve(publicDataRoot, assetPath.replace(/^\/data\//, ''))
        : '';
      if (!filePath.startsWith(`${resolve(geographyRoot, 'mock-geography', planetId)}${sep}`)
        || !existsSync(filePath)) {
        throw new Error(`AI mock geography region file is missing or outside its catalog: ${assetPath}`);
      }
      readJson(filePath);
    }

    validateRegionFiles(planetId);
  }

  const contracts = readJson(resolve(publicDataRoot, 'colonization/contracts.json'));
  const cloudSites = readJson(resolve(geographyRoot, 'cloud-sites.json'));
  if (!isRecord(contracts) || contracts.cloudSites !== '/data/ai/colonization/cloud-sites.json'
    || !Array.isArray(cloudSites) || cloudSites.length === 0) {
    throw new Error('Prepared Venus cloud-site data must remain explicitly located in the AI data folder.');
  }
  const siteIds = new Set(cloudSites.map(site => isRecord(site) && isRecord(site.definition)
    ? site.definition.id : null));
  if (siteIds.size !== cloudSites.length || siteIds.has(null) || cloudSites.some(site =>
    !isRecord(site) || !isRecord(site.definition) || !Array.isArray(site.neighborSiteIds)
      || site.neighborSiteIds.some(id => !siteIds.has(id) || id === site.definition.id)
      || new Set(site.neighborSiteIds).size !== site.neighborSiteIds.length
      || site.neighborSiteIds.some(id => !cloudSites.some(neighbor => isRecord(neighbor)
        && isRecord(neighbor.definition) && neighbor.definition.id === id
        && Array.isArray(neighbor.neighborSiteIds) && neighbor.neighborSiteIds.includes(site.definition.id))))) {
    throw new Error('Prepared Venus cloud-site adjacency must be complete, unique and symmetric.');
  }
}

function validateRegionFiles(planetId) {
  const manifestPath = resolve(publicDataRoot, 'colonization', `${planetId}-regions.json`);
  const manifest = readJson(manifestPath);
  if (!isRecord(manifest) || Object.keys(manifest).length !== 1
    || !Array.isArray(manifest.files) || manifest.files.length === 0) {
    throw new Error(`Colonization region manifest for ${planetId} is invalid.`);
  }

  for (const assetPath of manifest.files) {
    if (typeof assetPath !== 'string') {
      throw new Error(`Colonization region manifest for ${planetId} contains an invalid path.`);
    }
    const authoredPrefix = `/data/colonization/${planetId}-regions/`;
    const aiPrefix = `/data/ai/colonization/${planetId}-regions/`;
    const prefix = assetPath.startsWith(authoredPrefix) ? authoredPrefix
      : assetPath.startsWith(aiPrefix) ? aiPrefix : '';
    const fileName = prefix ? assetPath.slice(prefix.length) : '';
    const filePath = resolve(publicDataRoot, assetPath.replace(/^\/data\//, ''));
    const allowedRoot = prefix === aiPrefix
      ? resolve(geographyRoot, `${planetId}-regions`)
      : resolve(publicDataRoot, 'colonization', `${planetId}-regions`);
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*\.json$/.test(fileName)
      || !filePath.startsWith(`${allowedRoot}${sep}`) || !existsSync(filePath)) {
      throw new Error(`Colonization region file is missing or outside its catalog: ${assetPath}`);
    }
    const group = readJson(filePath);
    if (!Array.isArray(group) || group.length === 0) {
      throw new Error(`Colonization region file must contain a nonempty array: ${assetPath}`);
    }
  }
}

try {
  validatePocGeography();
  console.warn('Build uses AI/POC colonization geography from public/data/ai/colonization; replace before release.');
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
