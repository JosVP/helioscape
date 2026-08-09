interface NamedNumberScale {
  readonly value: number;
  readonly label: string;
}

const NAMED_SCALES: readonly NamedNumberScale[] = [
  { value: 1e27, label: 'octillion' },
  { value: 1e24, label: 'septillion' },
  { value: 1e21, label: 'sextillion' },
  { value: 1e18, label: 'quintillion' },
  { value: 1e15, label: 'quadrillion' },
  { value: 1e12, label: 'trillion' },
  { value: 1e9, label: 'billion' },
  { value: 1e6, label: 'million' },
];

export function formatHumanNumber(value: number): string {
  const magnitude = Math.abs(value);
  const scale = NAMED_SCALES.find((candidate) => magnitude >= candidate.value);
  if (!scale) return value.toLocaleString('en-US', { maximumFractionDigits: 1 });
  const formatted = (value / scale.value).toLocaleString('en-US', { maximumFractionDigits: 1 });
  return `${formatted} ${scale.label}`;
}
