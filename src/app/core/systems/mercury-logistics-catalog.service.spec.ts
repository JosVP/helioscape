// @vitest-environment jsdom
import { TestBed } from '@angular/core/testing';
import type {
  BioPhasesJson,
  MercuryComponent,
  MercuryDestination,
  TerraformingData,
} from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { beforeEach, describe, expect, it } from 'vitest';
import bioJson from '../../../../public/data/bio-phases.json';
import componentJson from '../../../../public/data/mercury-components.json';
import destinationJson from '../../../../public/data/mercury-destinations.json';
import terraformingJson from '../../../../public/data/terraforming.json';
import { MercuryLogisticsCatalogService } from './mercury-logistics-catalog.service';

const bio = bioJson as BioPhasesJson;
const components = componentJson as MercuryComponent[];
const destinations = destinationJson as MercuryDestination[];
const terraforming = terraformingJson as TerraformingData;

describe('MercuryLogisticsCatalogService', () => {
  beforeEach(() => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        MercuryLogisticsCatalogService,
        {
          provide: DataService,
          useValue: {
            getAllMercuryDestinations: () => destinations,
            getMercuryDestination: (id: string) => destinations.find((item) => item.id === id),
            getAllMercuryComponents: () => components,
            getAllTerraformingPlanets: () => Object.values(terraforming.planets),
            getBioPhases: (id: string) => (Array.isArray(bio[id]) ? bio[id] : []),
          },
        },
      ],
    });
  });

  it('shows only components required at the selected destination', () => {
    const service = TestBed.inject(MercuryLogisticsCatalogService);
    expect(
      service
        .getEligibleComponents('earth')
        .map((item) => item.id)
        .sort()
    ).toEqual(['dyson_energy_relay', 'laser_power_receiver']);
    expect(
      service
        .getEligibleComponents('mars')
        .map((item) => item.id)
        .sort()
    ).toEqual([
      'bioreactor',
      'dyson_energy_relay',
      'orbital_laser',
      'precipitationEngine',
      'skyhook',
    ]);
    expect(
      service
        .getEligibleComponents('venus')
        .map((item) => item.id)
        .sort()
    ).toEqual([
      'atmosphericCatalystShip',
      'colony',
      'dyson_energy_relay',
      'fusion_backup_reactor',
      'mass_driver',
      'odn',
      'skyhook',
      'venus_daynight_mirror',
    ]);
    expect(
      service
        .getEligibleComponents('titan')
        .map((item) => item.id)
        .sort()
    ).toEqual(['atmospheric_harvester', 'dyson_energy_relay', 'mass_driver']);
  });

  it('uses explicit requirements for each Jovian export source', () => {
    const service = TestBed.inject(MercuryLogisticsCatalogService);
    expect(
      service
        .getEligibleComponents('europa')
        .map((item) => item.id)
        .sort()
    ).toEqual(['dyson_energy_relay', 'europa_anchoring_network', 'europa_guidance_fleet',
      'europa_redirection_array', 'ice_extraction_complex', 'mass_driver']);
    for (const moonId of ['ganymede', 'callisto'] as const) {
      expect(
        service
          .getEligibleComponents(moonId)
          .map((item) => item.id)
          .sort()
      ).toEqual(['dyson_energy_relay', 'europa_anchoring_network', 'europa_guidance_fleet',
        'europa_redirection_array', 'ice_extraction_complex', 'mass_driver']);
    }
  });

  it('includes only destinations with authored requirements', () => {
    const service = TestBed.inject(MercuryLogisticsCatalogService);
    expect(service.getEligibleDestinations().map((item) => item.id)).toEqual(
      destinations.map((item) => item.id)
    );
  });
});
