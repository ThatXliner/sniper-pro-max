/** Times single frames on the graphics card, in browsers that let a page do that. The answer comes a few frames later. */
export class CardClock {
  private readonly ext: { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null; private q: WebGLQuery | null = null; private due = false; private asked = false;
  constructor(private readonly gl: WebGL2RenderingContext) { this.ext = gl.getExtension("EXT_disjoint_timer_query_webgl2"); }
  /** Times the next frame, unless the last answer isn't in yet. */
  ask() { if (this.ext && !this.asked) this.due = true; }
  start() { if (!this.due) return false; this.due = false; this.q ??= this.gl.createQuery(); if (!this.q) return false; this.gl.beginQuery(this.ext!.TIME_ELAPSED_EXT, this.q); return true; }
  stop() { this.gl.endQuery(this.ext!.TIME_ELAPSED_EXT); this.asked = true; }
  /** Seconds the frame took, once. Null while there's nothing to tell. */
  read(): number | null {
    const { gl, q } = this; if (!this.asked || !gl.getQueryParameter(q!, gl.QUERY_RESULT_AVAILABLE)) return null;
    this.asked = false; return gl.getParameter(this.ext!.GPU_DISJOINT_EXT) ? null : gl.getQueryParameter(q!, gl.QUERY_RESULT) / 1e9;
  }
}
