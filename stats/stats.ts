// Fetches the totals from the game server and draws them with plain elements and CSS bars.
type Row = Record<string, number | string | null>;
interface Stats { year: number | null; years: number[]; totals: Record<string, number>; accuracy: number | null; levels: Row[]; weapons: Row[]; picks: Row[]; maps: Row[]; legs: Row[]; series: { unit: "day" | "month"; rows: Row[] } }

const ROOT = document.getElementById("stats")!, whole = new Intl.NumberFormat("en-US"), tenth = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 }), two = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const n = (v: unknown) => whole.format(Math.round(Number(v) || 0)), pct = (v: number | null) => (v === null ? "–" : `${tenth.format(v * 100)}%`), nice = (s: unknown) => String(s).replace(/^./, (c) => c.toUpperCase()), rate = (v: unknown) => (v === null || v === undefined ? "–" : two.format(Number(v)));
const hours = (s: number) => { const h = s / 3600; return h >= 100 ? whole.format(Math.round(h)) : tenth.format(h); };
function h(tag: string, props: Record<string, string> | null, ...kids: (Node | string)[]) { const e = document.createElement(tag); for (const [k, v] of Object.entries(props ?? {})) e.setAttribute(k, v); e.append(...kids); return e; }
/** A label, a bar as long as value is of top, and the number. */
const bar = (label: string, value: number, top: number, shown: string, title = "") => h("div", { class: "row", title }, h("span", null, label), h("span", { class: "bar" }, h("i", { style: `width:${top > 0 ? (value / top) * 100 : 0}%` })), h("span", null, shown));
const section = (title: string, note: string, ...body: Node[]) => h("section", null, h("h2", null, title), ...(note ? [h("p", null, note)] : []), ...body);
const rows = (...r: Node[]) => h("div", { class: "rows" }, ...r);
const top = (r: Row[], k: string) => Math.max(0, ...r.map((x) => Number(x[k]) || 0));

/** Every day (or month) from the first to the last, so quiet ones show as gaps. */
function fill(series: Stats["series"]) {
  const by = new Map(series.rows.map((r) => [String(r.at), Number(r.matches)])); if (!series.rows.length) return [];
  const first = String(series.rows[0]!.at), last = String(series.rows.at(-1)!.at), out: [string, number][] = [];
  if (series.unit === "month") { let [y, m] = first.split("-").map(Number) as [number, number]; for (;;) { const k = `${y}-${String(m).padStart(2, "0")}`; out.push([k, by.get(k) ?? 0]); if (k >= last) break; if (++m > 12) { m = 1; y++; } } return out; }
  for (let t = Date.parse(first); ; t += 864e5) { const k = new Date(t).toISOString().slice(0, 10); out.push([k, by.get(k) ?? 0]); if (k >= last) break; }
  return out;
}

