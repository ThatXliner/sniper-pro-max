import * as THREE from "three";
import { slanted } from "./slant";
import { front, FARTHEST, MANY, type Cracks } from "../game/cracks";
import { dice } from "../game/panes";
import type { Ice } from "../world/kit";
import { lit } from "./lighting";

/** Ways the cracks can run, two by two on one picture this many dots wide. */
const KINDS = 4, DOTS = 1024;
/** Metres either side of a crack that the picture knows how far it is to it, and the longest way along one it can tell. */
const NEAR = 0.12, LONG = FARTHEST * 1.4;
/** As many holes as one map's ice can have. */
const HOLES = 8;

/** The cracks round a hit, as a picture that says for each dot how far off the nearest one is, how far along that is from the hit, how much its broken face shines there and which side of it that is. Lines drawn from that stay sharp with your nose on the ice. */
function pattern() {
  const half = DOTS / 2, a = new Uint8Array(DOTS * DOTS * 4), per = half / (2 * FARTHEST);
  for (let kind = 0; kind < KINDS; kind++) {
    const roll = dice(kind, 31, new THREE.Vector3(1, 2, 3)), ox = (kind % 2) * half, oz = (kind >> 1) * half, off = new Float32Array(half * half).fill(NEAR), far = new Float32Array(half * half).fill(LONG), face = new Float32Array(half * half);
    const line = (x0: number, z0: number, l0: number, x1: number, z1: number, l1: number, shine: number) => {
      const dx = x1 - x0, dz = z1 - z0, L = dx * dx + dz * dz || 1e-9, lo = (v: number) => Math.max(1, Math.floor((v - NEAR + FARTHEST) * per)), hi = (v: number) => Math.min(half - 2, Math.ceil((v + NEAR + FARTHEST) * per));
      for (let j = lo(Math.min(z0, z1)); j <= hi(Math.max(z0, z1)); j++) for (let i = lo(Math.min(x0, x1)); i <= hi(Math.max(x0, x1)); i++) { const x = (i + 0.5) / per - FARTHEST, z = (j + 0.5) / per - FARTHEST, t = Math.min(1, Math.max(0, ((x - x0) * dx + (z - z0) * dz) / L)), d = Math.hypot(x - x0 - dx * t, z - z0 - dz * t), o = j * half + i; if (d < off[o]!) { off[o] = d; far[o] = l0 + (l1 - l0) * t; face[o] = (x - x0) * dz > (z - z0) * dx ? shine * Math.exp(-d / 0.035) : -1; } }
    };
    // broken up small, since ice never cracks along a ruler
    const jag = (x0: number, z0: number, l0: number, x1: number, z1: number, l1: number, shine: number) => { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.045); let x = x0, z = z0; for (let i = 1; i <= n; i++) { const t = i / n, w = i < n ? 0.016 : 0, u = x0 + (x1 - x0) * t + roll(-w, w), v = z0 + (z1 - z0) * t + roll(-w, w); line(x, z, l0 + (l1 - l0) * (t - 1 / n), u, v, l0 + (l1 - l0) * t, shine); x = u; z = v; } };
    // each runs outward a bit at a time, never quite straight, and now and then one splits off it
    const run = (x: number, z: number, way: number, l: number, end: number, splits: number) => { for (let dir = way; l < end; ) { const s = roll(0.07, 0.24), u = x + Math.cos(dir) * s, v = z + Math.sin(dir) * s; jag(x, z, l, u, v, l + s, Math.max(0, roll(-0.5, 1))); x = u; z = v; l += s; dir = way + (dir - way) * 0.4 + roll(-0.5, 0.5); if (splits && roll() < 0.3) run(x, z, dir + (roll() < 0.5 ? -1 : 1) * roll(0.45, 1), l, Math.min(LONG, l + roll(0.2, 0.9)), splits - 1); } };
    const arms = 6 + kind % 3, turn = roll(0, 6), ways = Array.from({ length: arms }, (_, i) => turn + ((i + roll(-0.3, 0.3)) / arms) * Math.PI * 2); ways.forEach((w, i) => run(0, 0, w, 0, FARTHEST * (i % 2 ? roll(0.4, 0.75) : roll(0.8, 1)), 2));
    // short ones across from arm to arm, close in
    for (const r of [0.09, 0.2, 0.36]) ways.forEach((w, i) => { if (roll() < 0.5) return; const next = ways[(i + 1) % arms]! + (i === arms - 1 ? Math.PI * 2 : 0), q = r * roll(0.85, 1.15); jag(Math.cos(w) * r, Math.sin(w) * r, r * 1.5, Math.cos(next) * q, Math.sin(next) * q, r * 1.7, roll(0.2, 1)); });
    for (let j = 0; j < half; j++) for (let i = 0; i < half; i++) { const o = j * half + i, n = ((j + oz) * DOTS + i + ox) * 4; a[n] = (off[o]! / NEAR) * 255; a[n + 1] = Math.min(1, far[o]! / LONG) * 255; a[n + 2] = Math.max(0, face[o]!) * 255; a[n + 3] = face[o]! < 0 ? 255 : 0; }
  }
  const t = new THREE.DataTexture(a, DOTS, DOTS); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; slanted(t, 8); t.needsUpdate = true; return t;
}
let picture: THREE.DataTexture | null = null;

