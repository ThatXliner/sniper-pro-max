import type { Kit } from "../../kit";
import type { V3 } from "../../parts/mesh";
import * as V from "../../parts/vehicles";
import { without } from "./layers";

/*
 * Vehicles that stand on the ground, less the backs of their tyres: those face each other underneath, a hand off the road.
 */
const grounded = <O>(draw: (k: Kit, p: V3, yaw?: number, o?: O) => void) => (k: Kit, p: V3, yaw = 0, o?: O) => { const c = Math.cos(yaw), s = Math.sin(yaw), x = (q: V3) => (q[0] - p[0]) * c - (q[2] - p[2]) * s, back = (surf: string, a: V3, b: V3, d: V3) => { if (surf !== "tyre") return false; const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const, w = [d[0] - a[0], d[1] - a[1], d[2] - a[2]] as const, n: V3 = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; return (n[0] * c - n[2] * s) * Math.sign(x(a)) < -0.3 * Math.hypot(...n); }; without(k, () => draw(k, p, yaw, o), () => back); };
export const car = grounded(V.car), van = grounded(V.van), boxTruck = grounded(V.boxTruck), bus = grounded(V.bus);
