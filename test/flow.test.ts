import { expect, test } from "bun:test";
import { RATES, sweep } from "../tools/flow";

for (const hz of RATES) {
  test(`at ${hz} Hz jump or Shift gets you up out of a slide anywhere in it, without throwing away its speed`, () => {
    for (const variant of ["by jump", undefined] as const) {
      const { attempts } = sweep({ from: "slide", to: "stand", variant }, hz);
      const sliding = attempts.filter((a) => a.afterEnd < -20);
      expect(sliding.length).toBeGreaterThan(hz / 2);
      expect(sliding.filter((a) => a.result !== "OK" || a.delay !== 0 || a.below !== 0)).toEqual([]);
      expect(Math.max(...sliding.map((a) => a.entryLoss!))).toBeLessThan(0.35);
    }
  });

  test(`at ${hz} Hz a Space press in the last 80 ms before landing turns into a moving hop`, () => {
    const { attempts } = sweep({ from: "landing", to: "carve" }, hz);
    const onTime = attempts.filter((a) => a.ms >= -80 && a.ms <= 0);
    expect(onTime.length).toBeGreaterThan(4);
    expect(onTime.filter((a) => a.result !== "OK" || a.below! > 2000 / hz + 1 || a.belowCapped)).toEqual([]);
    expect(Math.max(...onTime.map((a) => a.entryLoss!))).toBeLessThan(0.1);
  });
}
