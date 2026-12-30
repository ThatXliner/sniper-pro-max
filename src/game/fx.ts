import type { Seen } from "../engine/seen";
import * as THREE from "three";
import { bits, FIRE_GLSL, fire } from "../engine/fire";
import { LAYER, everywhere, lit, shared, GI_GLSL } from "../engine/lighting";
import type { Collision, RayHit } from "../engine/world";
import { surfaceOf, type Impact } from "../world/surfaces";
import { CHUNKS, Chunks, around, bounce, chunksOff, lump, shove, stuffOf, tumble } from "./blast";
import type { Thrown } from "./bullets";
import { splinters } from "./splinters";
import { Rings } from "../engine/rings";
import type { Water } from "./water";
import { dice } from "./panes";
import { r2 } from "../net/protocol";

const N = 1400, /** the one particle kept for a laser's dot, out of the round everything else takes turns in */ DOT = N - 1, TRAILS = 90, HOLES = 160, BITS = 220, RODS = 6, /** seconds a ramrod stays where it landed */ STUCK = 9;
/** Seconds something thrown off a hit flies before it hangs, and how long what comes off a headshot does. */
const AWAY = 0.03, POP = 0.083;
/** Used again for every hit. */
const S1 = new THREE.Vector3(), S2 = new THREE.Vector3(), S3 = new THREE.Vector3(), S4 = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), C1 = new THREE.Color(), C2 = new THREE.Color(), M1 = new THREE.Matrix4(), Q1 = new THREE.Quaternion(), NEAR: RayHit[] = [];
interface P { life: number; max: number; pos: THREE.Vector3; vel: THREE.Vector3; size: number; grow: number; color: THREE.Color; alpha: number; drag: number; grav: number; glow: number; stretch: number; rot: number; /** seconds it hangs in the air once it's a frame or so on its way */ hang: number; /** thousands of kelvin a ball of fire starts at, or 0 for anything else. The rest is only for those: seconds it takes to cool to a third, how fast it floats up in the end, how far it rolls over and round what, and how much of its glow shows without any smoke */ heat: number; cool: number; rise: number; from: THREE.Vector3; roll: THREE.Vector3; bare: number }
interface Bit { pos: THREE.Vector3; vel: THREE.Vector3; q: THREE.Quaternion; w: THREE.Vector3; life: number; size: THREE.Vector3; kind: number; tink: boolean; hang: number; /** it lies where it came to rest, until something shoves it */ still: boolean; matrix: THREE.Matrix4 }

const DUST: Record<Impact, [number, number]> = { stone: [0xd9c4a5, 0xb79f80], wood: [0xa9835a, 0x6d4d31], metal: [0xffc27a, 0x99a0a8], cloth: [0xe8dcc6, 0xcbb890], sand: [0xdfc094, 0xb79264], tile: [0xe6dccd, 0xb9aa98], ice: [0xeaf6ff, 0xa9d4f2] };

/** Everything short-lived: puffs, sparks, tracers, bullet holes, casings, visor shards. All pooled, a draw call each. */
export class Fx {
  readonly group = new THREE.Group();
  readonly flash = new THREE.PointLight(0xffb066, 0, 14, 1.6);
  private ps: P[] = Array.from({ length: N }, () => ({ life: 0, max: 1, pos: new THREE.Vector3(), vel: new THREE.Vector3(), size: 1, grow: 0, color: new THREE.Color(), alpha: 1, drag: 0, grav: 0, glow: 0, stretch: 0, rot: 0, hang: 0, heat: 0, cool: 1, rise: 0, from: new THREE.Vector3(), roll: new THREE.Vector3(), bare: 0 }));
  private pi = 0; private lit = false; private geo = new THREE.InstancedBufferGeometry();
  private a = { pos: new Float32Array(N * 4), vel: new Float32Array(N * 4), col: new Float32Array(N * 4), misc: new Float32Array(N * 2) };
  private trails: THREE.InstancedBufferGeometry; private ti = 0; private ta = new Float32Array(TRAILS * 3); private tb = new Float32Array(TRAILS * 3); private tc = new Float32Array(TRAILS * 4); private tt = new Float32Array(TRAILS * 2);
  private holes: THREE.InstancedMesh; private hi = 0;
  private bits: Bit[] = []; private bi = 0; private bitMeshes: THREE.InstancedMesh[] = [];
  /** Colors belong to the simulation slots. Each mesh packs its own live instances in slot order. */
  private dyes = new Float32Array((BITS + CHUNKS) * 3).fill(1);
  private chunks: Chunks; /** the last blast still lighting things up: where, how big and seconds since */ private blaze = { p: new THREE.Vector3(), k: 0, t: 9 };
  private rods: { mesh: THREE.Mesh; life: number; /** seconds since it stuck, or -1 in the air */ stuck: number; lie: THREE.Quaternion }[] = []; private ri = 0;
  onTink: (p: THREE.Vector3) => void = () => {}; /** whether something there may move away, so a mark would be left hanging in the air */ loose: (p: THREE.Vector3) => boolean = () => false;
  /** what the map looks like, so marks go on that and not on the plainer shape that stops bullets */ seen: Seen | null = null; /** where there's water for things to fall into */ water: Water | null = null; private rings = new Rings();

