import * as THREE from "three";
import type { Collision } from "../engine/world";
import { BAND_GLSL, LAYER, NOISE_GLSL, band, shared } from "../engine/lighting";
import { IN, OUT, seg } from "./ease";
import { FADE, LOOK, apart, look, over, risen, strength, taken, type Trip } from "./passage";
import { wear } from "./models";
import { Rig, type HeldModel, type PoseInput } from "./rig";

/** Shadow with light burning at its edges: what it covers goes dark, and what it adds glows. */
const INKY = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } as const;
const seeded = (n: number, wide: number, make: (i: number, r: () => number) => number[]) => { let h = 7; const r = () => { h = (Math.imul(h, 1664525) + 1013904223) >>> 0; return h / 2 ** 32; }; return new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: n }, (_, i) => make(i, r)).flat()), wide); };
/** Every card of smoke and every ember is one draw, and where each one is follows from the clock alone, so there's nothing to keep and nothing to clear up. */
function cards(n: number, seeds: THREE.InstancedBufferAttribute, kinds: THREE.InstancedBufferAttribute, uniforms: Record<string, THREE.IUniform>, where: string, project: string) {
  const quad = new THREE.PlaneGeometry(2, 2), g = new THREE.InstancedBufferGeometry(); g.index = quad.index; g.setAttribute("position", quad.attributes.position!); g.setAttribute("seed", seeds); g.setAttribute("kind", kinds); g.instanceCount = n;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...INKY, uniforms,
    vertexShader: `attribute vec4 seed; attribute float kind; varying vec2 vQ; varying vec4 vC; varying float vLow; uniform float uS;
      const float F = ${LOOK.toFixed(3)}; float ease( float u ) { return 1.0 - ( 1.0 - u ) * ( 1.0 - u ) * ( 1.0 - u ); }
      void main() { vQ = position.xy; float size = 0.0, a = 0.0, ember = 0.0; vLow = 1.0; vec3 p = vec3( 0.0 ); ${where}
        vC = vec4( a, ember, seed.x * 50.0, seed.w ); float turn = seed.y * 6.283 + ( seed.z - 0.5 ) * uS * 3.0, c = cos( turn ), s = sin( turn ); vec2 off = mat2( c, s, -s, c ) * position.xy * size; ${project}
        if ( a <= 0.003 || size <= 0.0 ) gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 ); }`,
    fragmentShader: `varying vec2 vQ; varying vec4 vC; varying float vLow; uniform vec3 uTint; uniform float uTime; ${NOISE_GLSL}
      void main() { float r = length( vQ ); if ( vC.y > 0.5 ) { float a = smoothstep( 1.0, 0.0, r ); gl_FragColor = vec4( uTint * a * a * vC.x * 5.0, 0.0 ); return; } if ( r >= 1.0 || vLow < -0.08 ) discard;
        float n = spmNoise( vec3( vQ * 1.7, vC.z + uTime * 0.9 ) ) * 0.6 + spmNoise( vec3( vQ * 4.6, vC.z - uTime * 1.6 ) ) * 0.4, e = 1.0 - r - ( n - 0.42 ) * 1.5, a = smoothstep( 0.0, 0.55, e ) * smoothstep( 1.0, 0.8, r ); a = 1.0 - pow( 1.0 - a, 1.0 + 2.0 * vC.x ); /* thins out as it reaches the floor, or it would be cut off flat */ a *= smoothstep( 0.0, 0.5, vC.x ) * smoothstep( 0.0, 0.3, vLow + ( n - 0.5 ) * 0.16 );
        if ( a < 0.004 ) discard; gl_FragColor = vec4( ( vec3( 0.007, 0.01, 0.018 ) + uTint * 0.035 * smoothstep( 0.5, 0.75, n ) ) * a + uTint * a * ( 1.0 - a ) * smoothstep( 0.5, 0.7, n ) * 0.22, a ); }` }));
  m.frustumCulled = false; m.renderOrder = 7; return m;
}

