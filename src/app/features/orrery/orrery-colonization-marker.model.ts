export type ColonizationMarkerKind = 'candidate' | 'commitment' | 'settlement';

export interface ColonizationMarkerView {
  readonly regionId: string;
  readonly label: string;
  readonly ariaLabel: string;
  readonly kind: ColonizationMarkerKind;
  readonly xPercent: number;
  readonly yPercent: number;
  readonly selected: boolean;
}