  constructor(private world: Collision) {
    const quad = new THREE.PlaneGeometry(1, 1);
    this.geo.index = quad.index; this.geo.setAttribute("position", quad.attributes.position!);
    const inst = (g: THREE.InstancedBufferGeometry, n: string, arr: Float32Array, k: number) => { const at = new THREE.InstancedBufferAttribute(arr, k); at.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, at); };
    inst(this.geo, "iPos", this.a.pos, 4); inst(this.geo, "iVel", this.a.vel, 4); inst(this.geo, "iCol", this.a.col, 4); inst(this.geo, "iMisc", this.a.misc, 2);
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { ...shared, ...fire }, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `attribute vec4 iPos; attribute vec4 iVel; attribute vec4 iCol; attribute vec2 iMisc; varying vec2 vQ; varying vec4 vC; varying float vG; varying vec3 vL; varying mat3 vT; varying float vSeed; ${GI_GLSL}
        /* the turn that takes you round r by as much as it's long */
        mat3 about( vec3 r ) { float a = length( r ); vec3 n = r / max( a, 1e-4 ); float c = cos( a ), s = sin( a ); mat3 x = mat3( 0.0, n.z, -n.y, -n.z, 0.0, n.x, n.y, -n.x, 0.0 ); return mat3( c ) + s * x + ( 1.0 - c ) * outerProduct( n, n ); }
        void main() { vQ = position.xy * 2.0; vC = iCol; vG = iMisc.x; vSeed = iMisc.y; vT = mat3( 1.0 ); vL = vec3( 0.0 ); if ( iCol.a <= 0.0 ) { gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 ); return; }
          if ( vG <= 0.0 ) vL = spmGiFlat( iPos.xyz ); if ( vG < 0.0 ) vT = transpose( mat3( viewMatrix ) * about( iVel.xyz ) ); vec4 mv = viewMatrix * vec4( iPos.xyz, 1.0 ); vec3 v = mat3( viewMatrix ) * iVel.xyz; vec2 o;
          if ( iVel.w > 0.0 ) { vec2 d = length( v.xy ) > 1e-4 ? normalize( v.xy ) : vec2( 0, 1 ); o = d * position.y * ( iPos.w + length( v.xy ) * iVel.w ) + vec2( d.y, -d.x ) * position.x * iPos.w; }
          else { float c = cos( iMisc.y ), s = sin( iMisc.y ); o = mat2( c, s, -s, c ) * position.xy * iPos.w; }
          mv.xy += o; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying vec2 vQ; varying vec4 vC; varying float vG; varying vec3 vL; varying mat3 vT; varying float vSeed; ${FIRE_GLSL}
        float h( vec2 p ) { return fract( sin( dot( p, vec2( 12.98, 78.23 ) ) ) * 43758.54 ); } float n( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( h( i ), h( i + vec2( 1, 0 ) ), f.x ), mix( h( i + vec2( 0, 1 ) ), h( i + vec2( 1, 1 ) ), f.x ), f.y ); }
        void main() { float r = length( vQ ); if ( vG > 0.0 ) { float a = smoothstep( 1.0, 0.1, r ); gl_FragColor = vec4( vC.rgb * vG * a * vC.a, 0.0 ); return; }
          if ( vG < 0.0 ) { gl_FragColor = spmFire( vQ, vT, vSeed, vC.r, vC.g, vC.a, vC.b, vL ); return; }
          float t = n( vQ * 2.0 + vSeed * 7.0 ) * 0.6 + n( vQ * 5.0 - vSeed * 3.0 ) * 0.4; float a = smoothstep( 1.0, 0.15, r + ( t - 0.5 ) * 0.9 ) * vC.a; gl_FragColor = vec4( vC.rgb * ( vL * 0.42 + 0.02 ) * a, a ); }`,
    });
    const pm = new THREE.Mesh(this.geo, mat); pm.frustumCulled = false; pm.renderOrder = 5; this.geo.instanceCount = N;

    this.trails = new THREE.InstancedBufferGeometry(); this.trails.index = quad.index; this.trails.setAttribute("position", quad.attributes.position!);
    inst(this.trails, "iA", this.ta, 3); inst(this.trails, "iB", this.tb, 3); inst(this.trails, "iC", this.tc, 4); inst(this.trails, "iT", this.tt, 2);
    const tm = new THREE.Mesh(this.trails, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uTime: shared.uTime },
      vertexShader: `attribute vec3 iA; attribute vec3 iB; attribute vec4 iC; attribute vec2 iT; varying vec2 vQ; varying vec4 vC; varying vec3 vP; varying float vT;
        void main() { vQ = vec2( position.x * 2.0, position.y + 0.5 ); vC = iC; vT = iT.y; vec3 p = mix( iA, iB, vQ.y ); vP = p; vec3 d = normalize( iB - iA + 1e-5 ), e = normalize( cameraPosition - p ); vec3 s = normalize( cross( d, e ) );
          float dist = length( cameraPosition - p ); p += s * position.x * max( iT.x, dist * 0.0012 ); gl_Position = iC.a <= 0.0 ? vec4( 2.0 ) : projectionMatrix * viewMatrix * vec4( p, 1.0 ); }`,
      fragmentShader: `varying vec2 vQ; varying vec4 vC; varying vec3 vP; varying float vT; uniform float uTime;
        float h( vec3 p ) { p = fract( p * 0.3183 + 0.1 ); p *= 17.0; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); } float n( vec3 x ) { vec3 i = floor( x ), f = fract( x ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( mix( h( i ), h( i + vec3( 1, 0, 0 ) ), f.x ), mix( h( i + vec3( 0, 1, 0 ) ), h( i + vec3( 1, 1, 0 ) ), f.x ), f.y ), mix( mix( h( i + vec3( 0, 0, 1 ) ), h( i + vec3( 1, 0, 1 ) ), f.x ), mix( h( i + vec3( 0, 1, 1 ) ), h( i + vec3( 1 ) ), f.x ), f.y ), f.z ); }
        void main() { float e = 1.0 - abs( vQ.x ); if ( vT > 0.5 ) { float w = n( vP * 1.7 + vec3( 0, -uTime * 0.5, 0 ) ); float a = e * vC.a * smoothstep( 0.15, 0.75, w ) * smoothstep( 0.0, 0.03, vQ.y ); gl_FragColor = vec4( vC.rgb * a, a * 0.6 ); }
          else { float a = e * e * vC.a * smoothstep( 0.0, 0.9, vQ.y ); gl_FragColor = vec4( vC.rgb * a, 0.0 ); } }`,
    }));
    tm.frustumCulled = false; tm.renderOrder = 6; this.trails.instanceCount = TRAILS;

    const hole = new THREE.MeshStandardMaterial({ color: 0x120e0a, roughness: 1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    lit(hole, "prop", { extraFragment: `vec2 hq = vSpmObj.xy * 2.0; float hr = length( hq ), ha = atan( hq.y, hq.x ); float rag = 0.12 * sin( ha * 5.0 ) + 0.08 * sin( ha * 11.0 + 2.0 ); float core = smoothstep( 0.32, 0.22, hr ), halo = smoothstep( 1.0 + rag, 0.25, hr ); diffuseColor.rgb = mix( vec3( 0.32, 0.27, 0.21 ), diffuseColor.rgb, core ); diffuseColor.a *= max( core, halo * 0.55 );` });
    this.holes = new THREE.InstancedMesh(quad, hole, HOLES); this.holes.frustumCulled = false; this.holes.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const zero = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < HOLES; i++) this.holes.setMatrixAt(i, zero);

    const brass = lit(new THREE.MeshStandardMaterial({ color: 0xd8a03c, metalness: 1, roughness: 0.28 }), "prop");
    const shell = new THREE.CylinderGeometry(0.5, 0.5, 1, 10, 4).toNonIndexed(), y = shell.attributes.position!, red = new THREE.Color(0xa3271b), gold = new THREE.Color(0xd8a03c), tint = new Float32Array(y.count * 3);
    for (let i = 0; i < y.count; i++) { const t = i - (i % 3); (y.getY(t) + y.getY(t + 1) + y.getY(t + 2) < -0.75 ? gold : red).toArray(tint, i * 3); } shell.setAttribute("color", new THREE.BufferAttribute(tint, 3));
    const plastic = lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45 }), "prop");
    const glass = lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.06, metalness: 0.1, emissive: 0x2c2418, emissiveIntensity: 0.6, transparent: true, opacity: 0.78, side: THREE.DoubleSide }), "prop"), shard = lit(new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.15, emissive: 0xff2350, emissiveIntensity: 5 }), "prop"),
      // each chip and each sliver of glass has a colour of its own. Handed over as a corner colour it takes the shotgun shells' shader, where three's own way would build another
      chip = lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), "prop"), rock = lump(), sliver = new THREE.TetrahedronGeometry(0.6);
    rock.setAttribute("color", new THREE.InstancedBufferAttribute(new Float32Array((BITS + CHUNKS) * 3), 3).setUsage(THREE.DynamicDrawUsage));
    sliver.setAttribute("color", new THREE.InstancedBufferAttribute(new Float32Array(BITS * 3), 3).setUsage(THREE.DynamicDrawUsage));
    this.bitMeshes = [new THREE.InstancedMesh(new THREE.CylinderGeometry(0.5, 0.5, 1, 10), brass, BITS), new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.6), shard, BITS), new THREE.InstancedMesh(rock, chip, BITS + CHUNKS), new THREE.InstancedMesh(shell, plastic, BITS), new THREE.InstancedMesh(sliver, glass, BITS)];
    for (const m of this.bitMeshes) { m.count = 0; m.frustumCulled = false; m.layers.enable(LAYER.dynShadow); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); }
    for (let i = 0; i < BITS; i++) this.bits.push({ pos: new THREE.Vector3(), vel: new THREE.Vector3(), q: new THREE.Quaternion(), w: new THREE.Vector3(), life: 0, size: new THREE.Vector3(), kind: 0, tink: false, hang: 0, still: false, matrix: new THREE.Matrix4() });
    this.chunks = new Chunks(world, (i, p, q, size) => { if (size > 0) this.drawBit(2, BITS + i, M1.compose(p, q, S1.setScalar(size))); }, (p, k) => this.flame(p, S1.set(0, 0.3, 0), { size: k * 1.5, grow: -0.08, life: 0.28, heat: 2.2, cool: 0.3, alpha: 0, bare: 0.45 }));
    // a musket's ramrod, tip at the origin and pointing along z. Twice as thick as it is in the hand, or nobody would see it
    const rod = new THREE.LatheGeometry([[0, 0], [0.018, 0], [0.021, 0.014], [0.012, 0.045], [0.0105, 1.02], [0, 1.02]].map(([x, y]) => new THREE.Vector2(x, y)), 10).rotateX(-Math.PI / 2), steel = lit(new THREE.MeshStandardMaterial({ color: 0xd2d4d6, metalness: 0.3, roughness: 0.35, side: THREE.DoubleSide }), "prop");
    for (let i = 0; i < RODS; i++) { const mesh = new THREE.Mesh(rod, steel); mesh.visible = false; mesh.layers.enable(LAYER.dynShadow); this.rods.push({ mesh, life: 0, stuck: -1, lie: new THREE.Quaternion() }); }
    this.flash.layers = everywhere(); this.group.add(pm, tm, this.rings.mesh, this.holes, ...this.bitMeshes, ...this.rods.map((r) => r.mesh), this.flash);
  }

  emit(o: Partial<Omit<P, "color" | "pos" | "vel" | "life">> & { pos: THREE.Vector3; vel?: THREE.Vector3; color: number; life: number }) {
    const p = this.ps[this.pi]!; this.pi = (this.pi + 1) % DOT;
    p.pos.copy(o.pos); if (o.vel) p.vel.copy(o.vel); else p.vel.set(0, 0, 0);
    p.life = p.max = o.life; p.size = o.size ?? 0.2; p.grow = o.grow ?? 0; p.color.set(o.color); p.alpha = o.alpha ?? 1; p.drag = o.drag ?? 1; p.grav = o.grav ?? 0; p.glow = o.glow ?? 0; p.stretch = o.stretch ?? 0; p.rot = Math.random() * 6.28; p.hang = o.hang ?? 0; p.heat = 0;
  }
  /** A ball of fire at `from`, setting off at `v`. Where it is depends only on how old it is, so it goes the same way at any frame rate. */
  private flame(from: THREE.Vector3, v: THREE.Vector3, o: { size: number; /** metres it swells by */ grow: number; life: number; heat: number; cool: number; alpha: number; bare: number; drag?: number; rise?: number; seed?: number }, roll?: THREE.Vector3) {
    const p = this.ps[this.pi]!; this.pi = (this.pi + 1) % DOT; p.from.copy(from); p.pos.copy(from); p.vel.copy(v); p.life = p.max = o.life; p.size = o.size; p.grow = o.grow; p.alpha = o.alpha; p.drag = o.drag ?? 1; p.rise = o.rise ?? 0; p.heat = o.heat; p.cool = o.cool; p.bare = o.bare; p.rot = o.seed ?? Math.random() * 6.28; if (roll) p.roll.copy(roll); else p.roll.set(0, 0, 0); p.glow = -1; p.stretch = p.hang = 0;
  }
  /** Fire that boils up out of a blast, rolls over itself, goes out and leaves its smoke. `k` is 1 for a grenade. The same blast looks the same to everybody, since its own place throws the dice. */
  fireball(p: THREE.Vector3, k: number, roll: ReturnType<typeof dice>, room = 9) {
    const n = Math.round(8 + 9 * k);
    for (let i = 0; i < n; i++) {
      // the first few are the middle and go up through it. The rest are flung out round them, and curl outward and down as they slow
      const mid = i < n * 0.35, a = i * 2.4 + roll(-0.4, 0.4), c = Math.cos(a), s = Math.sin(a), out = mid ? roll(0, 0.7) : roll(1.6, 4.4), up = mid ? roll(4.4, 9.5) : roll(2.7, 5.8), drag = 3.4, hot = mid ? roll(4.4, 5.6) : roll(3.2, 4.6), size = roll(0.44, 0.74) * k;
      S1.set(c * out, up, s * out).multiplyScalar(k); const far = this.world.cast(p, S2.copy(S1).normalize(), room)?.distance ?? room, most = S1.length() / drag; if (most > far - size * 0.5) S1.multiplyScalar(Math.max(0.1, far - size * 0.5) / most);
      this.flame(S2.copy(p).addScaledVector(S1, 0.02).setY(p.y + size * 0.35), S1, { size, grow: roll(0.65, 1.25) * k, life: roll(1.5, 2.5) * (0.4 + 0.6 * k), heat: hot, cool: roll(0.25, 0.4) * (0.55 + 0.45 * k), alpha: 0.6, bare: 0.34, drag, rise: mid ? 1.5 : 1.1, seed: roll(0, 6.28) }, S3.set(s, 0, -c).multiplyScalar(mid ? roll(-0.8, 0.8) : -roll(1.4, 2.6)));
    }
    Object.assign(this.blaze, { k, t: 0 }).p.copy(p).y += 0.7 * k;
  }
  private rv(s: number, out = new THREE.Vector3()) { return out.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(2 * s); }

  /** `debris` off leaves only the hole: most rounds hit clean, so the dust, sparks and chips are kept for the heavy ones in stone. */
  impact(p: THREE.Vector3, n: THREE.Vector3, kind: Impact, power: number, debris = true) {
    // a hole would be left hanging in the air once the ice is gone
    if (kind !== "cloth" && kind !== "ice") this.hole(p, n, 0.14 + 0.1 * power);
    if (kind === "wood") splinters(this, p, n, power); if (!debris) return;
    const [a, b] = DUST[kind];
    for (let i = 0; i < 7 * power; i++) this.emit({ pos: p, vel: this.rv(0.9).addScaledVector(n, 1 + Math.random() * 3.4 * power), color: Math.random() < 0.6 ? a : b, life: 0.5 + Math.random() * 0.8, size: 0.12, grow: 1.1, alpha: 0.55, drag: 4, grav: 0.6 });
    const sparks = kind === "metal" ? 14 : kind === "stone" || kind === "tile" ? 4 : 0;
    for (let i = 0; i < bits.of(sparks); i++) this.emit({ pos: p, vel: this.rv(3).addScaledVector(n, 3 + Math.random() * 6), color: 0xffb45e, life: 0.16 + Math.random() * 0.25, size: 0.014, glow: 9, drag: 1.5, grav: 12, stretch: 0.028 });
    if (kind !== "cloth" && kind !== "metal" && kind !== "ice") for (let i = 0; i < bits.of(3 * power); i++) this.bit(2, p, this.rv(1.4).addScaledVector(n, 2 + Math.random() * 3), new THREE.Vector3().setScalar(0.014 + Math.random() * 0.03), 2.5, 0, a);
    // the biggest rounds knock pieces out of it
    if (power > 1.5) { const h = this.world.cast(S1.copy(p).addScaledVector(n, 0.06), S2.copy(n).negate(), 0.2); if (h) { NEAR.length = 0; NEAR.push(h); chunksOff(NEAR, 0.32, this.chunks, this.dye, dice(1, 0, p)); } }
  }
  /** Something went into the water at `p`: `k` is 1 for a rifle's round. A round throws up a thin column, and whatever is `wide`, from 0 to 1, a crown round itself. */
  splash(p: THREE.Vector3, k: number, wide: number) {
    if (!this.water?.rough) this.rings.add(p, k); const tall = Math.sqrt(k), r = Math.random;
    // the drops last until they're back down
    const drop = (up: number, out: number, off: number, size: number) => { const a = r() * 6.283, c = Math.cos(a), s = Math.sin(a); this.emit({ pos: S2.copy(p).add(S3.set(c * off, 0.01, s * off)), vel: S1.set(c * out, up, s * out), color: r() < 0.5 ? 0xffffff : 0xdcecf4, life: Math.min(1.4, (2 * up) / 9.8), size, alpha: 0.85, drag: 0.1, grav: 9.8, stretch: 0.02 + 0.012 * r() }); };
    for (let i = 0, n = bits.of(Math.round(8 + 16 * Math.min(k, 3))); i < n; i++) { const mid = r() > wide; drop(tall * (mid ? 1.6 + 3.2 * r() : 1.1 + 1.5 * r()), tall * (mid ? 0.1 + 0.55 * r() : 0.7 + 1.1 * r()), 0.03 + wide * 0.2 * tall, 0.012 + 0.02 * r() * Math.min(1.4, tall)); }
    // the body of it: white water that goes up in one piece and comes apart
    for (let i = 0, n = Math.round(3 + 4 * Math.min(k, 3)); i < n; i++) { const up = tall * (1 - wide * 0.45) * (0.8 + (3 * i) / n), a = r() * 6.283, out = wide * tall * (0.4 + 0.5 * r()); this.emit({ pos: S2.copy(p).add(S3.set(Math.cos(a) * wide * 0.16, 0.02, Math.sin(a) * wide * 0.16)), vel: S1.set(Math.cos(a) * out, up, Math.sin(a) * out), color: 0xf4f9fc, life: 0.28 + 0.1 * up * r(), size: 0.05 + 0.05 * tall, grow: 0.35 * tall, alpha: 0.5, drag: 1.2, grav: 8, stretch: 0.045 }); }
  }
  private hole(p: THREE.Vector3, n: THREE.Vector3, size: number) {
    if (this.loose(p)) return; const on = this.seen ? this.seen.land(p, n, size) : { p, n, fits: 1 }; if (!on) return;
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), on.n).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.random() * 6));
    this.holes.setMatrixAt(this.hi, new THREE.Matrix4().compose(on.p.clone().addScaledVector(on.n, 0.006), q, new THREE.Vector3().setScalar(size * on.fits))); this.holes.instanceMatrix.needsUpdate = true; this.hi = (this.hi + 1) % HOLES;
  }
  /** All a BB does to a wall. */
  peck(p: THREE.Vector3, n: THREE.Vector3, kind: Impact) {
    if (kind !== "cloth" && kind !== "ice") this.hole(p, n, 0.035);
  }
  /** A BB with no fight left in it, rolling off. */
  roll(p: THREE.Vector3, v: THREE.Vector3) { this.bit(0, p, v, new THREE.Vector3(0.007, 0.007, 0.007), 4); }
  /** A copper ball on its way from `a` to `b`. It's drawn bigger the further off it is, so you can watch it all the way. */
  bead(a: THREE.Vector3, b: THREE.Vector3, away: number, dt: number) {
    const size = 0.006 + away * 0.009; this.emit({ pos: b, color: 0xd8743a, life: dt * 1.6, size: size * 1.3, alpha: 1 }); this.emit({ pos: b, color: 0xffa060, life: dt * 1.6, size, glow: 8 });
    this.trail(a, b, 0xe08a4c, 0.004, 0.16, false, 1.8);
  }
  bit(kind: 0 | 1 | 2 | 3 | 4, p: THREE.Vector3, v: THREE.Vector3, size: THREE.Vector3, life: number, hang = 0, hex = kind === 4 ? 0xe0ac55 : 0xb59b7b) { if (kind === 2 || kind === 4) this.dye(this.bi - BITS, C1.set(hex)); const b = this.bits[this.bi]!; this.bi = (this.bi + 1) % BITS; b.pos.copy(p); b.vel.copy(v); b.size.copy(size); b.life = life; b.hang = hang; b.kind = kind; b.still = false; b.tink = kind === 0 || kind === 3; b.q.random(); this.rv(14, b.w); }

  /** Colours a chunk, or a chip, which come before the chunks. */
  private dye = (i: number, c: THREE.Color) => { c.toArray(this.dyes, (BITS + i) * 3); };

  private drawBit(kind: number, slot: number, matrix: THREE.Matrix4) {
    const mesh = this.bitMeshes[kind]!, i = mesh.count++;
    mesh.setMatrixAt(i, matrix);
    const color = mesh.geometry.attributes.color;
    if (color instanceof THREE.InstancedBufferAttribute) {
      const at = slot * 3;
      color.setXYZ(i, this.dyes[at]!, this.dyes[at + 1]!, this.dyes[at + 2]!);
    }
  }

  /** A bottle going to pieces on somebody: slivers of glass thrown the way the blow went, a spray of what was left in it, and a glitter. */
  shatter(p: THREE.Vector3, d: THREE.Vector3) {
    for (let i = 0; i < bits.of(40); i++) this.bit(4, p, this.rv(2.6).addScaledVector(d, 1 + Math.random() * 4).add(new THREE.Vector3(0, 1.6, 0)), new THREE.Vector3(0.02 + Math.random() * 0.045, 0.008 + Math.random() * 0.016, 0.016 + Math.random() * 0.03), 2.8);
    for (let i = 0; i < bits.of(18); i++) this.emit({ pos: p, vel: this.rv(2.2).addScaledVector(d, 1.5 + 4 * Math.random()), color: 0xfff1c4, life: 0.25 + Math.random() * 0.4, size: 0.02, glow: 6, drag: 2, grav: 7, stretch: 0.012 });
    for (let i = 0; i < 8; i++) this.emit({ pos: p, vel: this.rv(1).addScaledVector(d, 1 + Math.random() * 2.4), color: 0xc9902f, life: 0.3 + Math.random() * 0.3, size: 0.07, grow: 0.8, alpha: 0.4, drag: 4, grav: 2 });
  }
  headshot(p: THREE.Vector3, d: THREE.Vector3, hex: number) {
    for (let i = 0; i < bits.of(26); i++) this.bit(1, p, this.rv(3.2).addScaledVector(d, 2 + Math.random() * 6).add(new THREE.Vector3(0, 2.4, 0)), new THREE.Vector3(0.02 + Math.random() * 0.03, 0.03, 0.008), 3, POP);
    for (let i = 0; i < bits.of(26); i++) this.emit({ pos: p, vel: this.rv(4).addScaledVector(d, 4 * Math.random()), color: hex, life: 0.2 + Math.random() * 0.4, size: 0.03, glow: 7, drag: 3, grav: 5, stretch: 0.02, hang: POP });
    for (let i = 0; i < 9; i++) this.emit({ pos: p, vel: this.rv(0.8).addScaledVector(d, 1 + Math.random() * 3.4), color: 0x4a2a30, life: 0.5 + Math.random() * 0.5, size: 0.16, grow: 1.3, alpha: 0.5, drag: 5 });
    this.emit({ pos: p, color: hex, life: 0.11, size: 0.9, glow: 4, grow: 6 });
  }
  /** What a hit throws off, over whatever dust it raises: a hard white spark, hot streaks the way it was going and, for the end of somebody, a crown of them bursting out round it. `big` makes up for a long way off. */
  strike(p: THREE.Vector3, d: THREE.Vector3, hex: number, { streaks, crown, hold }: { streaks: number; crown: number; hold: number }, big: number) {
    const v = S1, x = S2.set(-d.z, 0, d.x).normalize(), y = S3.crossVectors(x, d), at = S4, out = 0.6 + streaks / 40;
    // you're behind the hit, so what flies straight on is hidden by whoever it came off. Most of it goes out past their sides
    for (let i = 0; i < streaks; i++) { const a = Math.random() * 6.28, wide = 0.25 + Math.random() * 0.6; v.copy(d).addScaledVector(x, Math.cos(a) * wide).addScaledVector(y, Math.sin(a) * wide); this.emit({ pos: at.copy(p).addScaledVector(v, 0.12), vel: v.multiplyScalar((7 + Math.random() * 11) * out), color: i % 3 === 0 ? 0xfff0d0 : i % 3 === 1 ? 0xff9a2c : hex, life: 0.2 + Math.random() * 0.24, size: (0.026 + Math.random() * 0.026) * big, glow: 8, drag: 4, grav: 6, stretch: 0.035, hang: hold }); }
    for (let i = 0; i < crown; i++) { const a = ((i + Math.random() * 0.4) / crown) * 6.28, far = 9 + (i % 2) * 5; v.copy(x).multiplyScalar(Math.cos(a)).addScaledVector(y, Math.sin(a)); this.emit({ pos: at.copy(p).addScaledVector(v, 0.16), vel: v.multiplyScalar(far).addScaledVector(d, 1.5), color: i % 2 ? hex : 0xffb03c, life: 0.2 + Math.random() * 0.08, size: 0.05 * big, glow: 8, drag: 9, stretch: 0.04, hang: hold }); }
    this.emit({ pos: p, color: 0xffffff, life: 0.05 + hold * 0.5, size: (0.16 + 0.009 * (streaks + crown)) * big, glow: 7, grow: 1.5 });
  }
  body(p: THREE.Vector3, d: THREE.Vector3) {
    for (let i = 0; i < 9; i++) this.emit({ pos: p, vel: this.rv(1).addScaledVector(d, Math.random() * 3), color: i % 2 ? 0x5d4f47 : 0x4a2a30, life: 0.4 + Math.random() * 0.4, size: 0.1, grow: 1.1, alpha: 0.5, drag: 5 });
  }
  muzzle(p: THREE.Vector3, d: THREE.Vector3, k: number) {
    for (let i = 0; i < 5; i++) this.flame(S1.copy(p).addScaledVector(d, i * 0.08 * k), S2.copy(d).multiplyScalar(2.5 * k), { size: (0.36 - i * 0.045) * k, grow: 0.12 * k, life: 0.05 + Math.random() * 0.03, heat: 5.4 - i * 0.55, cool: 0.06, alpha: 0, bare: 1.6 });
    for (let i = 0; i < 9 * k; i++) this.emit({ pos: p, vel: this.rv(2).addScaledVector(d, 6 + Math.random() * 12), color: 0xffa040, life: 0.1 + Math.random() * 0.12, size: 0.01, glow: 9, stretch: 0.02, drag: 4 });
    for (let i = 0; i < 6 * k; i++) this.emit({ pos: p, vel: this.rv(0.6).addScaledVector(d, 1 + Math.random() * 4), color: 0xcfc6ba, life: 0.7 + Math.random() * 0.7, size: 0.1, grow: 0.9, alpha: 0.2, drag: 4, grav: -0.4 });
    this.light(S1.copy(p).addScaledVector(d, 0.15), 26 * k);
  }
  /** Blast from a big round rolling dust out along the ground under it, more the lower the gun is. Whatever has none to give stays clean. */
  billow(p: THREE.Vector3, d: THREE.Vector3, reach: number) {
    const floor = this.world.cast(p, new THREE.Vector3(0, -1, 0), reach); if (!floor) return; const kind = surfaceOf(floor.surface).impact; if (kind === "metal" || kind === "cloth" || kind === "ice") return;
    const k = 1 - floor.distance / reach, flat = new THREE.Vector3(d.x, 0, d.z).normalize(), at = floor.point.clone().addScaledVector(flat, 0.9), n = Math.round(26 + 30 * k);
    for (let i = 0; i < n; i++) { const a = (i / n) * 6.28 + Math.random() * 0.3, out = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), far = 1 + Math.random() * 5; this.emit({ pos: at.clone().addScaledVector(out, 0.3).add(new THREE.Vector3(0, 0.08, 0)), vel: out.multiplyScalar(far).addScaledVector(flat, 1.6).add(new THREE.Vector3(0, 0.2 + Math.random() * 0.5, 0)), color: DUST[kind][i % 2]!, life: 0.8 + Math.random() * 0.8, size: 0.2, grow: 0.75, alpha: 0.3 + 0.28 * k, drag: 3, grav: -0.05 }); }
  }
  /** Priming going off in the pan: sparks off the flint, a lick of flame and a little white smoke going straight up. */
  pan(p: THREE.Vector3) {
    for (let i = 0; i < 14; i++) this.emit({ pos: p, vel: this.rv(1.1).add(new THREE.Vector3(0, 1.2, 0)), color: 0xffb45e, life: 0.08 + Math.random() * 0.16, size: 0.005, glow: 9, drag: 3, grav: 5, stretch: 0.02 });
    for (let i = 0; i < 5; i++) this.emit({ pos: p, vel: this.rv(0.25).add(new THREE.Vector3(0, 0.5 + i * 0.22, 0)), color: i % 2 ? 0xffd9a0 : 0xffa040, life: 0.07 + Math.random() * 0.07, size: 0.07, glow: 8, grow: 0.3 });
    for (let i = 0; i < 9; i++) this.emit({ pos: p, vel: this.rv(0.3).add(new THREE.Vector3(0, 0.6 + Math.random() * 0.9, 0)), color: 0xe9e6df, life: 0.7 + Math.random() * 0.8, size: 0.05, grow: 0.35, alpha: 0.4, drag: 3, grav: -0.3 });
    this.light(p, 7);
  }
  /** A ramrod for a bullet to carry. The oldest gives up its place. */
  rod(): Thrown {
    const r = this.rods[this.ri]!; this.ri = (this.ri + 1) % RODS; r.stuck = -1; const put = (p: THREE.Vector3, d: THREE.Vector3) => { r.lie.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d); r.mesh.position.copy(p); r.mesh.quaternion.copy(r.lie); r.mesh.scale.setScalar(1); r.mesh.visible = true; };
    // in the air it lasts only as long as somebody keeps moving it
    return { at: (p, d) => { put(p, d); r.life = 0.1; this.trail(p.clone().addScaledVector(d, -2.2), p, 0xffe6c0, 0.012, 0.03, false, 1.4); }, stick: (p, d) => { /* its own weight pulls the free end down */ put(p.clone().addScaledVector(d, 0.14), d.clone().add(new THREE.Vector3(0, 0.16, 0)).normalize()); r.life = this.loose(p) ? 0 : STUCK; r.stuck = 0; } };
  }
  /** A flash of light. What's burning nearby gets its light back once it has gone. */
  light(p: THREE.Vector3, k: number) { this.flash.position.copy(p); this.flash.color.setHex(0xffb066); this.flash.intensity = Math.max(this.flash.intensity, k); }
  /** Fireball, pieces of whatever it went off against, sparks, a rolling skirt of dust and a scorch on the floor. `k` is 1 for a frag. */
  explode(p: THREE.Vector3, k: number) {
    // to the centimetre, which is all that's sent to anybody else
    const at = new THREE.Vector3(r2(p.x), r2(p.y), r2(p.z)), roll = dice(0, 0, at), few = fire.uBlast.value < 0.25, near = around(this.world, at, 1.7 * k, NEAR), floor = near.find((h) => h.normal.y > 0.6);
    const lift = floor ? Math.max(0, 0.25 * k - floor.distance) : 0; at.y += lift;
    for (const b of this.bits) if (b.life > 0 && shove(at, 5 * k, 9 * k, b.pos, b.vel, b.w)) b.life = Math.max(b.life, 1.5); this.chunks.push(at, 5 * k, 9 * k); chunksOff(near, k, this.chunks, this.dye, dice(1, 0, at));
    stuffOf(floor?.surface ?? "sand", C1).lerp(C2.set(0xb8a58a), 0.5); const dust = C1.getHex();
    for (let i = 0; i < 20; i++) { const a = (i / 20) * 6.28 + roll(-0.1, 0.1); this.emit({ pos: at, vel: S1.set(Math.cos(a) * 9 * k, 0.5, Math.sin(a) * 9 * k), color: dust, life: roll(0.6, 1.1), size: 0.3, grow: 1.8, alpha: 0.35, drag: 4.5 }); }
    this.fireball(at, k, roll); const wet = this.water?.level(at.x, at.z, at.y - 0.8 * k, at.y + 1.2); if (wet != null) for (const [x, z, big] of [[0, 0, 4], [0.5, 0.2, 2], [-0.3, 0.5, 2], [-0.2, -0.5, 2]] as const) this.splash(new THREE.Vector3(at.x + x * k, wet, at.z + z * k), big * k, 0.5);
    for (let i = 0; i < (few ? 40 : 70) * k; i++) this.emit({ pos: at, vel: S1.set(roll(-11, 11), roll(-6, 16), roll(-11, 11)), color: i % 3 ? 0xffb45e : 0xff7a2c, life: roll(0.25, 0.85), size: roll(0.014, 0.026), glow: 10, drag: 1.6, grav: 13, stretch: 0.03 });
    if (floor) {
      const { normal } = floor, on = this.seen ? this.seen.meet(floor.point, S1.copy(normal).negate(), 0.8)?.p : floor.point;
      const at = Array.from({ length: 5 }, () => ({ p: new THREE.Vector3(roll(-0.25, 0.25), 0, roll(-0.25, 0.25)), size: roll(1, 2) * k })), plain = on ? at.map((m) => ({ p: m.p.add(on), fits: 1 })) : [], marks = on && this.seen ? this.seen.spread(on, normal, 0.6 + k, at) : plain;
      marks.forEach((m, i) => { if (!m) return; this.holes.setMatrixAt(this.hi, M1.compose(S1.copy(m.p).addScaledVector(normal, 0.007 + i * 0.001), Q1.setFromUnitVectors(Z, normal), S3.setScalar(at[i]!.size * m.fits))); this.hi = (this.hi + 1) % HOLES; });
      this.holes.instanceMatrix.needsUpdate = true;
    }
    this.light(S1.copy(at).setY(at.y + 0.5), 260 * k);
  }
  /** A stun going off: a hard white light and a spray of sparks. */
  stun(p: THREE.Vector3) { this.light(p, 420); for (let i = 0; i < 40; i++) this.emit({ pos: p, vel: new THREE.Vector3().randomDirection().multiplyScalar(4 + Math.random() * 9), color: 0xffffff, life: 0.15 + Math.random() * 0.3, size: 0.03, glow: 14, drag: 4, stretch: 0.03 }); this.puff(p, 0xe8e8ea, 14, 3, 1); }
  puff(p: THREE.Vector3, color: number, n: number, spread: number, rise = 0.4) { for (let i = 0; i < n; i++) this.emit({ pos: p.clone().add(this.rv(0.15)), vel: this.rv(spread).add(new THREE.Vector3(0, rise, 0)), color, life: 0.4 + Math.random() * 0.5, size: 0.14, grow: 1, alpha: 0.32, drag: 4 }); }

  /** glow: hot streak that dies in a blink. vapour: the slow trail a rifle round leaves. */
  trail(a: THREE.Vector3, b: THREE.Vector3, hex: number, width: number, life: number, vapour: boolean, strength = 1) {
    const i = this.ti; this.ti = (this.ti + 1) % TRAILS; a.toArray(this.ta, i * 3); b.toArray(this.tb, i * 3);
    const c = C1.setHex(hex).multiplyScalar(strength); this.tc.set([c.r, c.g, c.b, 1], i * 4); this.tt.set([width, vapour ? 1 : 0], i * 2); this.trailLife[i] = this.trailMax[i] = life;
  }
  private trailLife = new Float32Array(TRAILS); private trailMax = new Float32Array(TRAILS).fill(1);

  private burn(p: P, i: number, dt: number) {
    p.life -= dt; const { pos, vel, col, misc } = this.a, j = i * 4, t = p.max - p.life, worn = Math.min(1, t / p.max), gone = (1 - Math.exp(-p.drag * t)) / p.drag, over = 1 - Math.exp(-1.5 * t);
    pos[j] = p.from.x + p.vel.x * gone; pos[j + 1] = p.from.y + p.vel.y * gone + p.rise * (t - (1 - Math.exp(-3 * t)) / 3); pos[j + 2] = p.from.z + p.vel.z * gone; pos[j + 3] = p.size + p.grow * (1 - Math.exp(-4 * t)) + (p.rise ? 0.3 * t : 0);
    vel[j] = p.roll.x * over; vel[j + 1] = p.roll.y * over; vel[j + 2] = p.roll.z * over; vel[j + 3] = 0; const thin = 1 - THREE.MathUtils.smoothstep(worn, 0.3, 1);
    col[j] = p.heat * Math.exp(-t / p.cool); col[j + 1] = worn; col[j + 2] = p.bare; col[j + 3] = p.life <= 0 ? 0 : Math.max(0.0001, p.alpha * thin); misc[i * 2] = -1; misc[i * 2 + 1] = p.rot;
  }
  /** Where a laser lands this frame. One dot that moves with you, gone the first frame nobody points it. */
  laser(at: THREE.Vector3, size: number) {
    const p = this.ps[DOT]!; this.lit = true;
    p.pos.copy(at); p.vel.set(0, 0, 0); p.life = p.max = 1; p.size = size; p.grow = 0; p.color.set(0xff2030); p.alpha = 1; p.drag = 1; p.grav = 0; p.glow = 9; p.stretch = 0; p.hang = 0; p.heat = 0;
  }
  update(dt: number) {
    this.rings.update(dt);
    const { pos, vel, col, misc } = this.a; let any = false;
    if (!this.lit) this.ps[DOT]!.life = 0; this.lit = false;
    for (let i = 0; i < N; i++) {
      const p = this.ps[i]!, j = i * 4; if (p.life <= 0) { if (col[j + 3]) { col[j + 3] = 0; any = true; } continue; } any = true;
      if (p.heat > 0) { this.burn(p, i, dt); continue; }
      const go = p.hang > 0 && p.max - p.life > AWAY ? 0 : dt; if (!go) p.hang -= dt;
      p.life -= go; p.vel.multiplyScalar(Math.exp(-p.drag * go)); p.vel.y -= p.grav * go; p.pos.addScaledVector(p.vel, go); p.size += p.grow * go;
      const t = Math.max(0, p.life / p.max);
      pos[j] = p.pos.x; pos[j + 1] = p.pos.y; pos[j + 2] = p.pos.z; pos[j + 3] = p.size; vel[j] = p.vel.x; vel[j + 1] = p.vel.y; vel[j + 2] = p.vel.z; vel[j + 3] = p.stretch;
      col[j] = p.color.r; col[j + 1] = p.color.g; col[j + 2] = p.color.b; col[j + 3] = p.life <= 0 ? 0 : Math.max(0.0001, p.alpha * (p.glow ? t : t * (2 - t))); misc[i * 2] = p.glow; misc[i * 2 + 1] = p.rot;
    }
    // with nothing in the air there's nothing to send
    if (any) for (const n of ["iPos", "iVel", "iCol", "iMisc"]) (this.geo.attributes[n] as THREE.BufferAttribute).needsUpdate = true;
    for (let i = 0; i < TRAILS; i++) { if (this.trailLife[i]! <= 0) { this.tc[i * 4 + 3] = 0; continue; } this.trailLife[i]! -= dt; const t = Math.max(0, this.trailLife[i]! / this.trailMax[i]!); this.tc[i * 4 + 3] = this.tt[i * 2 + 1]! > 0.5 ? t * 0.55 : t; if (this.tt[i * 2 + 1]! > 0.5) this.tt[i * 2] = this.tt[i * 2]! + dt * 0.05; }
    for (const n of ["iA", "iB", "iC", "iT"]) (this.trails.attributes[n] as THREE.BufferAttribute).needsUpdate = true;
    const dq = Q1, step = S1;
    for (const mesh of this.bitMeshes) mesh.count = 0;
    for (let i = 0; i < BITS; i++) {
      const b = this.bits[i]!;
      if (b.life <= 0) continue;
      if (b.still && !b.vel.lengthSq()) {
        b.life -= dt;
        if (b.life > 0.33) { this.drawBit(b.kind, i, b.matrix); continue; }
      } else b.still = false;
      if (b.hang > 0) {
        const held = b.hang < POP;
        b.hang -= dt;
        if (held) { this.drawBit(b.kind, i, b.matrix.compose(b.pos, b.q, b.size)); continue; }
      }
      if (!b.still) { b.life -= dt; if (bounce(this.world, b.pos, b.vel, b.w, dt, 0.012)) { if (b.tink) { b.tink = false; this.onTink(b.pos); } if (b.vel.lengthSq() < 0.08) { b.vel.set(0, 0, 0); b.w.set(0, 0, 0); b.still = true; } } tumble(b.q, b.w, dt); }
      if (b.life > 0) this.drawBit(b.kind, i, b.matrix.compose(b.pos, b.q, step.copy(b.size).multiplyScalar(Math.min(1, b.life * 3))));
    }
    this.chunks.update(dt);
    for (const mesh of this.bitMeshes) {
      if (!mesh.count) continue;
      const color = mesh.geometry.attributes.color;
      for (const at of [mesh.instanceMatrix, color]) {
        if (!(at instanceof THREE.InstancedBufferAttribute)) continue;
        at.clearUpdateRanges();
        at.addUpdateRange(0, mesh.count * at.itemSize);
        at.needsUpdate = true;
      }
    }
    for (const r of this.rods) {
      if (r.life <= 0) { r.mesh.visible = false; continue; } r.life -= dt; if (r.stuck < 0) continue; r.stuck += dt;
      // it hums where it struck
      r.mesh.quaternion.copy(r.lie).multiply(dq.setFromAxisAngle(step.set(1, 0, 0), 0.1 * Math.exp(-2.6 * r.stuck) * Math.sin(70 * r.stuck))); r.mesh.scale.setScalar(Math.min(1, r.life * 3));
    }
    this.flash.intensity *= Math.exp(-34 * dt); if (this.flash.intensity < 0.02) this.flash.intensity = 0;
    // fire goes on lighting what's round it after the flash, redder as it cools
    const f = this.blaze; if (f.t > 1.2) return; f.t += dt; const k = 34 * f.k * Math.exp(-f.t / 0.26) * (1 + 0.25 * Math.sin(f.t * 47) * Math.sin(f.t * 31)); if (k > this.flash.intensity) { this.flash.position.copy(f.p); this.flash.color.setRGB(1, 0.42 * Math.exp(-f.t * 1.6) + 0.06, 0.13 * Math.exp(-f.t * 4)); this.flash.intensity = k; }
  }
}
