import { Injectable, inject } from '@angular/core';
import type { PlanetBioComposerState, PlanetTerraformingState, TerraformingPlanetId } from '@app/core/models';
import type { ColonizationMilestoneResult } from '../models/colonization-milestone-query.model';
import { DataService } from '../services/data.service';
import { evaluateColonizationMilestone } from './colonization/colonization-milestone';
import { getTerraformingCompletion } from './colonization/colonization-terraforming-completion';
import type { TerraformingCompletionRead } from './colonization/colonization-terraforming-completion';

/** Read-only prepared facade; no prototype adapter or automatic achievement recording. */
@Injectable({ providedIn: 'root' })
export class ColonizationMilestoneService {
  private readonly data = inject(DataService);
  evaluate(input: unknown): ColonizationMilestoneResult {
    return evaluateColonizationMilestone(input, this.data.getColonizationContractDefinitions().profiles);
  }

  terraformingCompletion(planetId: TerraformingPlanetId, state: PlanetTerraformingState | null,
    composer: PlanetBioComposerState | null): TerraformingCompletionRead {
    return getTerraformingCompletion(this.data.getTerraformingPlanet(planetId), state, composer);
  }
}