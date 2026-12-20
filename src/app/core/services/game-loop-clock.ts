export interface SimulationClockPosition {
  readonly monthProgress: number;
  readonly pendingMonths: number;
}

export function accrueSimulationClock(
  position: SimulationClockPosition,
  elapsedMilliseconds: number,
  monthDurationMilliseconds: number,
): SimulationClockPosition {
  if (!Number.isFinite(position.monthProgress) ||
      position.monthProgress < 0 || position.monthProgress >= 1 ||
      !Number.isSafeInteger(position.pendingMonths) || position.pendingMonths < 0 ||
      !Number.isFinite(elapsedMilliseconds) || elapsedMilliseconds < 0 ||
      !Number.isFinite(monthDurationMilliseconds) || monthDurationMilliseconds <= 0) {
    throw new RangeError('Invalid simulation clock input');
  }

  const elapsedMonths = position.monthProgress + elapsedMilliseconds / monthDurationMilliseconds;
  const wholeMonths = Math.floor(elapsedMonths);
  const fraction = elapsedMonths - wholeMonths;
  const roundedToBoundary = 1 - fraction <= Number.EPSILON * Math.max(1, elapsedMonths);
  const completedMonths = wholeMonths + Number(roundedToBoundary);
  const pendingMonths = position.pendingMonths + completedMonths;
  if (!Number.isSafeInteger(pendingMonths)) {
    throw new RangeError('Simulation clock backlog exceeds safe integer range');
  }

  return {
    monthProgress: roundedToBoundary ? 0 : fraction,
    pendingMonths,
  };
}
