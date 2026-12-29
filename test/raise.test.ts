import { expect, test } from "bun:test";
import { packed, raised } from "../src/engine/raise";
import { shoreOf } from "../src/engine/shore";
import { buildKit, loadMap, stamp } from "../src/world/build";
import { CATALOGUE } from "../src/world/catalogue";
import { lightsOf } from "../src/world/lights";

// what a map is like when the page gets it from the other thread, against building it on the spot
const same = (what: string, a: ArrayLike<number>, b: ArrayLike<number>, as: (v: number) => number = (v) => v) => { let off = a.length === b.length ? -1 : 0; for (let i = 0; i < b.length && off < 0; i++) if (!Object.is(a[i], as(b[i]!))) off = i; expect(`${what} differs at ${off}`).toBe(`${what} differs at -1`); };
for (const { id } of CATALOGUE) test(`${id} comes over from the other thread as it was built`, async () => {
  const def = await loadMap(id), said = (d: object) => Object.fromEntries(Object.entries(d).map(([k, v]) => [k, JSON.stringify(v)])), before = said(def), { made, owned } = packed(raised(def)), got = structuredClone(made, { transfer: owned }), kit = buildKit(def);
  expect([...got.batches.keys()]).toEqual([...kit.batches.keys()]);
  for (const [s, b] of kit.batches) { const g = got.batches.get(s)!; for (const k of ["pos", "nor", "uv", "col"] as const) same(`${s} ${k}`, g[k], b[k], Math.fround); same(`${s} idx`, g.idx, b.idx); for (const k of ["fade", "free"] as const) { expect(!!g[k]).toBe(!!b[k]); if (b[k]) same(`${s} ${k}`, g[k]!, b[k]!, Math.fround); } }
  for (const k of ["pos", "surface", "solid"] as const) same(`soup ${k}`, got.soup[k], kit.soup[k]);
  expect(got.stamp).toBe(stamp(kit)); expect(Bun.deepEquals([got.props, got.bells, got.hung, got.works, got.panes], [kit.props, kit.bells, kit.hung, kit.works, kit.panes])).toBe(true);
  expect(Bun.deepEquals(got.lights, lightsOf(kit.batches, kit.hung.map((h) => h.drawn.body)))).toBe(true);
  // building a map fills in some of its plan, and the page only gets to know what's sent along
  const after = said(def); expect(Object.keys(after).filter((k) => after[k] !== before[k] && !(k in got.filled))).toEqual([]); expect(said(got.filled)).toEqual(said({ posts: def.posts, lanes: def.lanes, spawns: def.spawns }));
  if (got.shore) expect(shoreOf(got.shore).map.image.data!.length).toBe(got.shore.W * got.shore.H * 2);
}, 120_000);
