import { afterEach, beforeEach, expect, test } from "bun:test";
import { existsSync, statSync, readdirSync } from "node:fs";
import { CAP, Places, STAY, reach, wake, type Emitter } from "../src/engine/ambience";
import { MAPS } from "../src/world/build";

const e = (x: number, radius = 10, gain = 1, cue = "wind"): Emitter => ({ cue, at: [x, 0, 0], radius, gain });
const at = (x: number): [number, number, number] => [x, 0, 0];

test("an emitter is all of its gain at the source and silent at its radius", () => {
  const s = e(0, 10, 0.8);
  expect(reach(s, 0)).toBeCloseTo(0.8);
  expect(reach(s, 10)).toBe(0);
  expect(reach(s, 40)).toBe(0);
  const heard = [0, 2, 4, 6, 8, 9.9].map((d) => reach(s, d));
  expect(heard.every((v, i) => i === 0 || v < heard[i - 1]!)).toBe(true);
});

test("only emitters within their radius run", () => {
  const list = [e(0), e(50), e(-30, 5)];
  expect([...wake(list, at(2), new Set())]).toEqual([0]);
  expect([...wake(list, at(48), new Set())]).toEqual([1]);
  expect(wake(list, at(200), new Set()).size).toBe(0);
});

test("a running emitter outlasts its radius by a margin, so a border doesn't flutter it", () => {
  const list = [e(0, 10)], just = 10 * (1 + STAY) / 2;
  expect(wake(list, at(just), new Set()).size).toBe(0);
  expect(wake(list, at(just), new Set([0])).size).toBe(1);
  expect(wake(list, at(10 * STAY + 0.1), new Set([0])).size).toBe(0);
  let on = new Set<number>(), flips = 0;
  for (let i = 0; i < 100; i++) { const next = wake(list, at(10 + Math.sin(i) * 0.6), on); if (next.size !== on.size) flips++; on = next; }
  expect(flips).toBe(1);
});

test("the loudest few run when more are in range", () => {
  const list = [0, 1, 2, 3, 4, 5].map((i) => e(i * 0.5 + 1, 30, 1));
  const on = wake(list, at(0), new Set());
  expect(on.size).toBe(CAP);
  expect([...on].sort()).toEqual([0, 1, 2, 3]);
  const quiet = [e(0, 30, 0.1), e(1, 30, 1), e(2, 30, 1), e(3, 30, 1), e(4, 30, 1)];
  expect(wake(quiet, at(0), new Set()).has(0)).toBe(false);
});

test("one that is running isn't swapped out by one that is only slightly louder", () => {
  const list = [e(2, 30), e(2, 30), e(2, 30), e(2, 30), e(1.9, 30)];
  const on = new Set([0, 1, 2, 3]);
  expect([...wake(list, at(0), on)].sort()).toEqual([0, 1, 2, 3]);
});

test("every emitter on every map has its recording, and a map without one still has its bed", () => {
  const used = new Set<string>();
  for (const def of MAPS) {
    expect(existsSync(`public/audio/amb_${def.id}.webm`)).toBe(true);
    const list = def.ambience ?? [];
    expect(list.length).toBeGreaterThanOrEqual(2);
    expect(list.length).toBeLessThanOrEqual(4);
    for (const em of list) {
      used.add(em.cue);
      const file = `public/audio/place_${em.cue}.webm`;
      expect(existsSync(file)).toBe(true);
      expect(statSync(file).size).toBeLessThan(400 * 1024);
      expect(em.radius).toBeGreaterThan(0);
      expect(em.gain).toBeGreaterThan(0);
      expect(em.gain).toBeLessThanOrEqual(1);
    }
  }
  const files = readdirSync("public/audio").filter((f) => f.startsWith("place_")).map((f) => f.slice(6, -5));
  expect(files.filter((f) => !used.has(f))).toEqual([]);
});

test("emitters sit inside their map", () => {
  for (const def of MAPS) for (const em of def.ambience ?? []) {
    const { min, max } = def.bounds;
    for (let a = 0; a < 3; a++) { expect(em.at[a]!).toBeGreaterThanOrEqual(min[a]! - 1); expect(em.at[a]!).toBeLessThanOrEqual(max[a]! + 1); }
  }
});

// ---- the nodes -----------------------------------------------------------
type Node = { kind: string; connected: boolean; started?: boolean; stopped?: boolean; [k: string]: any };
let made: Node[], fetched: string[];
const param = (v = 0) => ({ value: v, setTargetAtTime(x: number) { this.value = x; }, cancelScheduledValues() {} });
const fake = () => {
  const node = (kind: string, extra: object = {}): any => { const n: Node = { kind, connected: true, connect(to: any) { return to; }, disconnect() { n.connected = false; }, ...extra }; made.push(n); return n; };
  return {
    currentTime: 0,
    createBufferSource: () => node("src", { start() { (this as Node).started = true; }, stop() { (this as Node).stopped = true; }, loop: false }),
    createGain: () => node("gain", { gain: param(1) }),
    createPanner: () => node("pan", { positionX: param(), positionY: param(), positionZ: param() }),
    decodeAudioData: async () => ({ duration: 20 }),
  } as unknown as AudioContext;
};
const settle = () => new Promise((r) => setTimeout(r, 0));
const realFetch = globalThis.fetch;
beforeEach(() => { made = []; fetched = []; globalThis.fetch = (async (u: string) => { fetched.push(u); return { arrayBuffer: async () => new ArrayBuffer(1) }; }) as any; });
afterEach(() => { globalThis.fetch = realFetch; });

test("walking about starts what comes into range, loads each recording once, and lets go of what falls behind", async () => {
  const bus = { kind: "bus" } as unknown as AudioNode, places = new Places(fake(), bus);
  places.set([e(0, 10, 1, "crowd"), e(100, 10, 1, "crowd"), e(300, 10, 1, "wind")]);
  places.hear(at(200)); await settle();
  expect(made.filter((n) => n.kind === "src")).toHaveLength(0);
  expect(fetched).toHaveLength(0);
  places.hear(at(1)); places.hear(at(1)); await settle();
  expect(made.filter((n) => n.kind === "src" && n.started)).toHaveLength(1);
  expect(fetched).toHaveLength(1);
  places.hear(at(99)); await settle();
  expect(made.filter((n) => n.kind === "src" && n.started)).toHaveLength(2);
  expect(fetched).toHaveLength(1);
  expect(made.filter((n) => n.kind === "src" && n.stopped)).toHaveLength(1);
  const loops = made.filter((n) => n.kind === "src");
  expect(loops.every((n) => n.loop)).toBe(true);
  const pans = made.filter((n) => n.kind === "pan");
  expect(pans.map((p) => p.positionX.value)).toEqual([0, 100]);
});

test("leaving the map stops everything, even a recording still loading", async () => {
  const places = new Places(fake(), { kind: "bus" } as unknown as AudioNode);
  places.set([e(0, 10, 1, "crowd"), e(1, 10, 1, "wind")]);
  places.hear(at(0)); await settle();
  expect(made.filter((n) => n.kind === "src" && n.started)).toHaveLength(2);
  places.hear(at(0)); places.set([]); await settle();
  expect(made.filter((n) => n.kind === "src" && n.stopped)).toHaveLength(2);
  places.set([e(0, 10, 1, "crowd")]); places.hear(at(0)); places.set([]); await settle();
  expect(made.filter((n) => n.kind === "src" && n.started && !n.stopped)).toHaveLength(0);
});
