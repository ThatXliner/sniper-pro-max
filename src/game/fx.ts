import * as THREE from "three";
import { LAYER, everywhere, lit, shared, GI_GLSL } from "../engine/lighting";
import type { Collision } from "../engine/world";
import { surfaceOf, type Impact } from "../world/surfaces";
import type { Thrown } from "./bullets";

const N = 1400, TRAILS = 90, HOLES = 160, BITS = 220, RODS = 6, /** seconds a ramrod stays where it landed */ STUCK = 9;
/** Seconds something thrown off a hit flies before it hangs, and how long what comes off a headshot does. */
const AWAY = 0.03, POP = 0.083;
/** Used again for every hit. */
const S1 = new THREE.Vector3(), S2 = new THREE.Vector3(), S3 = new THREE.Vector3(), S4 = new THREE.Vector3();
interface P { life: number; max: number; pos: THREE.Vector3; vel: THREE.Vector3; size: number; grow: number; color: THREE.Color; alpha: number; drag: number; grav: number; glow: number; stretch: number; rot: number; /** seconds it hangs in the air once it's a frame or so on its way */ hang: number }
interface Bit { pos: THREE.Vector3; vel: THREE.Vector3; q: THREE.Quaternion; w: THREE.Vector3; life: number; size: THREE.Vector3; kind: number; tink: boolean; hang: number }

const DUST: Record<Impact, [number, number]> = { stone: [0xd9c4a5, 0xb79f80], wood: [0xa9835a, 0x6d4d31], metal: [0xffc27a, 0x99a0a8], cloth: [0xe8dcc6, 0xcbb890], sand: [0xdfc094, 0xb79264], tile: [0xe6dccd, 0xb9aa98], ice: [0xeaf6ff, 0xa9d4f2] };

/** Everything short-lived: puffs, sparks, tracers, bullet holes, casings, visor shards. All pooled, a draw call each. */
export class Fx {
  readonly group = new THREE.Group();
  readonly flash = new THREE.PointLight(0xffb066, 0, 14, 1.6);
  private ps: P[] = Array.from({ length: N }, () => ({ life: 0, max: 1, pos: new THREE.Vector3(), vel: new THREE.Vector3(), size: 1, grow: 0, color: new THREE.Color(), alpha: 1, drag: 0, grav: 0, glow: 0, stretch: 0, rot: 0, hang: 0 }));
  private pi = 0; private geo = new THREE.InstancedBufferGeometry();
  private a = { pos: new Float32Array(N * 4), vel: new Float32Array(N * 4), col: new Float32Array(N * 4), misc: new Float32Array(N * 2) };
  private trails: THREE.InstancedBufferGeometry; private ti = 0; private ta = new Float32Array(TRAILS * 3); private tb = new Float32Array(TRAILS * 3); private tc = new Float32Array(TRAILS * 4); private tt = new Float32Array(TRAILS * 2);
  private holes: THREE.InstancedMesh; private hi = 0;
  private bits: Bit[] = []; private bi = 0; private bitMeshes: THREE.InstancedMesh[] = [];
  private rods: { mesh: THREE.Mesh; life: number; /** seconds since it stuck, or -1 in the air */ stuck: number; lie: THREE.Quaternion }[] = []; private ri = 0;
  onTink: (p: THREE.Vector3) => void = () => {}; /** whether something there may move away, so a mark would be left hanging in the air */ loose: (p: THREE.Vector3) => boolean = () => false;

