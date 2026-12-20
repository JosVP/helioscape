import type { PreparedCloudArrivalResult } from '../../models/colonization-prepared-cloud-build.model';
import type { CloudSettlementRecord } from '../../models/colonization-settlement.model';
import { isPreparedCloudArrivalQuery } from '../../models/colonization-prepared-cloud-build.validation';
import { getCloudRequiredArrivalYear } from '../../models/colonization-prepared-cloud-build-facts';
import { freezeColonizationContracts } from '../../services/data/colonization-contract-freeze';
import { getCloudSiteAvailability } from './colonization-prepared-cloud-site';

/** Proposes copied durable facts + at most one city proposal. Never inserts a live city,
 * verifies funding, resolves in-flight settlers, queues work or emits notifications. */
export function applyCloudComponentArrival(input: unknown): PreparedCloudArrivalResult {
  if (!isPreparedCloudArrivalQuery(input)) return Object.freeze({ status: 'rejected', reason: 'invalid_input' });
  const allProjects = [...input.state.projects, ...input.state.completions.map(fact => fact.project)];
  let missing: PreparedCloudArrivalResult | null = null;
  for (const project of allProjects) {
    const readiness = getCloudSiteAvailability({ target: project.target, settlements: [], pendingOrdinaryProjects: [],
      pendingCloudProjects: [], cloudSites: input.cloudSites, focusDefinitions: input.focusDefinitions,
      investmentPresets: input.investmentPresets, namePolicy: input.namePolicy });
    if (readiness.status === 'approval_required') {
      if (readiness.reason === 'reach_facts' || readiness.reason === 'environment_permission') {
        return Object.freeze({ status: 'rejected', reason: 'invalid_input' });
      }
      missing = Object.freeze({ status: 'approval_required', reason: readiness.reason });
    }
    else if (readiness.status !== 'available') return Object.freeze({ status: 'rejected', reason: 'invalid_input' });
  }
  if (missing) return missing;
  if (input.state.arrivals.some(arrival => arrival.deliveryId === input.arrival.deliveryId)) {
    return freezeColonizationContracts({ status: 'proposed', funding: 'unfunded', changed: false,
      state: structuredClone(input.state), completionProposal: null });
  }
  const arrivals = [...input.state.arrivals, input.arrival];
  const project = input.state.projects.find(item => item.target.projectId === input.arrival.projectId);
  const completedYear = project ? getCloudRequiredArrivalYear(project, arrivals) : null;
  let completionProposal: CloudSettlementRecord | null = null;
  if (project && completedYear !== null) {
    const target = project.target;
    completionProposal = { kind: 'cloud', id: target.settlementId, name: target.name, planetId: 'venus',
      siteId: target.siteId, primaryFocus: target.primaryFocus, population: project.settlersCommitted,
      foundedYear: completedYear,
      progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } } };
  }
  const state = { projects: project && completedYear !== null
    ? input.state.projects.filter(item => item.target.projectId !== project.target.projectId) : input.state.projects,
  arrivals, completions: project && completedYear !== null
    ? [...input.state.completions, { project, completedYear }] : input.state.completions };
  return freezeColonizationContracts({ status: 'proposed', funding: 'unfunded', changed: true,
    state: structuredClone(state), completionProposal: structuredClone(completionProposal) });
}