/** A body made of shadow, standing in for a real one: coming up out of the ground where you're headed, or hanging where you were. */
class Figure {
  readonly rig: Rig; private u = { uBand: { value: new THREE.Vector4() }, uBandTint: { value: new THREE.Color() }, uRise: { value: 0 }, uApart: { value: 0 }, uTime: shared.uTime }; private skin: THREE.Material; private eyes: THREE.Material; private casts = false;
  constructor(soldier: THREE.Object3D, tint: THREE.Color) {
    this.u.uBandTint.value.copy(tint); this.skin = this.dark(false); this.eyes = this.dark(true); this.rig = new Rig(soldier); /* only one of them goes through the dark */ wear(this.rig.root, "blink");
    this.rig.root.traverse((o) => { if (o instanceof THREE.Mesh) o.material = (o.material as THREE.Material).name === "visor" ? this.eyes : this.skin; }); this.rig.setVisible(false);
  }
  private dark(eyes: boolean) {
    const m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, alphaToCoverage: true }); m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.u);
      s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>
          varying vec3 vP; varying vec3 vN; uniform float uRise; uniform float uApart; ${BAND_GLSL.replace(/float spmBand[^]*$/, "")} ${NOISE_GLSL}`)
        // it stands taller as it comes, and once it lets go each scrap drifts off its own way
        .replace("#include <project_vertex>", `vec4 w = modelMatrix * vec4( transformed, 1.0 );
          #ifdef USE_SKINNING
            vec3 n = normalize( mat3( modelMatrix ) * objectNormal );
          #else
            vec3 n = normalize( mat3( modelMatrix ) * normal );
          #endif
         
          float h = w.y - uBand.z, wob = spmNoise( w.xyz * vec3( 4.0, 2.0, 4.0 ) + vec3( 0.0, -uTime * 2.0, 0.0 ) );
          w.xyz += n * ( 0.012 + 0.05 * wob * ( 1.0 - uRise ) + uApart * ( 0.05 + 0.3 * wob * wob ) ); w.y = uBand.z + max( 0.0, h ) * mix( 0.45, 1.0, uRise ) + uApart * uApart * ( 0.25 + 0.9 * wob );
          w.xz += ( vec2( spmNoise( w.xyz * 2.1 + 3.0 ), spmNoise( w.xyz * 2.1 + 17.0 ) ) - 0.5 ) * 0.9 * uApart;
          vP = vec3( w.x, uBand.z + h, w.z ); vN = n; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;`);
      s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
          varying vec3 vP; varying vec3 vN; uniform float uRise; uniform float uApart; ${NOISE_GLSL} ${BAND_GLSL}`)
        .replace("#include <opaque_fragment>", `float b = spmBand( vP ), worn = spmNoise( vP * vec3( 7.0, 3.5, 7.0 ) + vec3( 0.0, -uTime * 1.3, 0.0 ) ) * 0.6 + spmNoise( vP * 19.0 ) * 0.4;
          float left = min( min( b - uBand.x, uBand.y - b ), min( uRise * 1.75 - 0.3 - b, worn * 0.9 + 0.1 - uApart * 1.05 ) ), wide = max( fwidth( left ), 1e-4 );
          diffuseColor.a = clamp( left / wide + 0.5, 0.0, 1.0 ); if ( diffuseColor.a < 0.02 ) discard;
          float rim = pow( 1.0 - abs( dot( normalize( vN ), normalize( cameraPosition - vP ) ) ), 2.6 ), hot = smoothstep( 0.05, 0.0, left );
          outgoingLight = vec3( 0.004, 0.005, 0.01 ) + uBandTint * ( rim * ( 0.22 + 0.3 * worn ) + hot * 1.5 * ( 1.0 - 0.75 * uApart ) + ${eyes ? "2.6 * ( 1.0 - uApart )" : "0.0"} );
          #include <opaque_fragment>`);
    }; m.customProgramCacheKey = () => `shade${eyes}`; return m;
  }
  /** Carries what the real one does, in silhouette. */
  take(m: HeldModel) { const root = m.root.clone(true); root.traverse((o) => { if (o instanceof THREE.Mesh) { o.material = this.skin; o.frustumCulled = false; } }); this.rig.take({ ...m, root }); }
  show(on: boolean, rise = 1, gone = 0, part = { lo: -9, hi: 9 }, feet = 0) {
    this.rig.setVisible(on); if (!on) return; this.u.uRise.value = rise; this.u.uApart.value = gone; this.u.uBand.value.set(part.lo, part.hi, feet, 1);
    const casts = rise > 0.6 && gone < 0.45 && part.hi > 0.6 && part.lo < 0.5; if (casts !== this.casts) { this.casts = casts; for (const r of [this.rig.root, this.rig.gun]) r.traverse((o) => (casts ? o.layers.enable(LAYER.dynShadow) : o.layers.disable(LAYER.dynShadow))); }
  }
}

