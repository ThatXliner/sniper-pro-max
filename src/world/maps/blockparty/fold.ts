import type { Batch, Kit } from "../../kit";
import { surfaceAlbedo, surfaceOf, type SurfaceId } from "../../surfaces";
import { BORROWED, SHEET } from "./sheet";

/*
 * A map this full of different things was twice the download of any other. So what's used once, or only across a street, is drawn as something else the map already has, in the colour it was.
 * This is only how it looks: what it sounds like and how light bounces off it come from the soup, which nothing in here touches.
 */
const STANDS_IN: Partial<Record<SurfaceId, SurfaceId>> = {
  asphalt: "tarmac", tarRoof: "tarmac", soil: "leafLitter", tanBrick: "oldBrick", thatch: "cloth", slate: "blocks", slab: "concrete", granite: "concrete", ochre: "limewash", blue: "limewash",
  plating: "panel", corrugated: "profile", shutter: "profile", siding: "wood", /* its bumps are plaster's, and too big for a window */ pane: "glass", woodLight: "wood", whiteTile: "marble",
};
/** Adds one lot of triangles to another, with its grain kept to the same size and its colour made up for. */
function into(to: Batch, from: Batch, a: SurfaceId, b: SurfaceId) {
  const base = to.pos.length / 3, scale = surfaceOf(b).tile / surfaceOf(a).tile, was = surfaceAlbedo(a), is = surfaceAlbedo(b), /* a red brick made up all the way to a tan one comes out pink where its mortar was grey */ gain = (0.3 * was[0]! + 0.6 * was[1]! + 0.1 * was[2]!) / (0.3 * is[0]! + 0.6 * is[1]! + 0.1 * is[2]!), by = was.map((c, i) => (a === "tanBrick" ? (c / is[i]! + gain) / 2 : c / is[i]!));
  for (const v of from.pos) to.pos.push(v); for (const v of from.nor) to.nor.push(v); for (const v of from.uv) to.uv.push(v * scale); for (let i = 0; i < from.col.length; i++) to.col.push(from.col[i]! * by[i % 3]!); for (const i of from.idx) to.idx.push(base + i);
}
/** Only the corners something is still drawn from. More than a quarter belong to faces that were taken out. */
function tidy(b: Batch): Batch {
  const at = new Int32Array(b.pos.length / 3).fill(-1), out: Batch = { pos: [], nor: [], uv: [], col: [], idx: [], ...(b.fade && { fade: [] }), ...(b.free && { free: [] }) }; let n = 0;
  for (const i of b.idx) { if (at[i]! < 0) { at[i] = n++; for (let a = i * 3; a < i * 3 + 3; a++) { out.pos.push(b.pos[a]!); out.nor.push(b.nor[a]!); out.col.push(b.col[a]!); } out.uv.push(b.uv[i * 2]!, b.uv[i * 2 + 1]!); if (b.fade) out.fade!.push(b.fade[i] ?? 2); if (b.free) out.free!.push(b.free[i] ?? 0); } out.idx.push(at[i]!); }
  return out;
}
/** From a sheet of pictures other maps use to the copy of it on ours. Everything there's 2048 across. */
function onto(to: Batch, from: Batch, name: keyof typeof BORROWED) {
  const { from: [w, h], to: [x, y, W, H] } = BORROWED[name], base = to.pos.length / 3, gain = name === "signs" ? surfaceOf("signs").gain! / surfaceOf("party").gain! : 1;
  for (const v of from.pos) to.pos.push(v); for (const v of from.nor) to.nor.push(v); for (const c of from.col) to.col.push(c * gain); for (let i = 0; i < from.uv.length; i += 2) to.uv.push((x + ((from.uv[i]! * 2048) / w) * W) / SHEET[0], 1 - (y + (((1 - from.uv[i + 1]!) * 2048) / h) * H) / SHEET[1]);
  for (let i = 0; i < from.pos.length / 3; i++) to.fade!.push(from.fade?.[i] ?? 1); for (const i of from.idx) to.idx.push(base + i);
}
export function fold(k: Kit) {
  const out = new Map([...k.batches].map(([s, b]) => [s, tidy(b)] as const).filter(([, b]) => b.idx.length));
  for (const [a, b] of Object.entries(STANDS_IN) as [SurfaceId, SurfaceId][]) { const from = out.get(a), to = out.get(b); if (from && to) { into(to, from, a, b); out.delete(a); } }
  const party = out.get("party"); if (party) for (const s of Object.keys(BORROWED) as (keyof typeof BORROWED)[]) { const from = out.get(s); if (from) { onto(party, from, s); out.delete(s); } }
  const walls = out.get("murals"), ink = out.get("partyink"); if (walls && ink) { const base = ink.pos.length / 3; for (const q of ["pos", "nor", "uv", "col"] as const) for (const v of walls[q]) ink[q].push(v); for (const v of walls.fade!) ink.fade!.push(v); for (const i of walls.idx) ink.idx.push(base + i); out.delete("murals"); } // the same place on ours
  k.batches = out; for (const p of k.props) if (!p.id.startsWith("party/")) p.id = `party/${p.id}` as typeof p.id;
}
