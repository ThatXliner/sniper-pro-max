import * as THREE from "three";
import type { Pipeline } from "../engine/pipeline";
import { settled, turns } from "../engine/rehearse";
import { makeWorld, unload, type Made } from "../engine/world";
import { loadMap } from "../world/build";
import type { Nav } from "./nav";

/** A place that's ready to stand where this one does. */
export interface Next { made: Made; nav: Nav }
/** Milliseconds before it's tried again after something didn't arrive. */
const AGAIN = 5000;
const frame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));
/** Builds the place a run goes to next while this one is played, a little every frame, so it can take over in one. */
export class Growth {
  private at: { map: string; next: Next | null; dropped: boolean } | null = null;
  constructor(private scene: THREE.Scene, private cam: THREE.PerspectiveCamera, private pipe: Pipeline, /** nobody is fighting */ private quiet: () => boolean) {}
  /** Starts on a map, unless it's already on its way. */
  want(map: string) {
    if (this.at?.map === map) return; this.drop(); const at = (this.at = { map, next: null, dropped: false } as NonNullable<Growth["at"]>);
    this.make(map, () => !at.dropped).then((next) => { if (at.dropped) { if (next) unload(next.made.world.group); } else if (next) at.next = next; }, (e) => { console.error("the next site", e); setTimeout(() => { if (this.at === at) this.at = null; }, AGAIN); });
  }
  ready(map: string) { return this.at?.map === map && !!this.at.next; }
  /** Hands over a map that's ready. */
  take(map: string): Next | null { if (!this.ready(map)) return null; const { next } = this.at!; this.at = null; return next; }
  drop() { if (!this.at) return; this.at.dropped = true; if (this.at.next) unload(this.at.next.made.world.group); this.at = null; }
  private async make(map: string, still: () => boolean): Promise<Next | null> {
    const { scene, cam, pipe } = this, r = pipe.renderer, made = await makeWorld(await loadMap(map), scene, pipe, undefined, turns(4, frame)), { group } = made.world, nav = await made.world.nav; await frame(); if (!still()) return { made, nav };
    // three sends a shape the first time it's drawn, so each is drawn once where nobody sees it, a few a frame
    const bare = new THREE.MeshBasicMaterial({ colorWrite: false, depthTest: false, depthWrite: false }), aside = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }), stage = new THREE.Scene(), shapes = new Set<THREE.BufferGeometry>(); group.traverse((o) => { if (o instanceof THREE.Mesh) shapes.add(o.geometry as THREE.BufferGeometry); });
    let sent = 0; for (const g of shapes) {
      const one = new THREE.Mesh(g, bare); one.frustumCulled = false; stage.add(one); const was = r.getRenderTarget(); r.setRenderTarget(aside); r.render(stage, cam); r.setRenderTarget(was); stage.remove(one);
      sent += Object.values(g.attributes).reduce((n, a) => n + (a as THREE.BufferAttribute).array.byteLength, 0); if (sent > 1.5e6) { sent = 0; await frame(); if (!still()) break; }
    }
    bare.dispose(); aside.dispose(); await settled(r);
    for (const t of made.textures) { if (!still()) break; r.initTexture(t); await frame(); }
    if (still()) { const parts = await pipe.build(scene, cam, [group], undefined, still); /* one big picture holds up a frame */ while (still() && !this.quiet()) await frame(); await pipe.hang(parts, undefined, still); } group.removeFromParent(); await turns()(); return { made, nav };
  }
}
