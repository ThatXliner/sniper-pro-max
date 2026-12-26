import type { Hail } from "./queue";

/** The match the queue found: which room to take a seat in, on what map, and against whom. */
export interface Found { room: string; map: string; foe: { name: string; r: number; rd: number } }

/** A place in the queue for a ranked match, held for as long as it's open. */
export class Search {
  /** your rating as the server has it, and when the wait began */ r = 0; rd = 0; since = performance.now(); found: Found | null = null; /** why it ended, if it did without a match */ why = "";
  private ws: WebSocket; private ended = false;
  constructor(private change: () => void) {
    this.ws = new WebSocket(`${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/ranked`);
    this.ws.onmessage = (e) => { const m = JSON.parse(e.data as string) as Hail; if (m.t === "in") { this.r = m.r; this.rd = m.rd; this.since = performance.now(); } else if (m.t === "found") this.found = { room: m.room, map: m.map, foe: m.foe }; else this.why = m.why; this.change(); };
    this.ws.onclose = () => { if (this.ended || this.found) return; this.why ||= "Lost the connection to the queue."; this.change(); };
  }
  /** Seconds in the queue. */
  get waited() { return (performance.now() - this.since) / 1000; }
  close() { this.ended = true; if (this.ws.readyState === WebSocket.OPEN) this.ws.send('{"t":"stop"}'); this.ws.close(); }
}
