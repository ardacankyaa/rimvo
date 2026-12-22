const LONGEST_GAP_MS = 2000;
const MAX_TAPS = 16;

/** Adds a tap, starting over when the rhythm stops or clearly changes. */
export function addTap(taps: readonly number[], now: number): number[] {
  const previous = taps.at(-1);
  if (previous === undefined || now - previous > LONGEST_GAP_MS) return [now];
  if (taps.length > 2) {
    const average = (previous - taps[0]) / (taps.length - 1);
    if (Math.abs(now - previous - average) > average * 0.3) return [previous, now];
  }
  return [...taps, now].slice(-MAX_TAPS);
}

/**
 * Fits an even beat through at least four taps. Every tap counts, so the
 * estimate steadies as tapping continues instead of following the last few.
 */
export function tapTempoBpm(taps: readonly number[]): number | null {
  if (taps.length < 4) return null;
  const middle = (taps.length - 1) / 2, mean = taps.reduce((sum, tap) => sum + tap - taps[0], 0) / taps.length;
  let covariance = 0, variance = 0;
  taps.forEach((tap, index) => { covariance += (index - middle) * (tap - taps[0] - mean); variance += (index - middle) ** 2; });
  const bpm = 60_000 / (covariance / variance);
  return bpm >= 30 && bpm <= 300 ? bpm : null;
}
