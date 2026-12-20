import type { TechNode } from '@app/core/models';

export interface TechUnlockContext {
  completedTechs: string[];
  hasPendingFork: boolean;
  naturalistCount: number;
  flags?: Readonly<Record<string, boolean>>;
}

export function canUnlockTech(node: TechNode | undefined, context: TechUnlockContext): boolean {
  if (!node || context.hasPendingFork || context.completedTechs.includes(node.id)) return false;
  const completed = context.completedTechs;
  if (node.prerequisites.length > 0) {
    const met = node.prerequisiteMode === 'any'
      ? node.prerequisites.some((id) => completed.includes(id))
      : node.prerequisites.every((id) => completed.includes(id));
    if (!met) return false;
  }
  if (!node.spilloverPrerequisites.every((id) => completed.includes(id))) return false;
  if (node.requiredFlags && !node.requiredFlags.every(flag => context.flags?.[flag] === true)) return false;
  return !node.spilloverGate || context.naturalistCount >= node.spilloverGate.count;
}