const f = (v: number) => v.toFixed(3);
/** The cracks in a map's thin ice: one draw call for all of them, and none before the first. */
export class CracksDrawn {
  private mesh: THREE.InstancedMesh | null = null; private grown = new Float32Array(MANY * 4); private edge = new Float32Array(MANY * 4); private who: Cracks | null = null; private turn = -1; private m = new THREE.Matrix4();
  constructor(readonly sheets: readonly Ice[], group: THREE.Group) {
    if (!sheets.length) return; const holes = sheets.flatMap((s) => s.holes ?? []), /* eight corners just outside a circle, which is less of it to draw than a square */ geo = new THREE.CircleGeometry(1 / Math.cos(Math.PI / 8), 8).rotateX(-Math.PI / 2);
    geo.setAttribute("fade", new THREE.BufferAttribute(new Float32Array(geo.getAttribute("position").count).fill(1), 1)); for (const [name, a] of [["grown", this.grown], ["edge", this.edge]] as const) geo.setAttribute(name, new THREE.InstancedBufferAttribute(a, 4).setUsage(THREE.DynamicDrawUsage));
    const mat = lit(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, transparent: true, depthWrite: false }), "prop", { decal: true, uniforms: { uCracks: { value: (picture ??= pattern()) }, uHoles: { value: Array.from({ length: HOLES }, (_, i) => new THREE.Vector3(...(holes[i] ?? [0, 0, 0]))) } }, extraFragment: `
      { vec2 at = vSpmPos.xz, m = vSpmObj.xz * vGrown.x; if ( at.x < vEdge.x || at.x > vEdge.y || at.y < vEdge.z || at.y > vEdge.w ) discard;
        for ( int i = 0; i < ${HOLES}; i ++ ) if ( distance( at, uHoles[ i ].xy ) < uHoles[ i ].z ) discard;
        vec4 t = texture2D( uCracks, ( m / ${f(2 * FARTHEST)} + 0.5 + vec2( mod( vGrown.z, 2.0 ), floor( vGrown.z * 0.5 ) ) ) * 0.5 );
        float off = t.r * ${f(NEAR)}, open = clamp( 1.0 - t.g * ${f(LONG)} / vGrown.y, 0.0, 1.0 ), dot1 = max( length( fwidth( m ) ) * 0.7, 0.0005 ), rough = spmNoise( vSpmPos * 21.0 ), wide = 0.0095 * pow( open, 0.8 ) * min( 1.0, 0.5 + vGrown.y * 0.4 ) * ( 0.35 + 1.1 * rough );
        float line = clamp( ( wide - off ) / dot1 + 0.5, 0.0, 1.0 ) * min( 1.0, 2.0 * wide / dot1 ), under = t.a * smoothstep( wide + 0.022, wide, off ) * open * 0.5, r = length( m ), hurt = 0.09 + 0.1 * vGrown.y;
        /* crushed white where it was hit, in splinters that point away from there */
        float splinters = spmNoise( vec3( atan( m.y, m.x ) * 5.0, r * 5.0, vGrown.z * 7.0 ) ), crush = smoothstep( 1.0, 0.45, r / ( hurt * ( 0.45 + 1.1 * splinters ) ) ) * ( 0.7 + 0.3 * spmNoise( vSpmPos * 70.0 ) );
        float white = max( max( line, crush ), t.b * smoothstep( 0.0, 0.35, open ) * ( 0.45 + 0.4 * rough ) );
        diffuseColor.rgb = mix( vec3( 0.12, 0.25, 0.3 ), mix( vec3( 0.82, 0.93, 1.0 ), vec3( 1.0 ), max( line, crush ) ), white / max( white + under * ( 1.0 - white ), 0.001 ) ); diffuseColor.a *= white + under * ( 1.0 - white ); if ( diffuseColor.a < 0.01 ) discard; }` });
    const inner = mat.onBeforeCompile; mat.onBeforeCompile = (s, r) => { inner.call(mat, s, r); s.vertexShader = `attribute vec4 grown; attribute vec4 edge; varying vec4 vGrown; varying vec4 vEdge;\n${s.vertexShader}`.replace("#include <begin_vertex>", "#include <begin_vertex>\n vGrown = grown; vEdge = edge;"); s.fragmentShader = `varying vec4 vGrown; varying vec4 vEdge; uniform sampler2D uCracks; uniform vec3 uHoles[ ${HOLES} ];\n${s.fragmentShader}`; };
    const mesh = (this.mesh = new THREE.InstancedMesh(geo, mat, MANY)); mesh.name = "cracks"; mesh.count = 0; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.renderOrder = -1; mesh.matrixAutoUpdate = mesh.frustumCulled = false; group.add(mesh);
  }
  /** Draws them as they are now. A match and a clip of it each have their own, and whoever is about to draw shows theirs. */
  show(who: Cracks) {
    const { mesh, grown, edge, m } = this; if (!mesh || (who === this.who && who.turn === this.turn)) return; this.who = who; this.turn = who.turn; mesh.count = who.all.length;
    who.all.forEach((c, i) => {
      // which way it runs goes by where it is, so everybody sees the same one
      const { p, sheet } = c, n = Math.abs(Math.round(p.x * 100) * 73 + Math.round(p.z * 100) * 151), now = front(c), size = Math.min(FARTHEST, now + NEAR); m.makeRotationY(n % 6.283).scale(S.set(size, 1, size)).setPosition(p.x, sheet.y + 0.006, p.z).toArray(mesh.instanceMatrix.array, i * 16);
      grown[i * 4] = size; grown[i * 4 + 1] = now; grown[i * 4 + 2] = n % KINDS; edge[i * 4] = sheet.x[0]; edge[i * 4 + 1] = sheet.x[1]; edge[i * 4 + 2] = sheet.z[0]; edge[i * 4 + 3] = sheet.z[1];
    });
    mesh.instanceMatrix.needsUpdate = true; for (const k of ["grown", "edge"]) mesh.geometry.getAttribute(k).needsUpdate = true;
  }
}
const S = new THREE.Vector3();
