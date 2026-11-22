// Rendering only: make thin atmospheres readable without changing physical pressure or gameplay.
const MIN_VISIBLE_ATMOSPHERE_PRESSURE = 0.1;

export function getPlanetAtmospherePressureGain(atmospherePressure: number): number {
  if (!(atmospherePressure > 0)) return 0;
  const visiblePressure = Math.max(MIN_VISIBLE_ATMOSPHERE_PRESSURE, atmospherePressure);
  return Math.min(1, Math.pow(visiblePressure, 0.2));
}