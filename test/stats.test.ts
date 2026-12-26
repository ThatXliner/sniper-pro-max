import { expect, test } from "bun:test";
import { RIFLES, plain, type Settings } from "../src/game/config";
import { Score } from "../src/game/score";
import { Stats } from "../src/net/stats";

const settings = (over = {}) => ({ map: "souk", mode: "endless", difficulty: "chill", room: "open", code: "s3cret", name: "Ana", tool: "blink", pick: 0, loadouts: RIFLES.map((r) => plain(r.id)), ...over }) as unknown as Settings;
const watch = (s: Settings) => { const sent: [string, Record<string, string | number>][] = [], score = new Score(); let t = 0; return { sent, score, stats: new Stats(s, () => score, (n, d) => sent.push([n, d]), () => t), wait: (seconds: number) => (t += seconds * 1000) }; };

test("a match counts once however often it's paused, with how it went", () => {
  const w = watch(settings()); w.stats.phase("menu"); expect(w.sent.length).toBe(0); w.stats.phase("playing"); w.wait(20); w.stats.phase("paused"); w.stats.phase("playing"); w.wait(10); w.score.kills = 7; w.score.deaths = 2; w.score.best = 5; w.stats.phase("paused"); w.stats.phase("menu"); w.stats.end();
  expect(w.sent.map(([n]) => n)).toEqual(["Match started", "Match ended"]); expect(w.sent[1]![1]).toEqual({ map: "souk", mode: "endless", bots: "chill", gun: "intervention", character: "blink", seconds: 30, kills: 7, assists: 0, deaths: 2, streak: 5 });
});
test("closing the tab ends the match, and the next one counts again", () => { const w = watch(settings()); w.stats.phase("playing"); w.stats.end(); w.stats.phase("playing"); w.stats.phase("over"); expect(w.sent.length).toBe(4); });
test("names and invite codes never leave", () => { const w = watch(settings({ mode: "live", room: "friends" })); w.stats.phase("playing"); w.stats.phase("menu"); expect(JSON.stringify(w.sent)).not.toMatch(/s3cret|Ana/); expect(w.sent[0]![1].mode).toBe("live friends"); });
