import type { MercuryComponent } from '../../models/mercury-data.model';
import type { PreparedTerminatorProject } from '../../models/colonization-prepared-terminator-project.model';

export function getTerminatorMercuryComponent(id: string,
  project: PreparedTerminatorProject | undefined): MercuryComponent | undefined {
  const definition = project?.definition;
  if (!definition) return undefined;
  const basePackage = definition.basePackages.find(item => item.componentId === id);
  if (basePackage) {
    return {
      id,
      displayName: basePackage.displayName,
      description: basePackage.description,
      buildTimeYears: basePackage.durationYears,
      cost: { ...basePackage.mercuryCost },
      unlockCondition: definition.unlockConditionId,
      maxInstances: null,
      targetEffect: 'terminator_component',
      projectOnly: 'terminator',
    };
  }
  if (definition.expansionComponentId !== id) return undefined;
  return {
    id,
    displayName: definition.expansionDisplayName,
    description: definition.expansionDescription,
    buildTimeYears: definition.expansion.durationYears,
    cost: { ...definition.expansion.mercuryCost },
    unlockCondition: definition.unlockConditionId,
    maxInstances: null,
    targetEffect: 'terminator_component',
    projectOnly: 'terminator',
  };
}
