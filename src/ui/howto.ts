import { at as file } from "../engine/files";
import type { Action } from "../engine/keys";
import { CHARACTERS } from "../game/characters";
import type { Legs, Rifle, Tool } from "../game/config";
import { badge } from "./badge";
import { gunDamage } from "./damage";
import { button, h } from "./dom";
import { blasts, drops, healing, knives, matchLine, points, scene, stamina, whereItHits } from "./figures";

/** What the page needs to know about you right now, so it never says a key you haven't got or a move your settings leave out. */
export interface Ctx { key: (a: Action) => string; legs: Legs; toggleAds: boolean; tool: Tool; /** the gun in slot 1 */ gun: Rifle }
export type Tab = "match" | "movement" | "guns" | "gear" | "powers";
/** `text` names keys as `{jump}`, which become the player's own key for that action. Nothing a rebalance would change goes in a title or a line: no damage, metres, seconds or percentages. Those belong in a picture, which works them out. */
export interface Entry { title: string; text: (c: Ctx) => string; /** the lesson that shows it: its clip plays here, and it can be tried */ clip?: string; art?: (c: Ctx) => HTMLElement; /** only with the Flow legs setting */ flow?: true; /** the character's power, which is the one you play as */ tool?: Tool }
/** `figures` go across the top, side by side. */
export interface Group { title: string; note?: (c: Ctx) => string; figures?: ((c: Ctx) => HTMLElement)[]; entries: Entry[] }

export const TABS: { id: Tab; label: string }[] = [{ id: "match", label: "The match" }, { id: "movement", label: "Movement" }, { id: "guns", label: "Shooting" }, { id: "gear", label: "Knives and throws" }, { id: "powers", label: "Powers" }];

/** How each power is used, in the player's own keys. */
const POWERS: Record<Tool, (c: Ctx) => string> = {
  grapple: () => "Aim at anything and press {tool} to fire a hook that pulls you there. Press {jump} to let go. Jump off on the way and you're slung where you're looking, harder the farther the hook bit, the same at any point in the reel. Hooks come back with time, and a kill hands you one.",
  blink: () => "Press {tool}, look where you want to be, then {fire} to go there. {ads} backs out. You arrive quietly, still moving the way you went in, so a slide comes out a slide.",
  wall: () => "Hold {tool} to see where the wall goes, and let go to raise it. {fire} instead if you change your mind. Your side sees and shoots through it, and the other side sees frosted ice. Every round you send through chips it. It melts away after a while, and each part of it can be shot down.",
  pulse: () => "Press {tool} to see every enemy through the walls for a little while. The number on each is how much stone is in the way.",
  updraft: () => "Press {tool} to be thrown the way you look: straight up looking up, a burst forward looking level. You carry more than one. Hold {jump} in the air to glide, and the fall carries you forward wherever you look. Let go of {jump} to drop.",
  none: () => "No power, so there's nothing to press. Your stamina fills back up faster.",
};

const MATCH: Group[] = [
  { title: "Winning", figures: [matchLine], entries: [
    { title: "Every kill is a point", text: () => "Two sides, and each kill counts for yours. Bots fill any seat a person isn't in." },
    { title: "The last stretch", text: () => "Near the end of the clock, powers and grenades come back faster and stamina goes further. A side that's behind can still take it." },
    { title: "Dying", text: () => "You wait a moment, then come back somewhere else. While you wait, {loadout} picks a different gun." },
  ] },
  { title: "Health", figures: [(c) => whereItHits(c.gun), healing], entries: [
    { title: "Aim for the head", text: () => "The same shot does the most to a head and the least to an arm or a leg. Gold means one shot is enough." },
    { title: "Hide to heal", text: () => "Health comes back by itself once nobody has hit you for a while, slowly at first and then faster. Another hit starts the wait again." },
  ] },
  { title: "Points", figures: [points], entries: [
    { title: "Style pays", text: () => "How you got a kill adds to it, and a few quick ones in a row add more each time. Points don't win the match, only kills do." },
    { title: "Helping counts", text: () => "Hurt somebody a teammate finishes and you're paid for the damage you did. Do most of it and it's your kill as well." },
  ] },
  { title: "Level and rank", entries: [
    { title: "Level", art: () => h("figure", "fig token", badge(42)), text: () => "How much you've played. Points turn into XP, and it only ever goes up. The easiest bots don't count toward it." },
    { title: "Rank", art: () => h("figure", "fig token", '<span class="hex big">Gold</span>'), text: () => "How good you are, one on one. Win a ranked match and it goes up, lose and it goes down. You need an account, and a few matches to place." },
  ] },
];

