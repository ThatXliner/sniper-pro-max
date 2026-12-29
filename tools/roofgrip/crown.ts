/** Standing still 0.3 m off the crown of a barrel roof: where you are each second for 8 s. `bun tools/roofgrip/crown.ts` */
import * as THREE from "three";
import { barrel } from "./slopes";
import { rig } from "../core";
const H = 10; const out: string[] = [];
for (const r of [1.6, 6]) { const w = barrel(r), y = (z: number) => H - r + Math.sqrt(r * r - z * z);
  const { p, step } = rig(w); p.place(new THREE.Vector3(0, y(0.3) + 0.05, 0.3), -Math.PI / 2, 0); const at: string[] = [];
  for (let s = 1; s <= 8; s++) { step(60); at.push(`${s}s:${p.pos.z.toFixed(2)}${p.grounded ? "" : "(air)"}`); }
  out.push(`r=${r}  z from 0.30 → ${at.join(" ")}  y ${(p.pos.y).toFixed(1)}`); }
console.log(out.join("\n")); process.exit(0);