function draw(s: Stats, pick: (year: number | null) => void) {
  const t = s.totals, scope = s.year === null ? "All time" : String(s.year);
  const years = h("div", { class: "years", role: "group", "aria-label": "Year" }, ...[null, ...s.years].map((y) => { const b = h("button", { type: "button", ...(y === s.year ? { class: "on", "aria-pressed": "true" } : { "aria-pressed": "false" }) }, y === null ? "All time" : String(y)); b.onclick = () => pick(y); return b; }));
  if (!t.matches) { ROOT.replaceChildren(years, h("p", { class: "empty" }, s.year === null ? "No matches counted yet." : `No matches counted in ${s.year}.`), h("p", { class: "dim" }, "Matches show up here a few seconds after they end.")); return; }
  const lead = h("p", { class: "lead" }, `${scope}: `, h("b", null, n(t.players)), ` ${t.players === 1 ? "player" : "players"}, `, h("b", null, n(t.matches)), " matches, ", h("b", null, n(t.kills)), " kills.");
  const big = h("div", { class: "big" }, ...([[n(t.players), "players"], [n(t.kills), "kills"], [n(t.heads), "headshots"], [hours(t.seconds!), "hours played"], [`${n(t.longest)} m`, "longest kill"], [pct(s.accuracy), "accuracy"]] as const).map(([v, l]) => h("div", null, h("b", null, v), h("span", null, l))));
  const lv = s.levels, kpm = top(lv, "perMinute");
  const levels = section("By difficulty", "Offline matches only. Kills per minute and kills per death, for each bot level.", h("div", { class: "rows levels" }, h("div", { class: "row head" }, h("span", null, "Level"), h("span", null, "Kills per minute"), h("span", null, "Matches"), h("span", null, "K/D"), h("span", null)),
    ...lv.map((r) => h("div", { class: "row" }, h("span", null, String(r.name)), h("span", { class: "bar" }, h("i", { style: `width:${kpm > 0 ? (Number(r.perMinute) / kpm) * 100 : 0}%` })), h("span", { class: "dim" }, n(r.matches)), h("span", null, rate(r.kd)), h("span", { class: "dim" }, rate(r.perMinute) + "/min")))));
  const wk = top(s.weapons, "kills"), weapons = section("Kills by weapon", "", rows(...s.weapons.map((r) => bar(String(r.gun), Number(r.kills), wk, n(r.kills), `${n(r.heads)} headshots, ${pct(Number(r.shots) ? Number(r.hits) / Number(r.shots) : null)} accuracy`))));
  const pk = top(s.picks, "matches"), picks = section("Most picked guns", "The main rifle each match started with.", rows(...s.picks.map((r) => bar(String(r.name), Number(r.matches), pk, n(r.matches)))));
  const mk = top(s.maps, "matches"), maps = section("Maps", "", rows(...s.maps.map((r) => bar(nice(r.map), Number(r.matches), mk, n(r.matches)))));
  const lm = top(s.legs, "matches"), legs = s.legs.length ? section("Classic or Flow", "Matches by movement style.", rows(...s.legs.map((r) => bar(nice(r.legs), Number(r.matches), lm, n(r.matches), `${rate(r.perMinute)} kills per minute, ${rate(r.kd)} K/D`)))) : null;
  const days = fill(s.series), most = Math.max(1, ...days.map(([, c]) => c)), fmt = (k: string) => (s.series.unit === "month" ? k : new Date(k).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }));
  const chart = days.length ? section(s.series.unit === "day" ? "Matches per day" : "Matches per month", "", h("div", { class: "cols", role: "img", "aria-label": `Matches per ${s.series.unit}, busiest ${n(most)}` }, ...days.map(([k, c]) => h("i", { style: `height:${(c / most) * 100}%`, title: `${fmt(k)}: ${n(c)}` }))), h("div", { class: "axis" }, h("span", null, fmt(days[0]![0])), h("span", null, `busiest: ${n(most)}`), h("span", null, fmt(days.at(-1)![0])))) : null;
  ROOT.replaceChildren(years, lead, big, ...(lv.length ? [levels] : []), ...(s.weapons.length ? [weapons] : []), picks, maps, ...(legs ? [legs] : []), ...(chart ? [chart] : []), h("footer", null, "Every finished match counts, once. No names, only totals. Days are in UTC. Before 26 December 2026 only kills, deaths and time were kept, so headshots, accuracy, weapons and Classic or Flow count from then."));
}

async function show(year: number | null) {
  history.replaceState(null, "", year === null ? location.pathname : `?year=${year}`);
  try { const res = await fetch(year === null ? "/api/stats" : `/api/stats?year=${year}`); if (!res.ok) throw new Error(String(res.status)); draw(await res.json(), show); }
  catch { ROOT.replaceChildren(h("p", { class: "empty" }, "The stats are out of reach right now."), h("p", { class: "dim" }, "Try again in a minute.")); }
}
const asked = new URLSearchParams(location.search).get("year");
void show(asked && /^\d{4}$/.test(asked) ? +asked : null);
