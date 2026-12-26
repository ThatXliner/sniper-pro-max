import { expect, test } from "bun:test";
import { RIFLES, plain, type Settings } from "../src/game/config";
import { Score } from "../src/game/score";
import { Stats, type MatchRecord } from "../src/net/stats";

const settings = (over = {}) => ({ map: "souk", mode: "endless", difficulty: "chill", room: "open", code: "s3cret", name: "Ana", tool: "blink", pick: 0, loadouts: RIFLES.map((r) => plain(r.id)), ...over }) as unknown as Settings;
const watch = (s: Settings, practice = false, who = () => "player-1") => { const sent: [string, Record<string, string | number>][] = [], posted: MatchRecord[] = [], score = new Score(practice); let t = 0; return { sent, posted, score, stats: new Stats(s, () => score, () => 7, (n, d) => sent.push([n, d]), () => t, (r) => posted.push(r), who), wait: (seconds: number) => (t += seconds * 1000) }; };

test("a match counts once however often it's paused, with how it went", () => {
  const w = watch(settings()); w.stats.phase("menu"); expect(w.sent.length).toBe(0); w.stats.phase("playing"); w.wait(20); w.stats.phase("paused"); w.stats.phase("playing"); w.wait(10); w.score.kills = 7; w.score.deaths = 2; w.score.best = 5; w.stats.phase("paused"); w.stats.phase("menu"); w.stats.end();
  expect(w.sent.map(([n]) => n)).toEqual(["Match started", "Match ended"]); expect(w.sent[1]![1]).toMatchObject({ map: "souk", mode: "endless", bots: "chill", gun: "intervention", character: "blink", parts: "none", seconds: 30, result: "left", level: 7, kills: 7, assists: 0, deaths: 2, streak: 5 });
});
test("closing the tab ends the match, and the next one counts again", () => { const w = watch(settings()); w.stats.phase("playing"); w.stats.end(); w.stats.phase("playing"); w.stats.phase("over"); expect(w.sent.length).toBe(4); });
test("names and invite codes never leave", () => { const w = watch(settings({ mode: "live", room: "friends" })); w.stats.phase("playing"); w.stats.phase("menu"); expect(JSON.stringify(w.sent)).not.toMatch(/s3cret|Ana/); expect(w.sent[0]![1].mode).toBe("live friends"); });
test("a finished match says how it went, and each weapon fired gets its own count", () => {
  const w = watch(settings()); w.stats.phase("playing"); w.score.shot("AWP"); w.score.shot("AWP"); w.score.kill({ zone: "head", distance: 50, tags: { scoped: true, sinceScoped: 2, airborne: false, sliding: false, walls: 0, smoke: false, bodies: 0 }, revenge: false, saved: false, weapon: "AWP" }, 0); w.stats.phase("over", true);
  const [, ended] = w.sent.find(([n]) => n === "Match ended")!; expect(ended).toMatchObject({ result: "won", kills: 1, heads: 1, shots: 2, longest: 50 }); expect(ended.xp).toBeGreaterThan(0);
  expect(w.sent.filter(([n]) => n === "Weapon used").map(([, d]) => d)).toEqual([{ gun: "AWP", mode: "endless", bots: "chill", kills: 1, heads: 1, shots: 2, hits: 0 }]);
});

test("a finished match is posted once to the server, with its own id, this browser's player and each weapon", () => {
  const w = watch(settings()); w.stats.phase("playing"); w.wait(42); w.score.shot("AWP"); w.score.shot("AWP"); w.stats.phase("over", true); w.stats.end();
  expect(w.posted.length).toBe(1); const [r] = w.posted, ended = w.sent.find(([n]) => n === "Match ended")![1];
  expect(r).toMatchObject({ ...ended, player: "player-1", weapons: [{ gun: "AWP", kills: 0, heads: 0, shots: 2, hits: 0 }] }); expect(r!.id).toMatch(/^[\w-]{8,64}$/);
  w.stats.phase("playing"); w.stats.phase("over", false); expect(w.posted[1]!.id).not.toBe(r!.id);
});
test("sandbox and practice matches are never posted, though the counter still hears of them", () => {
  const box = watch(settings({ mode: "sandbox", sandbox: { level: "ducks" } })); box.stats.phase("playing"); box.stats.phase("menu"); expect(box.posted).toEqual([]); expect(box.sent.length).toBe(2);
  const practice = watch(settings(), true); practice.stats.phase("playing"); practice.stats.phase("menu"); expect(practice.posted).toEqual([]);
});
test("no match is posted without an anonymous player id to count it under", () => { const w = watch(settings(), false, () => ""); w.stats.phase("playing"); w.stats.phase("menu"); expect(w.posted).toEqual([]); expect(w.sent.length).toBe(2); });
test("what is posted never holds a name or an invite code", () => { const w = watch(settings({ mode: "live", room: "friends" })); w.stats.phase("playing"); w.stats.phase("menu"); expect(w.posted.length).toBe(1); expect(JSON.stringify(w.posted)).not.toMatch(/s3cret|Ana/); expect(w.posted[0]!.mode).toBe("live friends"); });
