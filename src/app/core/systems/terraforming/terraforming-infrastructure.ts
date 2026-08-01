export function completedInfrastructureFlag(targetId: string, componentId: string): string {
  return `terraforming_infrastructure:${targetId}:${componentId}`;
}