const MOVEMENT: Group[] = [
  { title: "Getting around", entries: [
    { title: "Sprint", clip: "sprint", text: () => "Hold {sprint} while you go forward. You can't sprint while you're aiming." },
    { title: "Climb a ledge", clip: "ledge", text: () => "Run at it and press {jump}, or hold {jump} in the air as you reach one." },
    { title: "Go through a window", clip: "window", text: () => "Jump at it and keep going. You tuck up small and climb out the other side." },
    { title: "Move and jump", text: () => "{forward} {left} {back} {right} walk. {jump} jumps. Press it again just before you land and you hop straight back up." },
    { title: "Crouch", text: () => "Tap {slide} when you're walking or standing still, and again to stand." },
  ] },
  { title: "Going faster", entries: [
    { title: "Slide", clip: "slide", text: () => "Tap {slide} while you sprint. It turns toward the keys you hold. Let go of them and it runs straight, so you can look around." },
    { title: "Jump out of a slide", clip: "hop", text: () => "Tap {jump} twice in a slide: once to stand, once to take that speed into the air. {sprint} then {jump} does the same." },
    { title: "Slide-hop chain", clip: "chain", text: () => "Sprint, jump, and tap {slide} so you land in a slide. Let go of {sprint} in the air, press it as you touch down, run a moment and jump again." },
    { title: "Carve", clip: "carve", text: () => "In the air, let go of {forward}, hold {left} or {right} and turn the mouse the same way, smoothly. Speed builds as you curve." },
    { title: "Slopes", text: () => "A slide speeds up downhill, but only while your keys point down the hill. Let go and it stops where you are." },
  ] },
  { title: "Diving", entries: [
    { title: "Dive", clip: "dive", text: () => "Tap {dive} while you run or slide to drop flat. You stop almost at once. {jump} or {sprint} gets you up." },
    { title: "Super jump", clip: "super", text: () => "Sprint, jump, and tap {dive} at the very top. It throws you up again from there, and you land flat." },
    { title: "Slide super jump", clip: "slidesuper", text: () => "The big one. Slide, jump out of it, and tap {dive} at the top." },
  ] },
  { title: "Stamina", figures: [stamina], entries: [
    { title: "Only the big moves cost", text: () => "The bar fills again once you ease off for a moment." },
  ] },
  { title: "Flow legs", note: (c) => (c.legs === "flow" ? "You're on Flow legs, so all of these work." : "You're on Classic legs, so these don't work yet. Pick Flow in Settings."), entries: [
    { title: "Run along a wall", clip: "wallrun", flow: true, text: () => "In the air, fly at a wall with {forward} held. You run along it for a while." },
    { title: "Jump off a wall", clip: "walljump", flow: true, text: () => "Press {jump} against a wall in the air. The faster you hit it, the faster you leave." },
    { title: "Wall to wall", clip: "climb", flow: true, text: () => "Hop from one wall to another to climb, for free. The same wall twice costs stamina." },
    { title: "Double jump", clip: "double", flow: true, text: () => "Press {jump} again in the air. You get one each time you leave the ground or a new wall." },
  ] },
];