const A = 26, B = 30, RING = 46, SPARKS = 46, ALL = A + B + RING + SPARKS, RAYS = 16;
/** Everything there is to see of a trip through the dark from outside it: the mark you aim with, the shadow that gathers where you're headed, the one you leave behind, and the ring that rolls away as you land. */
export class Shade {
  readonly group = new THREE.Group(); readonly tint: THREE.Color; private figures: [Figure, Figure];
  private u = { uS: { value: 0 }, uK: { value: 1 }, uFrom: { value: new THREE.Vector3() }, uTo: { value: new THREE.Vector3() }, uNear: { value: 0 }, uReach: { value: Array.from({ length: RAYS }, () => new THREE.Vector2(9, 0)) }, uTint: { value: new THREE.Color() }, uTime: shared.uTime }; /** what the smoke rolls up against */ world: Collision | null = null; private felt = new THREE.Vector3(NaN); private cards: THREE.Mesh; private pools: { mesh: THREE.Mesh; u: Record<"uPool" | "uRing" | "uWave" | "uK", { value: number }> }[] = [];
  private orb: THREE.Mesh; private post: THREE.Mesh; private at = new THREE.Vector3();
  constructor(soldier: THREE.Object3D, visor: number) {
    this.tint = new THREE.Color(visor); this.u.uTint.value.copy(this.tint); this.figures = [new Figure(soldier, this.tint), new Figure(soldier, this.tint)];
    // round the one going, round the one coming, the ring off the ground, and embers for both
    this.cards = cards(ALL, seeded(ALL, 4, (_, r) => [r(), r(), r(), r()]), seeded(ALL, 1, (i) => [i < A ? 0 : i < A + B ? 1 : i < A + B + RING ? 2 + (i - A - B) / RING * 0.99 : 3]), this.u, `
        float u, t, low = 0.0; if ( kind < 0.5 ) { t = seed.x * ( F + 0.75 ); u = ( uS - t ) / ( 0.55 + 0.4 * seed.w ); float w = seed.y * 6.283 + u * 2.6, away = max( 0.0, uS - F ); if ( u > 0.0 && u < 1.0 ) { p = uFrom + vec3( cos( w ), 0.0, sin( w ) ) * ( 0.42 - 0.12 * u + 0.5 * away ); p.y += seed.z * 1.35 + u * ( 0.55 + 0.7 * away ); size = 0.2 + 0.34 * u; a = 0.85 * sin( 3.1416 * sqrt( u ) ); } }
        else if ( kind < 1.5 ) { t = seed.x * F * 0.62; u = ( uS - t ) / ( F * 0.55 ); float w = seed.y * 6.283 + u * 3.4, r = mix( 1.9, 0.24, ease( clamp( u, 0.0, 1.0 ) ) ); if ( u > 0.0 && u < 1.0 ) { p = uTo + vec3( cos( w ) * r, 0.1 + 1.5 * seed.z * u * u, sin( w ) * r ); size = mix( 0.42, 0.24, u ); a = 0.9 * sin( 3.1416 * u ); } }
        else if ( kind < 2.999 ) { u = ( uS - F - 0.05 * seed.x ) / ( 0.62 + 0.42 * seed.w ); float w = ( kind - 2.0 ) * 6.283 + ( seed.y - 0.5 ) * 0.2; if ( u > 0.0 && u < 1.0 ) { p = uTo + vec3( cos( w ), 0.0, sin( w ) ) * ( 0.35 + ( 3.6 + 1.3 * seed.z ) * ease( u ) ); p.y += 0.2 + 0.5 * seed.z * u; size = ( 0.34 + 0.62 * ease( u ) ) * ( 0.7 + 0.5 * seed.w ); a = pow( 1.0 - u, 1.4 ) * smoothstep( 0.0, 0.08, u );
          /* it follows the ground, and piles up against a wall instead of going in */ float slot = fract( w / 6.2832 ) * ${RAYS}.0; vec2 one = uReach[ int( slot ) % ${RAYS} ], two = uReach[ ( int( slot ) + 1 ) % ${RAYS} ]; float room = min( one.x, two.x ) - size * 0.75, gone = length( p.xz - uTo.xz ); if ( gone > room ) { p.xz = uTo.xz + vec2( cos( w ), sin( w ) ) * max( 0.1, room ); p.y += min( 0.7, ( gone - room ) * 0.35 ) * ( 0.4 + seed.z ); } low = mix( one.y, two.y, fract( slot ) ) * smoothstep( 0.4, 2.2, min( gone, room ) ); p.y += low; } }
        else { ember = 1.0; float w = seed.y * 6.283, there = step( 0.45, seed.w ); if ( there < 0.5 ) { t = seed.x * ( F + 0.5 ); u = ( uS - t ) / 0.6; p = uFrom + vec3( cos( w + u * 2.0 ), 0.0, sin( w + u * 2.0 ) ) * ( 0.34 + 0.3 * u ); p.y += seed.z * 1.3 + 0.9 * u; } else if ( seed.x < 0.4 ) { t = seed.x * F; u = ( uS - t ) / ( F * 0.6 ); p = uTo + vec3( cos( w + u * 4.0 ), 0.0, sin( w + u * 4.0 ) ) * mix( 1.7, 0.2, u ); p.y += 0.05 + 1.6 * u * u * seed.z; } else { u = ( uS - F ) / ( 0.45 + 0.45 * seed.z ); p = uTo + vec3( cos( w ), 0.0, sin( w ) ) * ( 0.4 + 3.4 * seed.x * ease( clamp( u, 0.0, 1.0 ) ) ); p.y += 0.15 + 1.5 * seed.z * u - 1.6 * u * u * seed.z; }
          if ( u > 0.0 && u < 1.0 ) { size = 0.028 * ( 0.6 + seed.z ); a = sin( 3.1416 * pow( u, 0.6 ) ); } }
        a *= uK;`, `vec4 mv = viewMatrix * vec4( p, 1.0 ); /* smoke in your face would hide where you've come out */ a *= mix( smoothstep( 0.3, 1.2, -mv.z ), smoothstep( 0.6, 1.8, -mv.z ), uNear ); if ( uNear > 0.5 && uS > F && ember < 0.5 ) { /* nor may it stay between you and what you aim at */ vec2 c = vec2( projectionMatrix[ 0 ][ 0 ], projectionMatrix[ 1 ][ 1 ] ) * mv.xy / max( 0.1, -mv.z ); c.x *= projectionMatrix[ 1 ][ 1 ] / projectionMatrix[ 0 ][ 0 ]; a *= mix( 1.0, smoothstep( 0.05, 0.45, length( c ) - size * projectionMatrix[ 1 ][ 1 ] / max( 0.1, -mv.z ) * 0.8 ), smoothstep( F + 0.06, F + 0.22, uS ) ); } vLow = p.y + ( transpose( mat3( viewMatrix ) ) * vec3( off, 0.0 ) ).y - ( kind < 0.5 ? uFrom.y : uTo.y ) - low; vC.x = a; if ( ember > 0.5 ) size = max( size, -mv.z * 0.0016 ); mv.xy += ember > 0.5 ? position.xy * size : off; gl_Position = projectionMatrix * mv;`);
    ((this.cards.material as THREE.ShaderMaterial).vertexShader = `uniform vec3 uFrom; uniform vec3 uTo; uniform float uK; uniform float uNear; uniform vec2 uReach[ ${RAYS} ];\n${(this.cards.material as THREE.ShaderMaterial).vertexShader}`);
    for (let i = 0; i < 2; i++) { const p = this.pool(); this.pools.push(p); this.group.add(p.mesh); }
    const rim = (body: string) => new THREE.ShaderMaterial({ ...INKY, uniforms: { uTint: this.u.uTint, uTime: shared.uTime }, vertexShader: "varying vec3 vN; varying vec3 vE; varying vec3 vO; void main() { vO = position; vec4 mv = modelViewMatrix * vec4( position, 1.0 ); vN = normalize( normalMatrix * normal ); vE = normalize( -mv.xyz ); gl_Position = projectionMatrix * mv; }", fragmentShader: `varying vec3 vN; varying vec3 vE; varying vec3 vO; uniform vec3 uTint; uniform float uTime; ${NOISE_GLSL} void main() { float f = 1.0 - abs( dot( normalize( vN ), normalize( vE ) ) ); ${body} }` });
    this.orb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 24, 16), rim("float n = spmNoise( vO * 22.0 + vec3( 0.0, -uTime * 2.0, uTime ) ); gl_FragColor = vec4( vec3( 0.004, 0.006, 0.012 ) + uTint * ( pow( f, 1.6 ) * 2.4 + smoothstep( 0.62, 0.8, n ) * 0.9 ), 1.0 );"));
    this.post = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 6, 1, true).translate(0, 0.5, 0), rim("float n = spmNoise( vec3( 0.0, vO.y * 5.0 - uTime * 1.8, 0.0 ) ); gl_FragColor = vec4( uTint * mix( 0.35, 1.5, smoothstep( 0.3, 0.7, n ) ), 0.0 );"));
    this.group.add(this.orb, this.post, this.cards); for (const f of this.figures) this.group.add(f.rig.root, f.rig.gun); this.off();
  }
  /** Shadow lying on the ground. The bright line is exactly as wide as a body, so it always says where you'd stand. */
  private pool() {
    const u = { uPool: { value: 0 }, uRing: { value: 0 }, uWave: { value: 0 }, uK: { value: 1 } }, mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ ...INKY, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: { ...u, uTint: this.u.uTint, uTime: shared.uTime },
      vertexShader: "varying vec2 vP; void main() { vec4 w = modelMatrix * vec4( position, 1.0 ); vP = w.xz - modelMatrix[ 3 ].xz; gl_Position = projectionMatrix * viewMatrix * w; }",
      fragmentShader: `varying vec2 vP; uniform float uPool; uniform float uRing; uniform float uWave; uniform float uK; uniform vec3 uTint; uniform float uTime; ${NOISE_GLSL}
        void main() { float r = length( vP ), out_ = uWave > 0.0 && uWave < 1.0 ? 0.4 + 4.6 * ( 1.0 - pow( 1.0 - uWave, 2.6 ) ) : 0.0; /* most of the sheet has nothing on it */ if ( r > max( uPool * 1.15 + 0.46, uRing > 0.0 ? 0.6 : 0.0 ) && ( r > out_ + 0.45 || r < out_ - 1.7 ) ) discard; vec2 d = vP / max( r, 1e-3 ); float s = log( r + 0.08 ) * 2.4 + uTime * 1.5, c = cos( s ), z = sin( s ); d = mat2( c, z, -z, c ) * d;
          float n = spmNoise( vec3( d * 1.9, r * 2.6 + uTime * 1.2 ) ) * 0.6 + spmNoise( vec3( d * 5.0, r * 6.0 + uTime * 2.1 ) ) * 0.4, px = fwidth( r );
          float e = uPool * 1.15 - r + ( n - 0.5 ) * 0.9 * min( 1.0, uPool * 1.5 ), ink = uPool > 0.0 ? smoothstep( 0.0, 0.22, e ) * 0.97 : 0.0; vec3 glow = uTint * smoothstep( 0.0, 0.05, e ) * smoothstep( 0.17, 0.04, e ) * step( 0.001, uPool ) * 0.34 + uTint * ink * smoothstep( 0.56, 0.8, n ) * 0.35;
          float w = max( 0.017, px * 1.1 ); glow += uTint * uRing * 1.9 * smoothstep( w + px, w, abs( r - 0.53 ) );
          if ( uWave > 0.0 && uWave < 1.0 ) { float q = r - out_ + ( n - 0.5 ) * 0.7, k = pow( 1.0 - uWave, 1.3 ), roll = smoothstep( -1.3, -0.05, q ) * smoothstep( 0.05, -0.03, q ); ink = max( ink, roll * k * 0.95 ); glow += uTint * smoothstep( 0.09, 0.0, abs( q ) ) * k * smoothstep( 0.45, 0.7, n ) * 0.45; }
          float a = ink * uK; if ( a + glow.g * uK < 0.004 ) discard; gl_FragColor = vec4( vec3( 0.005, 0.007, 0.012 ) * a + glow * uK, a ); }` })); mesh.frustumCulled = false; mesh.renderOrder = 4; mesh.visible = false; return { mesh, u };
  }
  private lay(i: 0 | 1, at: THREE.Vector3, set: { pool: number; ring?: number; wave?: number; k?: number }) { const { mesh, u } = this.pools[i]!; u.uPool.value = set.pool; u.uRing.value = set.ring ?? 0; u.uWave.value = set.wave ?? 0; u.uK.value = set.k ?? 1; mesh.visible = set.pool > 0.001 || !!set.ring || (u.uWave.value > 0 && u.uWave.value < 1); mesh.position.set(at.x, at.y + 0.03, at.z); mesh.scale.setScalar(u.uWave.value > 0 ? 5.6 : 2); }
  /** What the two figures carry. */
  take(m: HeldModel) { for (const f of this.figures) f.take(m); }
  /** Has the one you leave, or the one you'll be, stand like this. */
  stand(which: 0 | 1, p: PoseInput | Rig) { const { rig } = this.figures[which]; if (p instanceof Rig) rig.mimic(p); else rig.pose({ ...p, dt: Infinity }); }
  off() { this.figures.forEach((f) => f.show(false)); this.cards.visible = this.orb.visible = this.post.visible = false; for (const p of this.pools) p.mesh.visible = false; }
  /** The mark you aim with: a ring where your feet would be, and an orb where your eyes would. */
  mark(at: THREE.Vector3, away: number) { this.at.copy(at); this.lay(1, this.at, { pool: 0.62 + 0.05 * Math.sin(shared.uTime.value * 3.1), ring: 1 }); this.hang(0, away); }
  private hang(u: number, away: number) { const y = 1.7 * (1 - u); this.orb.visible = this.post.visible = u < 1; this.orb.position.set(this.at.x, this.at.y + Math.max(0.05, y), this.at.z); this.orb.scale.setScalar((1 + 0.05 * away) * (1 - 0.6 * u)); this.post.position.copy(this.at); this.post.scale.set(1 + 0.06 * away, Math.max(0.01, y - 0.1), 1 + 0.06 * away); }
  /** Draws somebody's trip round their own body, wherever that stands now. */
  round(who: Rig, t: Trip, away: number, feet: number) { fade(who, t, this.tint, feet); if (t.cut === null && t.s < FADE + 0.5) this.stand(t.s < FADE ? 0 : 1, who); this.trip(t, false, away, feet); }
  /** How much room there is round where you'll land. */
  private feel(at: THREE.Vector3) { if (!this.world || this.felt.equals(at)) return; this.felt.copy(at); const o = at.clone().setY(at.y + 0.5), down = new THREE.Vector3(0, -1, 0);
    this.u.uReach.value.forEach((q, i) => { const w = (i / RAYS) * Math.PI * 2, d = new THREE.Vector3(Math.cos(w), 0, Math.sin(w)), far = this.world!.cast(o, d, 9)?.distance ?? 9, floor = this.world!.cast(o.clone().addScaledVector(d, Math.min(far - 0.05, 2.4)), down, 1.6); q.set(far, floor ? floor.point.y - at.y : 0); }); }
  /** Draws a trip as it stands. `eyes` leaves out whatever you'd be standing inside. */
  trip(t: Trip, eyes: boolean, away = 9, feet = t.to.y) {
    if (over(t)) { this.off(); return; } const { s, from, to } = t, k = strength(t), { u } = this; u.uS.value = look(s); u.uK.value = k; u.uFrom.value.copy(from); u.uTo.value.copy(to); u.uNear.value = +eyes; this.cards.visible = true; this.at.copy(to); this.feel(to);
    const there = s >= FADE, part = taken(s), gone = Math.max(apart(s), 1 - k);
    this.figures[0].show(eyes ? there : gone < 1, 1, gone, there ? undefined : part, from.y); this.figures[1].show(eyes ? !there : !there || part.lo < 1.35, there ? 1 : risen(s), 1 - k, there ? part : undefined, there ? feet : to.y);
    const w = look(s); this.lay(0, from, { pool: 0.95 * seg(w, 0, 0.3, OUT) * (1 - seg(w, LOOK + 0.2, LOOK + 1)), k }); this.lay(1, to, { pool: (0.62 + 0.55 * seg(w, 0.05, 0.4, OUT)) * (1 - seg(w, LOOK, LOOK + 0.4)), ring: 1 - seg(w, 0.1, 0.45), wave: seg(w, LOOK, LOOK + 0.95, (x) => x), k });
    this.hang(seg(s, 0, 0.17, IN), away);
  }
}
/** Puts a real body as far into shadow as its trip says. Between leaving and arriving there's nothing of it left. */
export function fade(rig: Rig, t: Trip | null, tint: THREE.Color, feet = 0) {
  const on = !!t && t.cut === null && t.s < FADE + 0.44, at = on ? { ...taken(t.s), feet, tint } : null; band(rig.root, at); band(rig.gun, at);
}

