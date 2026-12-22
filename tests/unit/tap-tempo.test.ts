import { describe, expect, it } from 'vitest';
import { addTap, tapTempoBpm } from '../../src/ui/tap-tempo';

const play = (times: readonly number[]) => times.reduce<number[]>((taps, now) => addTap(taps, now), []);

describe('tap tempo', () => {
  it('waits for four taps', () => {
    expect(tapTempoBpm(play([0, 500, 1000]))).toBeNull();
    expect(tapTempoBpm(play([0, 500, 1000, 1500]))).toBeCloseTo(120, 6);
  });

  it('steadies uneven tapping as it continues', () => {
    const jitter = [0, 14, -11, 18, -16, 9, -13, 12, -8, 15, -17, 6, -5, 11, -12, 4];
    const taps = play(jitter.map((offset, index) => 1000 + index * 500 + offset));
    expect(taps).toHaveLength(16);
    expect(Math.abs(tapTempoBpm(taps)! - 120)).toBeLessThan(0.5);
  });

  it('starts over after a pause or a clear tempo change', () => {
    expect(play([0, 500, 1000, 1500, 9000])).toEqual([9000]);
    const faster = play([0, 600, 1200, 1800, 2400, 2750, 3100, 3450]);
    expect(tapTempoBpm(faster)).toBeCloseTo(60_000 / 350, 6);
  });

  it('keeps the newest sixteen taps and ignores tempos outside the grid range', () => {
    expect(play(Array.from({ length: 40 }, (_, index) => index * 500))).toHaveLength(16);
    expect(tapTempoBpm(play([0, 100, 200, 300]))).toBeNull();
  });
});
