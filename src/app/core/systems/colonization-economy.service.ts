import { Injectable } from '@angular/core';
import type { PlanetEconomyResult } from '../models/colonization-economy-query.model';
import { getPlanetEconomy } from './colonization/colonization-economy-snapshot';

/** Stateless readonly facade. The caller supplies current facts; no runtime/schema cutover. */
@Injectable({ providedIn: 'root' })
export class ColonizationEconomyService {
  getPlanetEconomy(input: unknown): PlanetEconomyResult {
    return getPlanetEconomy(input);
  }
}