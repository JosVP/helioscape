import type { OrdinarySettlementEnvironment } from './colonization-settlement.model';
import type { PocVenusLandingPath, PocVenusLandingPhase, PocVenusLandingSite }
  from './colonization-poc-venus-landing.model';
import { hasContractKeys, isContractId, isContractObject } from './colonization-contract-validation';

export function parsePocVenusLandingSites(value: unknown,
  regionIds: ReadonlySet<string>): readonly PocVenusLandingSite[] {
  if (!Array.isArray(value) || value.length === 0) throw new TypeError('Invalid POC Venus landing sites');
  const ids = new Set<string>();
  const destinations = new Set<string>();
  return value.map((entry: unknown): PocVenusLandingSite => {
    if (!isContractObject(entry) || !hasContractKeys(entry, ['id', 'regionId', 'environment', 'paths'])
      || !isContractId(entry['id']) || ids.has(entry['id']) || !isContractId(entry['regionId'])
      || !regionIds.has(entry['regionId']) || !isEnvironment(entry['environment'])
      || !Array.isArray(entry['paths']) || entry['paths'].length === 0) {
      throw new TypeError('Invalid POC Venus landing site');
    }
    ids.add(entry['id']);
    const paths = entry['paths'].map((path: unknown) => parsePath(path, entry['environment']));
    for (const path of paths) {
      const key = JSON.stringify([entry['regionId'], entry['environment'], path.variant]);
      if (destinations.has(key)) throw new TypeError('Duplicate POC Venus landing destination');
      destinations.add(key);
    }
    return { id: entry['id'], regionId: entry['regionId'], environment: entry['environment'], paths };
  });
}

function parsePath(value: unknown, environment: unknown): PocVenusLandingPath {
  if (!isContractObject(value) || !hasContractKeys(value, ['variant', 'stabilizationPhaseId', 'phases'])
    || value['variant'] !== 'wild_venus' && value['variant'] !== 'europa_impact'
    || !isContractId(value['stabilizationPhaseId']) || !Array.isArray(value['phases'])
    || value['phases'].length === 0) throw new TypeError('Invalid POC Venus landing path');
  const phases = value['phases'].map((phase: unknown): PocVenusLandingPhase => {
    if (!isContractObject(phase) || !hasContractKeys(phase,
      ['phaseId', 'safe', 'environment', 'localWaterPresent']) || !isContractId(phase['phaseId'])
      || typeof phase['safe'] !== 'boolean' || !isEnvironment(phase['environment'])
      || phase['environment'] !== environment || typeof phase['localWaterPresent'] !== 'boolean') {
      throw new TypeError('Invalid POC Venus landing phase');
    }
    return { phaseId: phase['phaseId'], safe: phase['safe'], environment: phase['environment'],
      localWaterPresent: phase['localWaterPresent'] };
  });
  if (new Set(phases.map(phase => phase.phaseId)).size !== phases.length
    || phases[0]?.phaseId !== value['stabilizationPhaseId']) {
    throw new TypeError('Invalid POC Venus landing phase sequence');
  }
  return { variant: value['variant'], stabilizationPhaseId: value['stabilizationPhaseId'], phases };
}

function isEnvironment(value: unknown): value is OrdinarySettlementEnvironment {
  return value === 'surface' || value === 'coastal' || value === 'underwater';
}
