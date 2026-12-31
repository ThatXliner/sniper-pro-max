import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { lit, shared } from "../engine/lighting";
import type { Overhead } from "../engine/overhead";
import { grasp, type Glove, type Hold } from "./hands";
import { BRASS, DARK, LIE, OLIVE, RED, STEEL, bar, bit, box, rod, type V3 } from "./pieces";
import { SHOWN, type OnPicture } from "./spotting";

/** The picture, in metres of controller: half its width and height, and where its middle is. Then the strip of words under it. */
const GLASS = { wide: 0.115, high: 0.08, y: 0.012 }, STRIP = { high: 0.0085, y: -0.0805 };
/** As many marks as it ever shows. A stronghold's horde is 300 at once. */
const MOST = 360;
/** What a mark is, and how many metres of ground it's drawn over from its middle. */
export type MarkKind = "zombie" | "giant" | "friend" | "you";
const MARK: Record<MarkKind, [kind: number, size: number]> = { zombie: [0, 0.85], giant: [1, 3.2], friend: [2, 1.5], you: [3, 2.2] };
export interface Mark extends OnPicture { kind: MarkKind }
/** Everything on the screen this frame. */
export interface Screen { /** the middle of the picture on the ground, and the way that's up on it */ mid: THREE.Vector2; yaw: number; reticle: OnPicture; /** metres from the reticle that shells land, and that they hurt */ spread: number; hurts: number; marks: readonly Mark[]; called: boolean }

/** Drawn through the gun's own lens, in front of the world, like everything in your hands. */
const PLACE = "gl_Position = uVmProj * modelViewMatrix * vec4( p, 1.0 ); gl_Position.z = gl_Position.z * 0.09 - 0.905 * gl_Position.w;";
/** How bright its screen is, against a world in daylight. */
const GLOW = 0.62;

const rounded = (w: number, h: number, d: number, r: number, hex: number, at: V3, turn?: V3) => bit(new RoundedBoxGeometry(w, h, d, 3, r), hex, at, turn), RUBBER = 0x17191b;
/** The body: a steel tray with a hood round the screen, a rubber grip on each side, an aerial and a cable. */
const body = () => [
  rounded(0.285, 0.232, 0.03, 0.012, OLIVE, [0, 0, -0.018]), rounded(0.262, 0.2, 0.012, 0.005, DARK, [0, -0.001, 0]), box(0.236, 0.182, 0.002, 0x050607, [0, GLASS.y - 0.0085, 0.0062]),
  // the hood stands off the glass, deeper along the top
  box(0.262, 0.007, 0.022, DARK, [0, 0.1, 0.012]), box(0.262, 0.006, 0.011, DARK, [0, -0.098, 0.008]), ...[-1, 1].map((s) => box(0.007, 0.2, 0.015, DARK, [s * 0.1275, 0, 0.009])),
  ...[-1, 1].flatMap((s) => [bit(new THREE.CapsuleGeometry(0.0185, 0.134, 8, 24).scale(1, 1, 1.18), RUBBER, [s * 0.172, -0.012, -0.018]), rounded(0.034, 0.024, 0.024, 0.006, OLIVE, [s * 0.15, 0.062, -0.018]), rounded(0.034, 0.024, 0.024, 0.006, OLIVE, [s * 0.15, -0.084, -0.018]), ...[-0.068, -0.056, -0.044, -0.032, -0.02, -0.008, 0.004, 0.016].map((y) => bit(new THREE.TorusGeometry(0.0181, 0.0014, 6, 28).rotateX(Math.PI / 2).scale(1, 1, 1.18), 0x2a2e31, [s * 0.172, y, -0.018])), ...[-1, 1].map((k) => rod(0.0042, 0.003, STEEL, [s * 0.134, k * 0.106, -0.002], LIE, 6))]),
  // where the thumbs go: a stick on the left and the button on the right, under its guard
  rod(0.0135, 0.005, STEEL, [-0.172, 0.052, 0.004], LIE, 20), rod(0.0135, 0.005, BRASS, [0.172, 0.052, 0.004], LIE, 20), ...[-1, 1].map((s) => bar(0.0016, BRASS, [0.172 + s * 0.0125, 0.052, 0.006], [0.172 + s * 0.0125, 0.067, 0.014])), bar(0.0016, BRASS, [0.1595, 0.067, 0.014], [0.1845, 0.067, 0.014]),
  rod(0.008, 0.022, DARK, [0.112, 0.124, -0.02], undefined, 14), rod(0.0036, 0.13, DARK, [0.112, 0.195, -0.02], undefined, 10, 0.0026), rod(0.0055, 0.012, RED, [0.112, 0.262, -0.02], undefined, 12), rod(0.009, 0.016, STEEL, [-0.108, 0.121, -0.02], undefined, 14), bar(0.0045, RUBBER, [-0.108, 0.13, -0.02], [-0.124, 0.142, -0.06]), bar(0.0045, RUBBER, [-0.124, 0.142, -0.06], [-0.15, 0.08, -0.1]),
];
const stick = () => [rod(0.0042, 0.012, DARK, [0, 0, 0.006], LIE, 12), rod(0.0088, 0.005, RUBBER, [0, 0, 0.0135], LIE, 18, 0.0098)], button = () => [rod(0.0092, 0.008, RED, [0, 0, 0.003], LIE, 20)];

