import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { ColonizationRatingBarComponent } from './colonization-rating-bar.component';

describe('ColonizationRatingBarComponent', () => {
  it('renders zero and full ratings without inventing partial segments', () => {
    const fixture = TestBed.createComponent(ColonizationRatingBarComponent);
    fixture.componentRef.setInput('value', 0);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelectorAll('.colonization-rating-bar__segment')).toHaveLength(5);
    expect(host.querySelectorAll('.colonization-rating-bar__segment--filled')).toHaveLength(0);
    fixture.componentRef.setInput('value', 5);
    fixture.detectChanges();
    expect(host.querySelectorAll('.colonization-rating-bar__segment--filled')).toHaveLength(5);
  });
});
