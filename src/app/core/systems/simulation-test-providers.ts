import { SimulationCommandBoundaryService } from './simulation-command-boundary.service';
import { SimulationYearCoordinatorService } from './simulation-year-coordinator.service';

export const NOOP_SIMULATION_COMMAND_BOUNDARY_PROVIDER = {
  provide: SimulationCommandBoundaryService,
  useValue: { synchronize: (): boolean => true },
};

export const NOOP_SIMULATION_YEAR_COORDINATOR_PROVIDER = {
  provide: SimulationYearCoordinatorService,
  useValue: {
    registerYearProcessor: (): void => undefined,
    registerMonthProcessor: (): void => undefined,
    registerTimelineReconciler: (): void => undefined,
  },
};
