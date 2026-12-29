/** How far you creep downhill holding still on a slope, every 2 s for 10 s, per stance. `bun tools/roofgrip/creep.ts` */
import * as THREE from "three";
import { plane } from "./slopes";
import { rig } from "../core";
const HZ = 60, H = 10;
for (const deg of [21, 31, 35, 45]) {
  const w = plane(deg, 60); const row: string[] = [];
  for (const stance of ["stand", "crouch", "prone", "scoped"] as const) {
    const { p, tap, down } = rig(w); p.place(new THREE.Vector3(0, H + 0.05, 0), -Math.PI / 2, 0);
    if (stance === "crouch") tap("slide"); if (stance === "prone") tap("dive");
    const z0 = p.pos.z, at: number[] = [];
    for (let i = 1; i <= 10 * HZ; i++) { p.update(1 / HZ, { down, take: (a: string) => (a === "slide" && stance === "crouch" && i === 1) || (a === "dive" && stance === "prone" && i === 1), axis: () => 0 } as never, stance === "scoped" ? 1 : 0, 1); if (i % (2 * HZ) === 0) at.push(p.pos.z - z0); }
    row.push(`${stance}: ${at.map((d) => d.toFixed(2)).join(" ")}`);
  }
  console.log(`${deg}° (rise/run ${Math.tan(deg * Math.PI / 180).toFixed(2)}, predicted 0.6·sin·cos = ${(0.6 * Math.sin(deg * Math.PI / 180) * Math.cos(deg * Math.PI / 180)).toFixed(3)} m/s)\n  ${row.join("\n  ")}`);
}
process.exit(0);