  constructor(private world: Collision) {
    const quad = new THREE.PlaneGeometry(1, 1);
    this.geo.index = quad.index; this.geo.setAttribute("position", quad.attributes.position!);
    const inst = (g: THREE.InstancedBufferGeometry, n: string, arr: Float32Array, k: number) => { const at = new THREE.InstancedBufferAttribute(arr, k); at.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, at); };
    inst(this.geo, "iPos", this.a.pos, 4); inst(this.geo, "iVel", this.a.vel, 4); inst(this.geo, "iCol", this.a.col, 4); inst(this.geo, "iMisc", this.a.misc, 2);
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { ...shared }, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `attribute vec4 iPos; attribute vec4 iVel; attribute vec4 iCol; attribute vec2 iMisc; varying vec2 vQ; varying vec4 vC; varying float vG; varying vec3 vW; varying float vSeed;
        void main() { vQ = position.xy * 2.0; vC = iCol; vG = iMisc.x; vSeed = iMisc.y; vW = iPos.xyz; vec4 mv = viewMatrix * vec4( iPos.xyz, 1.0 ); vec3 v = mat3( viewMatrix ) * iVel.xyz; vec2 o;
          if ( iVel.w > 0.0 ) { vec2 d = length( v.xy ) > 1e-4 ? normalize( v.xy ) : vec2( 0, 1 ); o = d * position.y * ( iPos.w + length( v.xy ) * iVel.w ) + vec2( d.y, -d.x ) * position.x * iPos.w; }
          else { float c = cos( iMisc.y ), s = sin( iMisc.y ); o = mat2( c, s, -s, c ) * position.xy * iPos.w; }
          mv.xy += o; gl_Position = iCol.a <= 0.0 ? vec4( 2.0, 2.0, 2.0, 1.0 ) : projectionMatrix * mv; }`,
      fragmentShader: `varying vec2 vQ; varying vec4 vC; varying float vG; varying vec3 vW; varying float vSeed; ${GI_GLSL}
        float h( vec2 p ) { return fract( sin( dot( p, vec2( 12.98, 78.23 ) ) ) * 43758.54 ); } float n( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( h( i ), h( i + vec2( 1, 0 ) ), f.x ), mix( h( i + vec2( 0, 1 ) ), h( i + vec2( 1, 1 ) ), f.x ), f.y ); }
        void main() { float r = length( vQ ); if ( vG > 0.0 ) { float a = smoothstep( 1.0, 0.1, r ); gl_FragColor = vec4( vC.rgb * vG * a * vC.a, 0.0 ); return; }
          float t = n( vQ * 2.0 + vSeed * 7.0 ) * 0.6 + n( vQ * 5.0 - vSeed * 3.0 ) * 0.4; float a = smoothstep( 1.0, 0.15, r + ( t - 0.5 ) * 0.9 ) * vC.a; gl_FragColor = vec4( vC.rgb * ( spmGiFlat( vW ) * 0.42 + 0.02 ) * a, a ); }`,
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
    const glass = lit(new THREE.MeshStandardMaterial({ color: 0xe0ac55, roughness: 0.06, metalness: 0.1, emissive: 0x4a2a08, emissiveIntensity: 0.6, transparent: true, opacity: 0.78, side: THREE.DoubleSide }), "prop"), shard = lit(new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.15, emissive: 0xff2350, emissiveIntensity: 5 }), "prop"), chip = lit(new THREE.MeshStandardMaterial({ color: 0xb59b7b, roughness: 1 }), "prop");
    this.bitMeshes = [new THREE.InstancedMesh(new THREE.CylinderGeometry(0.5, 0.5, 1, 10), brass, BITS), new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.6), shard, BITS), new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.7, 0.8), chip, BITS), new THREE.InstancedMesh(shell, plastic, BITS), new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.6), glass, BITS)];
    for (const m of this.bitMeshes) { m.frustumCulled = false; m.layers.enable(LAYER.dynShadow); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < BITS; i++) m.setMatrixAt(i, zero); }
    for (let i = 0; i < BITS; i++) this.bits.push({ pos: new THREE.Vector3(), vel: new THREE.Vector3(), q: new THREE.Quaternion(), w: new THREE.Vector3(), life: 0, size: new THREE.Vector3(), kind: 0, tink: false, hang: 0 });
    // a musket's ramrod, tip at the origin and pointing along z. Twice as thick as it is in the hand, or nobody would see it
    const rod = new THREE.LatheGeometry([[0, 0], [0.018, 0], [0.021, 0.014], [0.012, 0.045], [0.0105, 1.02], [0, 1.02]].map(([x, y]) => new THREE.Vector2(x, y)), 10).rotateX(-Math.PI / 2), steel = lit(new THREE.MeshStandardMaterial({ color: 0xd2d4d6, metalness: 0.3, roughness: 0.35, side: THREE.DoubleSide }), "prop");
    for (let i = 0; i < RODS; i++) { const mesh = new THREE.Mesh(rod, steel); mesh.visible = false; mesh.layers.enable(LAYER.dynShadow); this.rods.push({ mesh, life: 0, stuck: -1, lie: new THREE.Quaternion() }); }
    this.flash.layers = everywhere(); this.group.add(pm, tm, this.holes, ...this.bitMeshes, ...this.rods.map((r) => r.mesh), this.flash);
  }

  emit(o: Partial<Omit<P, "color" | "pos" | "vel" | "life">> & { pos: THREE.Vector3; vel?: THREE.Vector3; color: number; life: number }) {
    const p = this.ps[this.pi]!; this.pi = (this.pi + 1) % N;
    p.pos.copy(o.pos); if (o.vel) p.vel.copy(o.vel); else p.vel.set(0, 0, 0);
    p.life = p.max = o.life; p.size = o.size ?? 0.2; p.grow = o.grow ?? 0; p.color.set(o.color); p.alpha = o.alpha ?? 1; p.drag = o.drag ?? 1; p.grav = o.grav ?? 0; p.glow = o.glow ?? 0; p.stretch = o.stretch ?? 0; p.rot = Math.random() * 6.28; p.hang = o.hang ?? 0;
  }
  private rv(s: number, out = new THREE.Vector3()) { return out.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(2 * s); }

  impact(p: THREE.Vector3, n: THREE.Vector3, kind: Impact, power: number) {
    const [a, b] = DUST[kind];
    for (let i = 0; i < 7 * power; i++) this.emit({ pos: p, vel: this.rv(0.9).addScaledVector(n, 1 + Math.random() * 3.4 * power), color: Math.random() < 0.6 ? a : b, life: 0.5 + Math.random() * 0.8, size: 0.12, grow: 1.1, alpha: 0.55, drag: 4, grav: 0.6 });
    const sparks = kind === "metal" ? 14 : kind === "stone" || kind === "tile" ? 4 : 0;
    for (let i = 0; i < sparks; i++) this.emit({ pos: p, vel: this.rv(3).addScaledVector(n, 3 + Math.random() * 6), color: 0xffb45e, life: 0.16 + Math.random() * 0.25, size: 0.014, glow: 9, drag: 1.5, grav: 12, stretch: 0.028 });
    if (kind !== "cloth" && kind !== "metal" && kind !== "ice") for (let i = 0; i < 3 * power; i++) this.bit(2, p, this.rv(1.4).addScaledVector(n, 2 + Math.random() * 3), new THREE.Vector3().setScalar(0.014 + Math.random() * 0.03), 2.5);
    // a hole would be left hanging in the air once the ice is gone
    if (kind !== "cloth" && kind !== "ice") this.hole(p, n, 0.14 + 0.1 * power);
  }
  private hole(p: THREE.Vector3, n: THREE.Vector3, size: number) {
    if (this.loose(p)) return;
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.random() * 6));
    this.holes.setMatrixAt(this.hi, new THREE.Matrix4().compose(p.clone().addScaledVector(n, 0.006), q, new THREE.Vector3().setScalar(size))); this.holes.instanceMatrix.needsUpdate = true; this.hi = (this.hi + 1) % HOLES;
  }
  /** All a BB does to a wall. */
  peck(p: THREE.Vector3, n: THREE.Vector3, kind: Impact) {
    for (let i = 0; i < 3; i++) this.emit({ pos: p, vel: this.rv(0.3).addScaledVector(n, 0.4 + Math.random()), color: DUST[kind][i % 2]!, life: 0.25 + Math.random() * 0.3, size: 0.03, grow: 0.35, alpha: 0.5, drag: 4 });
    if (kind !== "cloth" && kind !== "ice") this.hole(p, n, 0.035);
  }
  /** A BB with no fight left in it, rolling off. */
  roll(p: THREE.Vector3, v: THREE.Vector3) { this.bit(0, p, v, new THREE.Vector3(0.007, 0.007, 0.007), 4); }
  /** A copper ball on its way from `a` to `b`. It's drawn bigger the further off it is, so you can watch it all the way. */
  bead(a: THREE.Vector3, b: THREE.Vector3, away: number, dt: number) {
    const size = 0.006 + away * 0.009; this.emit({ pos: b, color: 0xd8743a, life: dt * 1.6, size: size * 1.3, alpha: 1 }); this.emit({ pos: b, color: 0xffa060, life: dt * 1.6, size, glow: 8 });
    this.trail(a, b, 0xe08a4c, 0.004, 0.16, false, 1.8);
  }
  bit(kind: 0 | 1 | 2 | 3 | 4, p: THREE.Vector3, v: THREE.Vector3, size: THREE.Vector3, life: number, hang = 0) { const b = this.bits[this.bi]!; this.bi = (this.bi + 1) % BITS; b.pos.copy(p); b.vel.copy(v); b.size.copy(size); b.life = life; b.hang = hang; b.kind = kind; b.tink = kind === 0 || kind === 3; b.q.random(); this.rv(14, b.w); }

  /** A bottle going to pieces on somebody: slivers of glass thrown the way the blow went, a spray of what was left in it, and a glitter. */
  shatter(p: THREE.Vector3, d: THREE.Vector3) {
    for (let i = 0; i < 40; i++) this.bit(4, p, this.rv(2.6).addScaledVector(d, 1 + Math.random() * 4).add(new THREE.Vector3(0, 1.6, 0)), new THREE.Vector3(0.02 + Math.random() * 0.045, 0.008 + Math.random() * 0.016, 0.016 + Math.random() * 0.03), 2.8);
    for (let i = 0; i < 18; i++) this.emit({ pos: p, vel: this.rv(2.2).addScaledVector(d, 1.5 + 4 * Math.random()), color: 0xfff1c4, life: 0.25 + Math.random() * 0.4, size: 0.02, glow: 6, drag: 2, grav: 7, stretch: 0.012 });
    for (let i = 0; i < 8; i++) this.emit({ pos: p, vel: this.rv(1).addScaledVector(d, 1 + Math.random() * 2.4), color: 0xc9902f, life: 0.3 + Math.random() * 0.3, size: 0.07, grow: 0.8, alpha: 0.4, drag: 4, grav: 2 });
  }
  headshot(p: THREE.Vector3, d: THREE.Vector3, hex: number) {
    for (let i = 0; i < 26; i++) this.bit(1, p, this.rv(3.2).addScaledVector(d, 2 + Math.random() * 6).add(new THREE.Vector3(0, 2.4, 0)), new THREE.Vector3(0.02 + Math.random() * 0.03, 0.03, 0.008), 3, POP);
    for (let i = 0; i < 26; i++) this.emit({ pos: p, vel: this.rv(4).addScaledVector(d, 4 * Math.random()), color: hex, life: 0.2 + Math.random() * 0.4, size: 0.03, glow: 7, drag: 3, grav: 5, stretch: 0.02, hang: POP });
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
    for (let i = 0; i < 5; i++) this.emit({ pos: p.clone().addScaledVector(d, i * 0.07 * k), color: 0xffc070, life: 0.045 + Math.random() * 0.03, size: (0.34 - i * 0.05) * k, glow: 11 });
    for (let i = 0; i < 9 * k; i++) this.emit({ pos: p, vel: this.rv(2).addScaledVector(d, 6 + Math.random() * 12), color: 0xffa040, life: 0.1 + Math.random() * 0.12, size: 0.01, glow: 9, stretch: 0.02, drag: 4 });
    for (let i = 0; i < 6 * k; i++) this.emit({ pos: p, vel: this.rv(0.6).addScaledVector(d, 1 + Math.random() * 4), color: 0xcfc6ba, life: 0.7 + Math.random() * 0.7, size: 0.1, grow: 0.9, alpha: 0.2, drag: 4, grav: -0.4 });
    this.flash.position.copy(p).addScaledVector(d, 0.15); this.flash.intensity = Math.max(this.flash.intensity, 26 * k);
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
    this.flash.position.copy(p); this.flash.intensity = Math.max(this.flash.intensity, 7);
  }
  /** A ramrod for a bullet to carry. The oldest gives up its place. */
  rod(): Thrown {
    const r = this.rods[this.ri]!; this.ri = (this.ri + 1) % RODS; r.stuck = -1; const put = (p: THREE.Vector3, d: THREE.Vector3) => { r.lie.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d); r.mesh.position.copy(p); r.mesh.quaternion.copy(r.lie); r.mesh.scale.setScalar(1); r.mesh.visible = true; };
    // in the air it lasts only as long as somebody keeps moving it
    return { at: (p, d) => { put(p, d); r.life = 0.1; this.trail(p.clone().addScaledVector(d, -2.2), p, 0xffe6c0, 0.012, 0.03, false, 1.4); }, stick: (p, d) => { /* its own weight pulls the free end down */ put(p.clone().addScaledVector(d, 0.14), d.clone().add(new THREE.Vector3(0, 0.16, 0)).normalize()); r.life = this.loose(p) ? 0 : STUCK; r.stuck = 0; } };
  }
  /** Fireball, dirt thrown up, sparks, a rolling skirt of dust and a scorch on the floor. */
  explode(p: THREE.Vector3, k: number) {
    for (let i = 0; i < 26 * k; i++) this.emit({ pos: p.clone().add(this.rv(0.35 * k)), vel: this.rv(5 * k).add(new THREE.Vector3(0, 2.6, 0)), color: i % 3 ? 0xff9a3c : 0xffe0a0, life: 0.12 + Math.random() * 0.2, size: 0.5 * k, grow: 4.5, glow: 6, drag: 7 });
    for (let i = 0; i < 70 * k; i++) this.emit({ pos: p, vel: this.rv(11).add(new THREE.Vector3(0, 5, 0)), color: 0xffb45e, life: 0.25 + Math.random() * 0.6, size: 0.018, glow: 10, drag: 1.6, grav: 13, stretch: 0.03 });
    for (let i = 0; i < 34 * k; i++) this.emit({ pos: p.clone().add(this.rv(0.4)), vel: this.rv(3.2).add(new THREE.Vector3(0, 2 + Math.random() * 5.5, 0)), color: i % 2 ? 0x4b443c : 0x7a6a56, life: 1 + Math.random() * 1.5, size: 0.45, grow: 1.5, alpha: 0.55, drag: 2.6, grav: -0.25 });
    for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.28; this.emit({ pos: p, vel: new THREE.Vector3(Math.cos(a) * 9 * k, 0.5, Math.sin(a) * 9 * k), color: 0xb8a58a, life: 0.6 + Math.random() * 0.5, size: 0.3, grow: 1.8, alpha: 0.35, drag: 4.5 }); }
    for (let i = 0; i < 16; i++) this.bit(2, p, this.rv(6).add(new THREE.Vector3(0, 5 + Math.random() * 4, 0)), new THREE.Vector3().setScalar(0.03 + Math.random() * 0.06), 3);
    const floor = this.world.cast(p.clone().add(new THREE.Vector3(0, 0.1, 0)), new THREE.Vector3(0, -1, 0), 1.5);
    if (floor) for (let i = 0; i < 5; i++) { this.holes.setMatrixAt(this.hi, new THREE.Matrix4().compose(floor.point.clone().addScaledVector(floor.normal, 0.007 + i * 0.001).add(new THREE.Vector3((Math.random() - 0.5) * 0.5, 0, (Math.random() - 0.5) * 0.5)), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), floor.normal), new THREE.Vector3().setScalar((1 + Math.random()) * k))); this.hi = (this.hi + 1) % HOLES; } this.holes.instanceMatrix.needsUpdate = true;
    this.flash.position.copy(p).add(new THREE.Vector3(0, 0.6, 0)); this.flash.intensity = 260 * k;
  }
  /** A stun going off: a hard white light and a spray of sparks. */
  stun(p: THREE.Vector3) { this.flash.position.copy(p); this.flash.intensity = 420; for (let i = 0; i < 40; i++) this.emit({ pos: p, vel: new THREE.Vector3().randomDirection().multiplyScalar(4 + Math.random() * 9), color: 0xffffff, life: 0.15 + Math.random() * 0.3, size: 0.03, glow: 14, drag: 4, stretch: 0.03 }); this.puff(p, 0xe8e8ea, 14, 3, 1); }
  puff(p: THREE.Vector3, color: number, n: number, spread: number, rise = 0.4) { for (let i = 0; i < n; i++) this.emit({ pos: p.clone().add(this.rv(0.15)), vel: this.rv(spread).add(new THREE.Vector3(0, rise, 0)), color, life: 0.4 + Math.random() * 0.5, size: 0.14, grow: 1, alpha: 0.32, drag: 4 }); }

  /** glow: hot streak that dies in a blink. vapour: the slow trail a rifle round leaves. */
  trail(a: THREE.Vector3, b: THREE.Vector3, hex: number, width: number, life: number, vapour: boolean, strength = 1) {
    const i = this.ti; this.ti = (this.ti + 1) % TRAILS; a.toArray(this.ta, i * 3); b.toArray(this.tb, i * 3);
    const c = new THREE.Color(hex).multiplyScalar(strength); this.tc.set([c.r, c.g, c.b, 1], i * 4); this.tt.set([width, vapour ? 1 : 0], i * 2); this.trailLife[i] = this.trailMax[i] = life;
  }
  private trailLife = new Float32Array(TRAILS); private trailMax = new Float32Array(TRAILS).fill(1);

  update(dt: number) {
    const { a } = this;
    this.ps.forEach((p, i) => {
      if (p.life <= 0) { a.col[i * 4 + 3] = 0; return; }
      const go = p.hang > 0 && p.max - p.life > AWAY ? 0 : dt; if (!go) p.hang -= dt;
      p.life -= go; p.vel.multiplyScalar(Math.exp(-p.drag * go)); p.vel.y -= p.grav * go; p.pos.addScaledVector(p.vel, go); p.size += p.grow * go;
      const t = Math.max(0, p.life / p.max);
      a.pos.set([p.pos.x, p.pos.y, p.pos.z, p.size], i * 4); a.vel.set([p.vel.x, p.vel.y, p.vel.z, p.stretch], i * 4); a.col.set([p.color.r, p.color.g, p.color.b, Math.max(0.0001, p.alpha * (p.glow ? t : t * (2 - t)))], i * 4); a.misc.set([p.glow, p.rot], i * 2);
      if (p.life <= 0) a.col[i * 4 + 3] = 0;
    });
    for (const n of ["iPos", "iVel", "iCol", "iMisc"]) (this.geo.attributes[n] as THREE.BufferAttribute).needsUpdate = true;
    for (let i = 0; i < TRAILS; i++) { if (this.trailLife[i]! <= 0) { this.tc[i * 4 + 3] = 0; continue; } this.trailLife[i]! -= dt; const t = Math.max(0, this.trailLife[i]! / this.trailMax[i]!); this.tc[i * 4 + 3] = this.tt[i * 2 + 1]! > 0.5 ? t * 0.55 : t; if (this.tt[i * 2 + 1]! > 0.5) this.tt[i * 2] = this.tt[i * 2]! + dt * 0.05; }
    for (const n of ["iA", "iB", "iC", "iT"]) (this.trails.attributes[n] as THREE.BufferAttribute).needsUpdate = true;
    const m = new THREE.Matrix4(), dq = new THREE.Quaternion(), step = new THREE.Vector3(), zero = new THREE.Vector3();
    this.bits.forEach((b, i) => {
      for (let k = 0; k < this.bitMeshes.length; k++) if (k !== b.kind || b.life <= 0) this.bitMeshes[k]!.setMatrixAt(i, m.compose(b.pos, b.q, zero));
      if (b.life <= 0) return;
      if (b.hang > 0) { if (b.hang < POP) { b.hang -= dt; this.bitMeshes[b.kind]!.setMatrixAt(i, m.compose(b.pos, b.q, b.size)); return; } b.hang -= dt; }
      b.life -= dt; b.vel.y -= 13 * dt; const L = b.vel.length() * dt;
      if (L > 1e-4) { const h = this.world.cast(b.pos, step.copy(b.vel).normalize(), L + 0.02);
        if (h) { b.pos.copy(h.point).addScaledVector(h.normal, 0.012); b.vel.addScaledVector(h.normal, -1.42 * b.vel.dot(h.normal)).multiplyScalar(0.58); b.w.multiplyScalar(0.5); if (b.tink) { b.tink = false; this.onTink(b.pos); } if (b.vel.lengthSq() < 0.08) { b.vel.set(0, 0, 0); b.w.set(0, 0, 0); } }
        else b.pos.addScaledVector(b.vel, dt); }
      const w = b.w.length(); if (w > 0.01) b.q.premultiply(dq.setFromAxisAngle(step.copy(b.w).divideScalar(w), w * dt));
      this.bitMeshes[b.kind]!.setMatrixAt(i, m.compose(b.pos, b.q, step.copy(b.size).multiplyScalar(Math.min(1, b.life * 3))));
    });
    for (const k of this.bitMeshes) k.instanceMatrix.needsUpdate = true;
    for (const r of this.rods) {
      if (r.life <= 0) { r.mesh.visible = false; continue; } r.life -= dt; if (r.stuck < 0) continue; r.stuck += dt;
      // it hums where it struck
      r.mesh.quaternion.copy(r.lie).multiply(dq.setFromAxisAngle(step.set(1, 0, 0), 0.1 * Math.exp(-2.6 * r.stuck) * Math.sin(70 * r.stuck))); r.mesh.scale.setScalar(Math.min(1, r.life * 3));
    }
    this.flash.intensity *= Math.exp(-34 * dt); if (this.flash.intensity < 0.02) this.flash.intensity = 0;
  }
}
