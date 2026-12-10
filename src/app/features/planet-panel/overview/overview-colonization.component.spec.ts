import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { configureColonizationTest } from '../colonization/colonization-panel.spec-helpers';
import { preparation } from '../colonization/colonization-preparation.spec-helpers';
import { PlanetOverviewComponent } from './overview.component';

describe('overview supplied colonization model', () => {
  it('reuses the exact three-resource view and keeps actual import costs unavailable', () => {
    configureColonizationTest('mars');
    const fixture = TestBed.createComponent(PlanetOverviewComponent);
    fixture.componentRef.setInput('planetId', 'mars');
    fixture.componentRef.setInput('mode', 'overview');
    fixture.componentRef.setInput('colonizationPreparation', preparation());
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelectorAll('app-colonization-economy-read')).toHaveLength(1);
    expect(host.querySelectorAll('app-colonization-civilization-checklist')).toHaveLength(1);
    expect(host.textContent).toContain('192%');
    expect(host.textContent).toContain('Import costs unavailable');
    fixture.componentRef.setInput('planetId', 'venus');
    fixture.detectChanges();
    expect(host.textContent).not.toContain('192%');
    expect(host.textContent).toContain('authoritative annual economy is not active');
  });
});