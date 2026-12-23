import { expect, test } from "bun:test";
import { MAPS, buildKit } from "../src/world/build";

for (const def of MAPS) test(`${def.id}: every face points the way its normals say`, () => {
  const k = buildKit(def);
  let bad = 0, tris = 0;
  const per: Record<string, number> = {};
  for (const [id, b] of k.batches) for (let i = 0; i < b.idx.length; i += 3) {
    const [a, c, d] = [b.idx[i]! * 3, b.idx[i + 1]! * 3, b.idx[i + 2]! * 3];
    const P = (o: number) => [b.pos[o]!, b.pos[o + 1]!, b.pos[o + 2]!] as const;
    const [p, q, r] = [P(a), P(c), P(d)];
    const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]] as const, v = [r[0] - p[0], r[1] - p[1], r[2] - p[2]] as const;
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]] as const;
    const len = Math.hypot(...n);
    if (len < 1e-7) continue;
    tris++;
    if (id !== "cloth" && n[0] * b.nor[a]! + n[1] * b.nor[a + 1]! + n[2] * b.nor[a + 2]! < 0) { bad++; per[id] = (per[id] ?? 0) + 1; }
  }
  console.log(def.id, { tris, soup: k.soup.solid.length, props: k.props.length, posts: def.posts.length, bad, per });
  expect(bad).toBe(0);
});