/** What a strike is aimed on: a box with a screen, held in both hands. It only draws what it's told. */
export class Controller {
  readonly root = new THREE.Group(); /** where each hand holds it, once somebody has hands */ holds: { R: Hold; L: Hold } | null = null; private body: THREE.Mesh; private stick: THREE.Mesh; private button: THREE.Mesh; private lean = new THREE.Vector2(); private press = 0;
  private picture: THREE.ShaderMaterial; private words: THREE.ShaderMaterial; private marks: THREE.InstancedBufferGeometry; private spots = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4); private slate: CanvasRenderingContext2D | null = null; private said = "";
  constructor() {
    const metal = lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.2 }), "viewmodel"), part = (g: THREE.BufferGeometry[]) => { const m = new THREE.Mesh(mergeGeometries(g), metal); m.frustumCulled = false; this.root.add(m); return m; };
    this.body = part(body()); this.stick = part(stick()); this.stick.position.set(-0.172, 0.052, 0.006); this.button = part(button()); this.button.position.set(0.172, 0.052, 0.006); this.root.visible = false;
    const { uVmProj, uTime } = shared, half = { value: new THREE.Vector2(SHOWN.wide, SHOWN.high) }, lamp = { value: GLOW }, glass = { value: new THREE.Vector3(GLASS.wide, GLASS.high, GLASS.y) };
    this.picture = new THREE.ShaderMaterial({
      uniforms: { uVmProj, uTime, uHalf: half, uLamp: lamp, uChart: { value: null }, uBox: { value: new THREE.Vector4(0, 0, 1, 1) }, uMid: { value: new THREE.Vector4(0, 0, 1, 0) }, uRing: { value: new THREE.Vector4() }, uCalled: { value: 0 } },
      vertexShader: `uniform mat4 uVmProj; varying vec2 vAt; void main() { vAt = uv * 2.0 - 1.0; vec3 p = position; ${PLACE} }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D uChart; uniform vec4 uBox; uniform vec4 uMid; uniform vec4 uRing; uniform vec2 uHalf; uniform float uLamp; uniform float uTime; uniform float uCalled; varying vec2 vAt;
        float line( float d, float w ) { float e = fwidth( d ); return 1.0 - smoothstep( w, w + e * 1.5, abs( d ) ); }
        void main() {
          vec2 p = vAt * uHalf, at = vec2( uMid.x + uMid.z * p.x - uMid.w * p.y, uMid.y - uMid.w * p.x - uMid.z * p.y ), uv = vec2( at.x - uBox.x, uBox.y - at.y ) * uBox.zw;
          // however dark it is out there, the screen shows it as bright as any other place
          vec3 seen = texture2D( uChart, uv ).rgb, usual = textureLod( uChart, vec2( 0.5 ), 12.0 ).rgb; float mean = dot( usual, vec3( 0.2126, 0.7152, 0.0722 ) ) + 1e-4, l = dot( seen, vec3( 0.2126, 0.7152, 0.0722 ) ) / mean;
          float v = 1.0 - exp( -l * 0.62 ), on = step( 0.0, uv.x ) * step( uv.x, 1.0 ) * step( 0.0, uv.y ) * step( uv.y, 1.0 );
          vec3 col = mix( vec3( 0.012, 0.03, 0.028 ), mix( vec3( 0.3, 0.5, 0.42 ), seen / mean * 0.3, 0.3 ), v * on );
          vec2 grid = abs( fract( at / 10.0 - 0.5 ) - 0.5 ) * 10.0; col += vec3( 0.03, 0.07, 0.06 ) * ( 1.0 - smoothstep( 0.05, 0.22, min( grid.x, grid.y ) ) );
          // solid where the shells come down, dashed as far as they hurt, and a cross at the middle
          vec2 q = p - uRing.xy; float d = length( q ), a = atan( q.y, q.x ), w = 0.16 + 0.24 * uCalled; vec3 hot = mix( vec3( 1.0, 0.72, 0.2 ), vec3( 1.0, 0.25, 0.1 ), uCalled );
          col = mix( col, hot, ( 1.0 - smoothstep( uRing.z - 0.4, uRing.z, d ) ) * ( 0.1 + uCalled * ( 0.2 + 0.15 * sin( uTime * 24.0 ) ) ) );
          float dash = smoothstep( 0.45, 0.5, abs( fract( a * 5.093 ) - 0.5 ) * 2.0 ), cross = max( line( q.x, 0.1 ) * step( abs( q.y ), 2.4 ), line( q.y, 0.1 ) * step( abs( q.x ), 2.4 ) ) * step( 0.7, d );
          col = mix( col, hot, max( max( line( d - uRing.z, w ), line( d - uRing.w, 0.1 ) * dash * 0.75 ), cross ) );
          vec2 edge = smoothstep( vec2( 1.0 ), vec2( 0.93 ), abs( vAt ) ); col *= 0.55 + 0.45 * edge.x * edge.y;
          gl_FragColor = vec4( col * uLamp, 1.0 );
        }`,
    });
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(GLASS.wide * 2, GLASS.high * 2).translate(0, GLASS.y, 0.0085), this.picture);
    this.marks = new THREE.InstancedBufferGeometry(); const quad = new THREE.PlaneGeometry(2, 2); this.marks.index = quad.index; this.marks.setAttribute("position", quad.attributes.position!); this.marks.setAttribute("spot", this.spots.setUsage(THREE.DynamicDrawUsage)); /* one, so the card has drawn a mark before the first strike */ this.marks.instanceCount = 1;
    const dots = new THREE.Mesh(this.marks, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uVmProj, uHalf: half, uLamp: lamp, uGlass: glass },
      vertexShader: `uniform mat4 uVmProj; uniform vec2 uHalf; uniform vec3 uGlass; attribute vec4 spot; varying vec2 vQ; varying vec2 vAt; varying float vKind; void main() { vQ = position.xy; vKind = spot.w; vAt = ( spot.xy + position.xy * spot.z ) / uHalf; vec3 p = vec3( vAt * uGlass.xy + vec2( 0.0, uGlass.z ), 0.0091 ); ${PLACE} }`,
      fragmentShader: /* glsl */ `
        uniform float uLamp; varying vec2 vQ; varying vec2 vAt; varying float vKind;
        void main() {
          if ( abs( vAt.x ) > 1.0 || abs( vAt.y ) > 1.0 ) discard; float d = length( vQ ), e = fwidth( d ), a = 1.0 - smoothstep( 1.0 - e * 1.5, 1.0, d ); vec3 col = vec3( 1.0, 0.16, 0.07 );
          if ( vKind > 2.5 ) { col = vec3( 0.95 ); float side = abs( vQ.x ) - ( 0.9 - vQ.y ) * 0.38, back = -0.75 + 0.35 * ( 1.0 - abs( vQ.x ) ) - vQ.y; a = 1.0 - smoothstep( 0.0, e * 1.5, max( side, back ) ); }
          else if ( vKind > 1.5 ) col = vec3( 0.25, 0.65, 1.0 );
          else if ( vKind > 0.5 ) a *= max( 1.0 - smoothstep( 0.42, 0.42 + e, d ), smoothstep( 0.72 - e, 0.72, d ) );
          else col *= 1.0 - 0.5 * smoothstep( 0.6, 0.9, d );
          gl_FragColor = vec4( col * uLamp * 1.5, a );
        }`,
    })); dots.renderOrder = 1;
    this.words = new THREE.ShaderMaterial({ uniforms: { uVmProj, uLamp: lamp, uWords: { value: null } }, vertexShader: `uniform mat4 uVmProj; varying vec2 vUv; void main() { vUv = uv; vec3 p = position; ${PLACE} }`, fragmentShader: "uniform sampler2D uWords; uniform float uLamp; varying vec2 vUv; void main() { gl_FragColor = vec4( texture2D( uWords, vUv ).rgb * uLamp, 1.0 ); }" });
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(GLASS.wide * 2, STRIP.high * 2).translate(0, STRIP.y, 0.0085), this.words); for (const m of [pane, dots, strip]) { m.frustumCulled = false; this.root.add(m); }
  }
  /** Works out where hands go on it. */
  fit(R: Glove, L: Glove) {
    const { root } = this, home = root.parent; root.removeFromParent(); root.position.set(0, 0, 0); root.quaternion.identity(); root.updateMatrixWorld(true);
    const hand = (g: Glove, s: 1 | -1) => grasp(g, root, { on: this.body, at: [s * 0.19, -0.004, -0.02], palm: [-s, 0, -0.1], fingers: [-s * 0.12, 0.05, -1], seat: [0, 0, -0.012], still: [4], from: [0.3, 0.3, 0.15, 0.02, 0.3, 0.3, 0.15, 0, 0.3, 0.3, 0.15, 0, 0.3, 0.3, 0.15, -0.02, 0.35, -0.35, 0.3, 0.45, 0.3] });
    this.holds = { R: hand(R, 1), L: hand(L, -1) }; home?.add(root);
  }
  /** The ground it shows, or none. */
  set chart(o: Overhead | null) { const u = this.picture.uniforms; u.uChart!.value = o?.target.texture ?? null; if (o) u.uBox!.value.set(o.west, o.south, 1 / o.wide, 1 / o.deep); }
  /** One frame of it in your hands. @param mouse how far the mouse went, for the thumb on the stick */
  show(s: Screen, dt: number, mouse: { x: number; y: number }) {
    const u = this.picture.uniforms, a = this.spots.array as Float32Array; u.uMid!.value.set(s.mid.x, s.mid.y, Math.cos(s.yaw), Math.sin(s.yaw)); u.uRing!.value.set(s.reticle.right, s.reticle.up, s.spread, s.spread + s.hurts); u.uCalled!.value = s.called ? 1 : 0;
    let n = 0, caught = 0; for (const m of s.marks) { if ((m.kind === "zombie" || m.kind === "giant") && Math.hypot(m.right - s.reticle.right, m.up - s.reticle.up) < s.spread) caught++; const [kind, size] = MARK[m.kind]; if (n >= MOST || Math.abs(m.right) > SHOWN.wide + size || Math.abs(m.up) > SHOWN.high + size) continue; a.set([m.right, m.up, size, kind], n++ * 4); }
    this.marks.instanceCount = n; this.spots.clearUpdateRanges(); this.spots.addUpdateRange(0, n * 4); this.spots.needsUpdate = true; this.write(s.called ? "On its way" : "Strike ready", `${caught} in the ring`, s.called);
    const k = 1 - Math.exp(-14 * dt), tip = (v: number) => THREE.MathUtils.clamp(v * 0.05, -0.42, 0.42); this.lean.x += (tip(mouse.x) - this.lean.x) * k; this.lean.y += (tip(mouse.y) - this.lean.y) * k; this.stick.rotation.set(this.lean.y, this.lean.x, 0);
    this.press += ((s.called ? 1 : 0) - this.press) * (1 - Math.exp(-30 * dt)); this.button.position.z = 0.006 - 0.0035 * this.press;
  }
  /** How far down the button is, for the thumb on it. */
  get pressed() { return this.press; }
  private write(left: string, right: string, hot: boolean) {
    const now = `${left}|${right}`; if (now === this.said || typeof document === "undefined") return; this.said = now; const W = 1024, H = 76; let c = this.slate;
    if (!c) { const e = document.createElement("canvas"); e.width = W; e.height = H; c = this.slate = e.getContext("2d")!; const t = new THREE.CanvasTexture(e); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; this.words.uniforms.uWords!.value = t; }
    c.fillStyle = "#0a1513"; c.fillRect(0, 0, W, H); c.font = `700 46px "Archivo Variable", sans-serif`; c.textBaseline = "middle"; c.fillStyle = hot ? "#ff7a4a" : "#ffd27a"; c.textAlign = "left"; c.fillText(left, 22, H / 2 + 3); c.fillStyle = "#d8efe6"; c.textAlign = "right"; c.fillText(right, W - 22, H / 2 + 3); (this.words.uniforms.uWords!.value as THREE.Texture).needsUpdate = true;
  }
}