const GUNS: Group[] = [
  { title: "Aiming", entries: [
    { title: "Scope and zoom", clip: "scope", text: (c) => `${c.toggleAds ? "Tap {ads} to look down the sight, and again to come out." : "Hold {ads} to look down the sight."} Roll the wheel while you're in to zoom, if the sight has two levels.` },
    { title: "Bolt action", clip: "bolt", text: (c) => `Working the bolt takes you out of the scope. ${c.toggleAds ? "You go back in by yourself once it's done." : "Keep {ads} held to go straight back in."} A straight-pull bolt lets you stay in.` },
    { title: "Backup sight", text: () => "Fit a second sight in the loadout, and {sight} swaps between the two, even while you aim." },
  ] },
  { title: "Bullets", figures: [drops], entries: [
    { title: "A fast bullet flies flat", clip: "flat", text: () => "Snipers shoot so fast you can put the crosshair right on them, near or far." },
    { title: "A slow one falls", clip: "drop", text: () => "The Mosin-Nagant, the Sharps and the Brown Bess are old and slow. Aim above a far target, and ahead of a moving one." },
    { title: "Through walls", clip: "wall", text: () => "Bullets go through thin cover and lose some punch on the way. The heavier the gun, the less it loses." },
  ] },
  { title: "Your gun at a distance", note: () => "Move along the graph to read it. Anything in the gold part kills in one shot.", figures: [(c) => gunDamage(c.gun, null)], entries: [] },
  { title: "Reloading and swapping", entries: [
    { title: "Cut a reload short", clip: "cancel", text: () => "Once the new magazine clicks in, swap guns, pull your knife or throw something to skip the rest. Any sooner and you've reloaded nothing." },
    { title: "Swap guns", text: () => "{primary} is your main gun, {secondary} your second, {knife} your knife. The wheel swaps the two guns when you aren't aiming. {reload} reloads." },
    { title: "Both barrels", text: () => "On the Coach Gun, {barrels} switches between one barrel at a time and both at once. Both kick like a mule and leave you reloading." },
    { title: "The Brown Bess", text: () => "It loads by hand, a step at a time, and won't fire until it's cocked. Pull the trigger with the ramrod still in the barrel and the ramrod is what flies out." },
  ] },
];

const GEAR: Group[] = [
  { title: "Knives", figures: [knives], entries: [
    { title: "Run with it", text: () => "{knife} takes it out, and you run faster with it. {fire} swings. {knife} again puts it away." },
    { title: "Quick cut", text: (c) => "Tap {melee} for one quick cut, then your gun comes back. Hold it and the knife stays out. With the Brown Bess it's a thrust of the bayonet." },
    { title: "Get behind them", text: () => "A hit from behind does far more than one from the front, with anything here." },
  ] },
  { title: "Grenades", figures: [blasts], entries: [
    { title: "Cook it", clip: "cook", text: () => "Hold {nade} to pull the pin, and let go to throw. Keep holding and it goes off sooner after it lands. Too long and it goes off in your hand." },
    { title: "Smoke", art: () => shot("smoke"), text: () => "{smoke} throws a cloud, whatever else you carry. Hold it to line up the throw, the same way." },
    { title: "Energy drink", art: () => shot("drink"), text: () => "Pick it for your grenade slot and {nade} cracks it open. A few swallows and you're quicker on your feet for a while." },
    { title: "Use them", text: () => "Grenades, smoke and drinks all come back after a while, so there's no point saving them." },
  ] },
];

const CAST: Group[] = [
  { title: "Your character", note: () => "Pick who you play as on the Character page. {tool} uses their power, and a kill brings it back sooner.", entries: [
    ...CHARACTERS.map<Entry>((c) => ({ title: `${c.name}: ${c.plain.toLowerCase()}`, tool: c.tool, art: () => scene(c.tool), text: POWERS[c.tool] })),
  ] },
];

