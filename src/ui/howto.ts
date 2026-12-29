import type { Action } from "../engine/keys";
import { CHARACTERS } from "../game/characters";
import type { Legs, Physics, Tool } from "../game/config";
import { button, h } from "./dom";

/** What the page needs to know about you right now, so it never says a key you haven't got or a move your settings leave out. */
export interface Ctx { key: (a: Action) => string; legs: Legs; stamina: boolean; toggleAds: boolean; tool: Tool; physics: Physics }
export type Tab = "movement" | "guns";
/** `text` names keys as `{jump}`, which become the player's own key for that action. Nothing a rebalance would change goes in a title or a line: no damage, metres, seconds or percentages. */
export interface Entry { title: string; text: (c: Ctx) => string; /** only with the Flow legs setting */ flow?: true; /** the character's power, which is the one you play as */ tool?: Tool }
export interface Group { title: string; note?: (c: Ctx) => string; entries: Entry[] }

export const TABS: { id: Tab; label: string }[] = [{ id: "movement", label: "Movement" }, { id: "guns", label: "Guns" }];

/** How each power is used, in the player's own keys. */
const POWERS: Record<Tool, (c: Ctx) => string> = {
  grapple: () => "Aim at anything and press {tool} to fire a hook that pulls you there. Press {jump} to let go. Let go with rope still to reel in and you're slung where you're looking. Hooks come back with time, and a kill hands you one.",
  blink: () => "Press {tool}, look where you want to be, then {fire} to go there. {ads} backs out. You arrive quietly, still moving the way you went in, so a slide comes out a slide.",
  wall: () => "Hold {tool} to see where the wall goes, and let go to raise it. {fire} instead if you change your mind. Your side sees and shoots through it, and the other side sees frosted ice. Every round you send through chips it. It melts away after a while, and each part of it can be shot down.",
  pulse: () => "Press {tool} to see every enemy through the walls for a little while. The number on each is how much stone is in the way.",
  updraft: () => "Press {tool} to be thrown straight up. You carry more than one. Hold {jump} on the way down to glide.",
  none: () => "No power, so there's nothing to press. Your stamina fills back up faster.",
};

const MOVEMENT: Group[] = [
  { title: "Getting around", entries: [
    { title: "Move and jump", text: () => "{forward} {left} {back} {right} walk. {jump} jumps. Press it again just before you land and you hop straight back up." },
    { title: "Sprint", text: () => "Hold {sprint} while you go forward. You can't sprint while you're aiming." },
    { title: "Crouch", text: () => "Tap {slide} when you're walking or standing still, and again to stand." },
    { title: "Climb ledges and windows", text: () => "Run at a ledge and press {jump}. You can also hold {jump} in the air as you reach one. A window you can't stand through, you tuck up small and climb out the other side." },
  ] },
  { title: "Speed", entries: [
    { title: "Slide", text: () => "Tap {slide} while you sprint. Hold {sprint} to steer it. Let go and it goes straight, so you can look around. Tap {sprint} again to stand up, or {slide} to crouch." },
    { title: "Jump out of a slide", text: () => "Press {jump} mid-slide and you keep the speed through the air." },
    { title: "Slide-hop chain", text: () => "Sprint, jump, then tap {slide} in the air for a push. Land, tap {sprint} to get up without losing the speed, and jump again. Do it over and over to go faster than a plain sprint." },
    { title: "Kick", text: () => "Tap {sprint} just after you hop out of a slide to add a little kick." },
  ] },
  { title: "In the air", entries: [
    { title: "Carve", text: () => "Hold a strafe key ({left} or {right}) in the air and turn your mouse the same way. Your speed builds as you curve." },
    { title: "Dive", text: () => "Tap {dive} while you run or slide to drop flat. Lying flat stops you almost at once. {jump} or {sprint} gets you up." },
    { title: "Super jump", text: (c) => c.physics === "core" ? "Sprint, jump, and tap {dive} at the top of the jump. It throws you up again from there, and you land flat." : "Tap {dive} while you're going up from a jump. The nearer the top you press it, the higher you go, and you throw yourself the way you're holding. You land flat, and {sprint} gets you up." },
  ] },
  { title: "Stamina", note: (c) => (c.stamina ? "Stamina is on, which is the default." : "Stamina is off in Settings, so you wait between moves instead."), entries: [
    { title: "What uses it up", text: (c) => c.stamina ? "Walking, sprinting and hopping are free. A slide, a dive, a push in the air and a double jump each take a bite. It fills again when you ease off." : "Walking, sprinting and hopping are free. A slide, a dive, a push in the air and a double jump each make you wait before you can do another, and the bigger the move, the longer the wait." },
  ] },
  { title: "Flow legs", note: (c) => (c.legs === "flow" ? "You're on Flow legs, so all of these work." : "You're on Classic legs, so these don't work yet. Pick Flow in the Legs choice on the Play page."), entries: [
    { title: "Run along a wall", flow: true, text: () => "In the air, fly at a wall with {forward} held. You run along it for a while." },
    { title: "Jump off a wall", flow: true, text: () => "Press {jump} against a wall in the air to hop off it. The faster you hit it, the faster you leave." },
    { title: "Wall to wall", flow: true, text: (c) => c.physics === "core" ? `Hop from one wall to another to climb${c.stamina ? ", and it costs nothing" : ""}. You can hop off the same wall again too${c.stamina ? ", but that costs stamina, so the bar decides how high one wall takes you" : ""}.` : "Hop from one wall to another to climb. Using the same wall again gives you less each time." },
    { title: "Double jump", flow: true, text: (c) => `Press {jump} again in the air. You get one each time you leave the ground or a new wall${c.stamina ? ", and it costs stamina" : ""}.` },
  ] },
];

