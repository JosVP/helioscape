import type { AnalyticalSettlerLaunchDefinition } from '../../models/colonization-settler-timing.model';
import { buildEarthLaunchWindowState } from '../orrery-shipment-launch-window';
import { getHohmannTransferDurationYears } from '../orrery-shipment-physics';
import { EARTH_ROUTE_WINDOW_TOLERANCE_DEGREES, ORRERY_ORBIT_EPOCH_GAME_YEAR,
  ORRERY_VISUAL_ORBIT_RADIANS_PER_GAME_YEAR } from '../orrery-shipment-scheduling.config';

/** Numerical reserve, NOT a wider physical window or a gameplay/date cap. */
const PHASE_ERROR_BUDGET_RADIANS = EARTH_ROUTE_WINDOW_TOLERANCE_DEGREES * Math.PI / 180 / 16;

/** Constant-cost absolute phase-error envelope, in radians; null means unsupported precision.
 * 64 EPSILON reserves roundoff for the source subtraction, rate subtraction/division,
 * transfer/target arithmetic, anchor cancellation, cycle product/addition, individual
 * physical elapsed*angular-speed/period products, modulo and degree conversions.
 * Sum BOTH initial magnitudes (not their rounded difference), and BOTH individual rates
 * (not just their cancelling relative rate). Recovery scale bounds baseElapsed and the
 * cancelling cycle product in the existing anchor helper; rateSum propagates its date error.
 * Date scale covers year-epoch and anchor+index*period, even with negative cycle indices.
 * Max absolute endpoint elapsed bounds EVERY interior year. Endpoint phase samples alone
 * cannot establish interior accuracy. Non-finite intermediates fail closed, without loops.
 */
export function getSettlerAnalyticalErrorBoundRadians(source: AnalyticalSettlerLaunchDefinition,
  afterYear: number, throughYear = afterYear, anchorYear = ORRERY_ORBIT_EPOCH_GAME_YEAR): number | null {
  const earth = source.orbits.earth;
  const destination = source.orbits[source.destinationPlanetId];
  const speed = ORRERY_VISUAL_ORBIT_RADIANS_PER_GAME_YEAR;
  const earthRate = speed / earth.orbitalPeriodYears;
  const destinationRate = speed / destination.orbitalPeriodYears;
  const relativeRate = Math.abs(earthRate - destinationRate);
  const rateSum = Math.abs(earthRate) + Math.abs(destinationRate);
  const initialScale = Math.abs(earth.initialAngleRadians) + Math.abs(destination.initialAngleRadians);
  const targetScale = Math.abs(destinationRate
    * getHohmannTransferDurationYears(source.orbits, 'earth', source.destinationPlanetId)) + Math.PI * 3;
  const recoveryScale = (initialScale + targetScale) / relativeRate;
  const elapsedScale = Math.max(Math.abs(afterYear - ORRERY_ORBIT_EPOCH_GAME_YEAR),
    Math.abs(throughYear - ORRERY_ORBIT_EPOCH_GAME_YEAR));
  const dateScale = Math.max(Math.abs(afterYear), Math.abs(throughYear))
    + Math.abs(anchorYear) + Math.abs(ORRERY_ORBIT_EPOCH_GAME_YEAR);
  const bound = 64 * Number.EPSILON * (initialScale + targetScale
    + rateSum * (elapsedScale + dateScale + recoveryScale));
  // The physical helper multiplies before dividing; a finite angular rate is insufficient.
  if (![afterYear, throughYear, anchorYear, recoveryScale, elapsedScale * speed, bound].every(Number.isFinite)
    || relativeRate <= 0 || bound > PHASE_ERROR_BUDGET_RADIANS) return null;
  return bound;
}

/** Require actual source-helper phase near precise alignment, not merely anywhere OPEN.
 * In particular, an OPEN anchor several degrees off-centre cannot receive a close offset.
 * No independently reconstructed physics, tolerance expansion or extra guessed event.
 */
export function isSettlerAnalyticalAlignmentPrecise(source: AnalyticalSettlerLaunchDefinition,
  alignmentYear: number, anchorYear = alignmentYear): boolean {
  const bound = getSettlerAnalyticalErrorBoundRadians(source, alignmentYear, alignmentYear, anchorYear);
  if (bound === null) return false;
  const phase = buildEarthLaunchWindowState(source.routeId, source.destinationPlanetId, alignmentYear, source.orbits);
  if (phase.currentAngleDeltaDegrees === null || phase.targetAngleDeltaDegrees === null) return false;
  const deltaDegrees = ((phase.currentAngleDeltaDegrees - phase.targetAngleDeltaDegrees + 540) % 360 + 360) % 360 - 180;
  const errorRadians = Math.abs(deltaDegrees) * Math.PI / 180;
  return Number.isFinite(errorRadians) && errorRadians <= bound;
}