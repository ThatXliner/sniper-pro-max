import type * as THREE from "three";

/** Pictures that stay sharp when you look along them, with how many samples each takes for it at most. */
const all = new Map<THREE.Texture, number>(); let most = 16;
export function slanted<T extends THREE.Texture>(t: T, samples: number): T { all.set(t, samples); t.addEventListener("dispose", () => all.delete(t)); t.anisotropy = Math.min(samples, most); return t; }
/** Lets every one take up to `n`. What the card has already is told so where it is, since three would send the whole picture again. */
export function setSlant(r: THREE.WebGLRenderer, n: number) {
  if (n === most) return; most = n; const gl = r.getContext() as WebGL2RenderingContext, ext = r.extensions.get("EXT_texture_filter_anisotropic") as EXT_texture_filter_anisotropic | null; if (!ext) return;
  for (const [t, samples] of all) {
    t.anisotropy = Math.min(samples, n); const on = (r.properties.get(t) as { __webglTexture?: WebGLTexture }).__webglTexture; if (!on) continue;
    r.state.bindTexture(gl.TEXTURE_2D, on); gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(t.anisotropy, r.capabilities.getMaxAnisotropy()));
  }
}