const GUNS: Group[] = [
  { title: "The basics", entries: [
    { title: "Fire and reload", text: () => "{fire} fires. {reload} reloads. Once the new magazine has clicked in, swap guns, pull your knife or throw a grenade to skip the rest of the reload. Do it sooner and you've reloaded nothing. If a round was still in the gun, {fire} skips the rest too." },
    { title: "Aim", text: (c) => c.toggleAds ? "Tap {ads} to look down the sight, and again to come out. Settings can make it a hold instead." : "Hold {ads} to look down the sight. Settings can make it a tap on and a tap off instead." },
    { title: "Zoom", text: () => "Roll the mouse wheel while you're scoped to switch between a sight's two zoom levels, up for closer. Some sights only have one. When you aren't aiming, the wheel swaps between your two guns." },
    { title: "Swap guns", text: () => "{primary} is your main gun, {secondary} your second, {knife} your knife. {loadout} picks another gun for your next spawn." },
  ] },
  { title: "Know your gun", entries: [
    { title: "Bolt action", text: () => "Working the bolt after a shot takes you out of the scope. Hold {ads} to come back in. A straight-pull bolt, which you fit in the loadout, lets you stay in. Single-shot rifles with a scope, like the Sharps, take you out while they load too." },
    { title: "Backup sight", text: () => "If you fit a second sight in the loadout, {sight} swaps between it and your main one, even while you aim." },
    { title: "Both barrels", text: () => "On a double-barrelled gun like the Coach Gun, {barrels} switches between one barrel at a time and both at once. Both kick like a mule and leave you reloading." },
    { title: "The Brown Bess", text: () => "It reloads in steps: bite the cartridge, prime the pan, pour the powder, ram the ball, put the rod back and cock. You can't fire until it's cocked. Pull the trigger while the ramrod is still in the barrel and the ramrod flies out as the shot." },
    { title: "Bullet drop", text: () => "Bullets fall as they fly. Snipers shoot so fast they're nearly flat. The old guns, the Mosin-Nagant, the Sharps and the Brown Bess, throw slow bullets that drop, so aim above a far target and lead a moving one." },
    { title: "Shooting through walls", text: () => "A bullet can go through thin cover and lose some of its punch on the way. The heavier the gun, the less it loses. A heavy rifle like the Barrett shrugs off most walls." },
  ] },
  { title: "Knife", entries: [
    { title: "Pull your knife", text: () => "{knife} takes it out, and you run faster with it. Press it again to put it away. {fire} swings it." },
    { title: "Quick cut", text: () => "Tap {melee} for one quick cut, then your gun comes back. Hold {melee} and the knife stays out." },
    { title: "Bayonet", text: () => "With the Brown Bess, {melee} is a thrust of the bayonet instead." },
  ] },
  { title: "Grenades and cans", entries: [
    { title: "Throw a grenade", text: () => "Hold {nade} to pull the pin, and let go to throw. Keep holding to cook it, so it goes off sooner after it lands. A frag blows on a timer, an impact grenade blows when it touches something, and a stun grenade blinds whoever faces it, you too." },
    { title: "Smoke", text: () => "{smoke} works the same way, and throws a cloud to hide in." },
    { title: "Energy drink", text: () => "If you picked the drink for your grenade slot, {nade} cracks it open. A few swallows and you're quicker on your feet for a while." },
    { title: "They come back", text: () => "Grenades, smoke and drinks fill up again after a while, so use them." },
  ] },
  { title: "Your character", note: () => "Pick who you play as on the Character page. Everyone has one power on a key, and one thing that's always true.", entries: [
    ...CHARACTERS.map<Entry>((c) => ({ title: `${c.name}: ${c.plain.toLowerCase()}`, tool: c.tool, text: POWERS[c.tool] })),
  ] },
];


export const PAGES: Record<Tab, Group[]> = { movement: MOVEMENT, guns: GUNS };

/** Puts the player's keys into a line. Every `{name}` has to be an action, which the test checks. */
export const say = (text: string, key: Ctx["key"]) => text.replace(/\{([a-z]+)\}/g, (_, a: Action) => `<kbd>${key(a)}</kbd>`);

/** One tab of the page. */
/** `learn` opens the tutorial, for trying the moves rather than reading about them. */
export function howto(c: Ctx, tab: Tab, pick: (t: Tab) => void, learn?: () => void) {
  const d = h("section", "sheet howto", "<h2>How to play</h2>"), tabs = h("div", "opts");
  if (learn) { const p = h("p", "learn", "Rather try them than read about them? "); p.append(button("link", "Open the Tutorial", learn)); d.append(p); }
  for (const t of TABS) { const b = button(t.id === tab ? "on" : "", t.label, () => pick(t.id)); b.setAttribute("aria-pressed", String(t.id === tab)); tabs.append(b); }
  d.append(tabs);
  for (const g of PAGES[tab]) {
    const box = h("div", "topic", `<h3>${g.title}</h3>`); if (g.note) box.append(h("p", "note", g.note(c)));
    for (const e of g.entries) {
      const off = (e.flow && c.legs !== "flow") || false, row = h("div", `move${off ? " off" : ""}${e.tool === c.tool ? " mine" : ""}`, `<b>${e.title}${e.flow ? "<i>Flow</i>" : e.tool === c.tool ? "<i>You</i>" : ""}</b><p>${say(e.text(c), c.key)}</p>`);
      box.append(row);
    }
    d.append(box);
  }
  return d;
}