/** Everybody else's trips. There's a bit of shadow for each, kept for whoever goes next. */
export class Shades {
  readonly group = new THREE.Group(); private sets: { shade: Shade; who: Rig | null; gun: THREE.Object3D | undefined }[] = [];
  constructor(private soldier: THREE.Object3D, private visor: number, private world: Collision | null) {}
  show(who: Rig, t: Trip | null, feet = 0) {
    let s = this.sets.find((q) => q.who === who); if (!t || over(t)) { if (s) this.rid(s); return; }
    if (!s) { s = this.sets.find((q) => !q.who); if (!s) { const shade = new Shade(this.soldier, this.visor); shade.world = this.world; this.group.add(shade.group); this.sets.push((s = { shade, who, gun: undefined })); } s.who = who; }
    const held = who.holding; if (held && held.root !== s.gun) { s.gun = held.root; s.shade.take(held); } s.shade.round(who, t, 9, feet);
  }
  private rid(s: Shades["sets"][number]) { fade(s.who!, null, s.shade.tint); s.shade.off(); s.who = null; }
  off() { for (const s of this.sets) if (s.who) this.rid(s); }
}

const PUFFS = 46, MOTES = 26;
/** The dark that gathers round your own hand, up close. Drawn through the lens your hands are. */
export class Murk {
  private u = { uS: { value: -1 }, uHand: { value: new THREE.Vector3() }, uTint: { value: new THREE.Color() }, uTime: shared.uTime, uVmProj: shared.uVmProj }; readonly mesh: THREE.Mesh;
  constructor() {
    this.mesh = cards(PUFFS + MOTES, seeded(PUFFS + MOTES, 4, (_, r) => [r(), r(), r(), r()]), seeded(PUFFS + MOTES, 1, (i) => [+(i >= PUFFS)]), this.u, `
        ember = kind; bool out_ = seed.w > 0.72; float u, w = seed.y * 6.283, spin; vec2 lie; vec3 way = normalize( vec3( cos( w ), sin( w ), ( seed.z - 0.5 ) * 0.6 ) );
        if ( ! out_ ) { u = ( uS - seed.x * 0.3 ) / 0.26; spin = u * 3.0; way.xy = mat2( cos( spin ), sin( spin ), -sin( spin ), cos( spin ) ) * way.xy; p = uHand + way * mix( 0.3, 0.015, ease( clamp( u, 0.0, 1.0 ) ) ); size = mix( 0.058, 0.03, u ); }
        else { u = ( uS - F + 0.02 ) / ( 0.2 + 0.2 * seed.x ); p = uHand + way * ( 0.03 + 0.34 * ease( clamp( u, 0.0, 1.0 ) ) ); p.y -= 0.05 * u; size = mix( 0.035, 0.09, u ); }
        if ( u > 0.0 && u < 1.0 ) a = sin( 3.1416 * sqrt( u ) ) * ( ember > 0.5 ? 0.5 : 0.8 ); if ( ember > 0.5 ) size = 0.0028;
        /* drawn out along the way it's moving, so it streams instead of puffing */ lie = normalize( way.xy + 1e-4 ); if ( ! out_ ) lie = normalize( lie + vec2( -lie.y, lie.x ) * 1.6 );`,
      "gl_Position = uVmProj * vec4( p + vec3( ember > 0.5 ? position.xy * size : ( lie * position.y * 1.9 + vec2( lie.y, -lie.x ) * position.x * 0.75 ) * size, 0.0 ), 1.0 ); gl_Position.z = gl_Position.z * 0.09 - 0.905 * gl_Position.w;");
    const m = this.mesh.material as THREE.ShaderMaterial; m.vertexShader = `uniform vec3 uHand; uniform mat4 uVmProj;\n${m.vertexShader}`; this.mesh.visible = false;
  }
  put(s: number, hand: THREE.Vector3, tint: THREE.Color) { this.mesh.visible = s >= 0 && s < FADE + 0.42; this.u.uS.value = look(s); this.u.uHand.value.copy(hand); this.u.uTint.value.copy(tint); }
}
