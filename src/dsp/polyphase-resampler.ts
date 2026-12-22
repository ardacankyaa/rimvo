const TAPS = 64;
const FIRST_TAP = -31;
const PHASES = 128;
const RATE_STEPS = 32;
const rates = RATE_STEPS + 1;
// One extra phase per rate, a whole frame later, closes the last interpolation interval.
const PHASE_ROWS = PHASES + 1;
const coefficients = new Float32Array(rates * PHASE_ROWS * TAPS);

function sinc(value: number): number {
  if (Math.abs(value) < 1e-12) return 1;
  const angle = Math.PI * value;
  return Math.sin(angle) / angle;
}

for (let rateIndex = 0; rateIndex < rates; rateIndex += 1) {
  const playbackRate = 1 + rateIndex / RATE_STEPS;
  const cutoff = 1 / playbackRate;
  for (let phase = 0; phase < PHASE_ROWS; phase += 1) {
    const fraction = phase / PHASES;
    const base = (rateIndex * PHASE_ROWS + phase) * TAPS;
    let sum = 0;
    for (let tap = 0; tap < TAPS; tap += 1) {
      const distance = FIRST_TAP + tap - fraction;
      const coefficient = cutoff * sinc(cutoff * distance) * sinc(distance / (TAPS / 2));
      coefficients[base + tap] = coefficient;
      sum += coefficient;
    }
    const scale = sum === 0 ? 1 : 1 / sum;
    for (let tap = 0; tap < TAPS; tap += 1) coefficients[base + tap] *= scale;
  }
}

/**
 * Reads a fractional source frame using a precomputed band-limited polyphase filter.
 * Interpolating between neighbouring phases keeps timing error out of the audible range.
 */
export function readBandlimitedSample(
  source: Float32Array,
  positionFrame: number,
  playbackRate: number,
  loopStartFrame?: number,
  loopEndFrame?: number,
): number {
  if (!Number.isFinite(positionFrame) || !Number.isFinite(playbackRate) || playbackRate === 0) return 0;
  const magnitude = Math.min(2, Math.abs(playbackRate));
  const rateIndex = Math.max(0, Math.ceil((magnitude - 1) * RATE_STEPS));
  const boundedPosition = Math.max(-1, Math.min(source.length, positionFrame));
  const integerFrame = Math.floor(boundedPosition);
  const fraction = boundedPosition - integerFrame;
  const phase = fraction * PHASES;
  // Just below a whole frame the fraction can round to 1, which is the end of the last phase.
  const phaseIndex = Math.min(PHASES - 1, Math.floor(phase));
  const blend = phase - phaseIndex;
  const phaseBase = (rateIndex * PHASE_ROWS + phaseIndex) * TAPS;
  const nextBase = phaseBase + TAPS;
  const hasLoop = Number.isFinite(loopStartFrame) && Number.isFinite(loopEndFrame)
    && loopStartFrame! >= 0 && loopEndFrame! > loopStartFrame! && loopEndFrame! <= source.length;
  const loopStartSample = hasLoop ? Math.ceil(loopStartFrame!) : 0;
  const loopEndSample = hasLoop ? Math.ceil(loopEndFrame!) - 1 : -1;
  const loopSampleCount = hasLoop ? loopEndSample - loopStartSample + 1 : 0;
  const firstFrame = integerFrame + FIRST_TAP;
  const windowStart = loopSampleCount > 0 ? loopStartSample : 0;
  const windowEnd = loopSampleCount > 0 ? loopEndSample + 1 : source.length;
  if (firstFrame >= windowStart && firstFrame + TAPS <= windowEnd) {
    // Almost every read is clear of the track and loop edges and needs no wrapping.
    let near = 0;
    let far = 0;
    for (let tap = 0; tap < TAPS; tap += 1) {
      const value = source[firstFrame + tap];
      near += value * coefficients[phaseBase + tap];
      far += value * coefficients[nextBase + tap];
    }
    const clear = near + (far - near) * blend;
    if (Number.isFinite(clear)) return clear;
  }
  let sample = 0;
  for (let tap = 0; tap < TAPS; tap += 1) {
    let sourceFrame = firstFrame + tap;
    if (hasLoop && loopSampleCount > 0) {
      const offset = sourceFrame - loopStartSample;
      sourceFrame = loopStartSample + ((offset % loopSampleCount) + loopSampleCount) % loopSampleCount;
    }
    if (sourceFrame >= 0 && sourceFrame < source.length) {
      const value = source[sourceFrame];
      const near = coefficients[phaseBase + tap];
      if (Number.isFinite(value)) sample += value * (near + (coefficients[nextBase + tap] - near) * blend);
    }
  }
  return Number.isFinite(sample) ? sample : 0;
}