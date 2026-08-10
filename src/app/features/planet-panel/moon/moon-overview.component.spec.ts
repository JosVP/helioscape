// @vitest-environment jsdom
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import type { MoonData } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { MoonSystemService } from '@app/core/systems/moon-system.service';
import { MoonOverviewComponent } from './moon-overview.component';

const fakeMoon: MoonData = {
  id: 'moon',
  displayName: 'Moon',
  nativeParentId: 'earth',
  nativeParentDisplayName: 'Earth',
  systemDesignation: 'SOL-C I',
  subtitle: 'Artemis Base — Shackleton Crater',
  description: 'Humanity\'s first permanent outpost beyond Earth.',
  meanDiameterKm: 3474.8,
  dimensionsKm: [3474.8, 3474.8, 3474.8],
  composition: 'Rock and water ice.',
  isRelocatable: false,
  visual: {
    visualRadius: 0.1,
    orbitRadius: 1.35,
    orbitSpeed: 0.008,
    inclinationDegrees: 5.145,
    initialAngle: 0.4,
    color: '#cccccc',
    shape: 'sphere',
    axisScale: [1, 1, 1],
    nativeOrreryPosition: [0, 0, 0],
  },
  facilities: [
    { id: 'artemis_base', displayName: 'Artemis Base', description: 'Main crewed station.' },
    { id: 'far_side_array', displayName: 'Far-Side Radio Array', description: 'Quiet side.' },
  ],
};

describe('MoonOverviewComponent', () => {
  let component: MoonOverviewComponent;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        { provide: DataService, useValue: { getMoonData: () => fakeMoon } },
        { provide: MoonSystemService, useValue: { getState: () => ({
          moonId: 'moon', parentId: 'earth', parentDisplayName: 'Earth',
          status: 'native_orbit', statusLabel: 'Native orbit of Earth',
        }) } },
      ],
    });
    component = TestBed.runInInjectionContext(() => new MoonOverviewComponent());
  });

  it('exposes moon data and facilities', () => {
    expect(component.moon()?.id).toBe('moon');
    expect(component.moon()?.subtitle).toBe('Artemis Base — Shackleton Crater');
    expect(component.moon()?.facilities).toHaveLength(2);
    expect(component.moon()?.facilities[0]?.id).toBe('artemis_base');
  });
});
