import type { CloudSettlementBuildProject, ColonizationState, ResourceStore } from '@app/core/models';

export interface CloudProjectRosterRead extends CloudSettlementBuildProject {
  readonly completionYear: number | null;
  readonly passengerSupportCost: Readonly<ResourceStore> | null;
  readonly passengerSupportStatus: 'reserved' | 'paid' | null;
}

export function getCloudProjectRosterReads(
  projects: readonly CloudSettlementBuildProject[],
  colonization: ColonizationState,
  completionYear: (projectId: string) => number | null,
): readonly CloudProjectRosterRead[] {
  return projects.map(project => {
    const support = getPassengerSupport(colonization, project.id);
    return { ...project, completionYear: completionYear(project.id),
      passengerSupportCost: support?.cost ?? null, passengerSupportStatus: support?.status ?? null };
  });
}

function getPassengerSupport(
  colonization: ColonizationState,
  projectId: string,
): { readonly cost: Readonly<ResourceStore>; readonly status: 'reserved' | 'paid' } | null {
  const allocation = colonization.earthSettlerPool.allocations.find(item =>
    item.target.kind === 'cloud_project' && item.target.projectId === projectId);
  if (allocation) return { cost: allocation.reservedCost, status: 'reserved' };
  const flight = colonization.venus.earthSettlerTransits.find(item =>
    item.target.kind === 'cloud_project' && item.target.projectId === projectId);
  return flight ? { cost: flight.paidCost, status: 'paid' } : null;
}
