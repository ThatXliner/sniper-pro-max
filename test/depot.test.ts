import { describe, expect, test } from "bun:test";
import { Depot, type Book, type Ground } from "../src/engine/depot";

const book: Book = { files: ["/bake/a.bin", "/bake/b.bin", "/tex/every.webp", "/tex/both.webp", "/tex/a.webp", "/bake/c.bin"], maps: { a: [0, 2, 3, 4], b: [1, 2, 3], c: [5, 2] } };
/** A browser that keeps files, with what it was asked for in order. */
function ground(kept: string[] = []) {
  const files = new Set(kept), asked: string[] = [], store = new Map<string, string>(), net = { down: false, full: false, busy: false }, name = (u: unknown) => String(u instanceof Request ? new URL(u.url).pathname : u);
  const cache = { keys: async () => [...files].map((f) => new Request(`http://x${f}`)), match: async (u: unknown) => (files.has(name(u)) ? new Response("") : undefined), put: async (u: unknown) => void files.add(name(u)), delete: async (u: unknown) => files.delete(name(u)) };
  const g = { cache: async () => cache, fetch: async (u: string) => { asked.push(u); if (net.down) throw new TypeError("offline"); return new Response("x"); }, store: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) }, busy: () => net.busy, full: async () => net.full } as unknown as Ground;
  return { files, asked, net, g };
}

describe("downloaded maps", () => {
  test("a map comes whole, once, with its light last", async () => {
    const { files, asked, g } = ground(), d = new Depot(book, g); await d.look(); expect(d.has("a")).toBe(false);
    await d.get(["a", "b"]); expect(d.has("a") && d.has("b") && !d.has("c")).toBe(true); expect(asked.length).toBe(5); expect(new Set(asked).size).toBe(5);
    expect(asked.indexOf("/bake/a.bin")).toBe(3); expect(files.size).toBe(5); expect(d.queue).toEqual([]);
  });
  test("removing one leaves what another map is made of", async () => {
    const { files, g } = ground(), d = new Depot(book, g); await d.get(["a", "b"]); await d.drop(["a"]);
    expect([...files].sort()).toEqual(["/bake/b.bin", "/tex/both.webp", "/tex/every.webp"]); expect(d.has("b")).toBe(true);
    await d.drop(["b"]); expect([...files]).toEqual(["/tex/every.webp"]);
  });
  test("what an update took away comes back, and what you removed doesn't", async () => {
    const { files, g } = ground(["/bake/a.bin", "/bake/b.bin", "/tex/every.webp", "/tex/both.webp", "/tex/a.webp"]), d = new Depot(book, g); await d.look(); await d.drop(["b"]);
    files.delete("/bake/a.bin"); const next = new Depot(book, g); await next.tend(); expect(next.has("a")).toBe(true); expect(next.has("b")).toBe(false);
  });
  test("a dropped connection says so, and the rest comes next time", async () => {
    const { net, g } = ground(), d = new Depot(book, g); net.down = true; await d.get(["a"]); expect(d.why).toContain("connection"); expect(d.has("a")).toBe(false);
    net.down = false; await d.tend(); expect(d.has("a")).toBe(true);
  });
  test("with no room left it gives up for good", async () => {
    const { net, g, asked } = ground(), d = new Depot(book, g); net.down = net.full = true; await d.get(["a"]); expect(d.why).toContain("no room"); net.down = false; asked.length = 0; await d.tend(); expect(asked).toEqual([]);
  });
  test("stopping keeps what's here and forgets the rest", async () => {
    const { net, g } = ground(), d = new Depot(book, g); await d.get(["b"]); net.busy = true; const going = d.get(["a", "c"]); d.stop(); await going; expect(d.has("b")).toBe(true); expect(d.queue).toEqual([]); net.busy = false; await d.tend(); expect(d.has("a")).toBe(false);
  });
});