export const PAGES: Record<Tab, Group[]> = { match: MATCH, movement: MOVEMENT, guns: GUNS, gear: GEAR, powers: CAST };

/** A thing's picture on its own. */
const shot = (id: string) => h("figure", "fig shot", `<img src="${file(`/ui/${id}.webp`)}" alt="" loading="lazy" draggable="false"/>`);
/** Plays each clip while it's on screen and stops it when it isn't, so a long page never runs more than you can see. */
const watcher = () => { const seen: IntersectionObserver = new IntersectionObserver((all) => { for (const { target, isIntersecting } of all) { const v = target as HTMLVideoElement; if (!v.isConnected) { seen.unobserve(v); v.pause(); continue; } if (isIntersecting) { v.src ||= v.dataset.src!; void v.play().catch(() => {}); } else v.pause(); } }, { threshold: 0.25 }); return seen; };
/** A lesson's clip, or its picture for somebody who'd rather things held still. */
function clip(id: string, seen: IntersectionObserver) {
  const f = h("figure", "fig clip"), still = file(`/lessons/${id}.webp`); if (matchMedia("(prefers-reduced-motion: reduce)").matches) { f.innerHTML = `<img src="${still}" alt="" loading="lazy" draggable="false"/>`; return f; }
  const v = h("video") as HTMLVideoElement; v.muted = v.loop = v.playsInline = true; v.preload = "none"; v.poster = still; v.dataset.src = file(`/lessons/${id}.webm`); f.append(v); seen.observe(v); return f;
}

/** Puts the player's keys into a line. Every `{name}` has to be an action, which the test checks. */
export const say = (text: string, key: Ctx["key"]) => text.replace(/\{([a-z]+)\}/g, (_, a: Action) => `<kbd>${key(a)}</kbd>`);

/** One tab of the page. `learn` plays these lessons, or opens the tutorial when there are none. */
export function howto(c: Ctx, tab: Tab, pick: (t: Tab) => void, learn: (ids: string[]) => void) {
  const d = h("section", "sheet howto", "<h2>How to play</h2>"), tabs = h("div", "opts parts"), seen = watcher();
  for (const t of TABS) { const b = button(t.id === tab ? "on" : "", t.label, () => pick(t.id)); b.setAttribute("aria-pressed", String(t.id === tab)); b.dataset.tab = t.id; tabs.append(b); }
  d.append(tabs);
  for (const g of PAGES[tab]) {
    const box = h("div", "topic", `<h3>${g.title}</h3>`), shown = h("div", "moves shown"), told = h("div", "moves told"); if (g.note) box.append(h("p", "note", say(g.note(c), c.key)));
    if (g.figures) { const row = h("div", `figs n${g.figures.length}`); row.append(...g.figures.map((f) => f(c))); box.append(row); }
    for (const e of g.entries) {
      const off = (e.flow && c.legs !== "flow") || false, art = e.clip ? clip(e.clip, seen) : e.art?.(c), row = h("div", `move${off ? " off" : ""}${e.tool === c.tool ? " mine" : ""}`);
      if (art) row.append(art); if (e.clip) { const go = button("try", "Try it", () => learn([e.clip!])); go.ariaLabel = `Try it: ${e.title}`; art!.append(go); }
      row.append(h("b", "", `${e.title}${e.tool === c.tool ? "<i>You</i>" : ""}`), h("p", "", say(e.text(c), c.key))); (art ? shown : told).append(row);
    }
    // a few of each share one row, rather than leaving most of one empty
    const n = shown.childElementCount; if (n && n + told.childElementCount <= 4) shown.append(...told.children); if (shown.childElementCount === 4) shown.classList.add("four");
    for (const m of [shown, told]) if (m.childElementCount) box.append(m); d.append(box);
  }
  const more = h("p", "learn", "The best way to learn a move is to do it. "); more.append(button("link", "Open the Tutorial", () => learn([]))); d.append(more); return d;
}
