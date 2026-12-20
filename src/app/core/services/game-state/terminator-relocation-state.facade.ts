import type {
  PreparedTerminatorRelocationClaim, ResourceStore, TerminatorRelocationAllocation,
} from '@app/core/models';
import type { ColonizationState } from '../../models/colonization.model';
import type { PreparedSettlerTarget } from '../../models/colonization-settler.model';
import { getTerminatorRelocationAllocationQuote, getTerminatorRelocationQuote } from '../../systems/colonization/terminator-relocation-quote';
import { ColonizationStateFacade } from './colonization-state.facade';
import { startTerminatorRelocationTransaction } from './terminator-relocation-state.transaction';

/** Root-owned command boundary for paid Terminator decommissioning. */
export abstract class TerminatorRelocationStateFacade extends ColonizationStateFacade {
  quoteVenusTerminatorRelocationAllocation(target: PreparedSettlerTarget,
    residents: number): Readonly<ResourceStore> | null {
    return getTerminatorRelocationAllocationQuote(this.commandContext(), target, residents);
  }

  quoteVenusTerminatorRelocation(cityId: string,
    allocations: readonly TerminatorRelocationAllocation[]): Readonly<ResourceStore> | null {
    return getTerminatorRelocationQuote(this.commandContext(), cityId, allocations);
  }

  startVenusTerminatorRelocation(claim: PreparedTerminatorRelocationClaim): boolean {
    const result = startTerminatorRelocationTransaction(this.commandContext(), claim);
    if (!result.applied) return false;
    this.setColonizationState(result.state);
    this._mercuryResources.set(result.resources);
    return true;
  }
}
