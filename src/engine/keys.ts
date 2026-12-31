export type Action = "forward" | "back" | "left" | "right" | "jump" | "sprint" | "slide" | "dive" | "reload" | "tool" | "smoke" | "nade" | "melee" | "primary" | "secondary" | "knife" | "strike" | "scores" | "loadout" | "fly" | "fire" | "ads" | "sight" | "barrels" | "record" | "keep" | Tweak;
/** What only a sandbox does: save the marker, go back to it, stand a bot in view, clear the bots, slow motion. */
export const TWEAKS = ["spot", "return", "bot", "clear", "slow"] as const;
export type Tweak = (typeof TWEAKS)[number];
/** Which keys and mouse buttons do what. Codes are KeyboardEvent codes, or Mouse0 to Mouse4. */
export type Keys = Record<Action, string[]>;

/** Every action a key can be given, in the order the controls list shows them. */
export const ACTIONS: { id: Action; label: string }[] = [
  { id: "forward", label: "Forward" }, { id: "back", label: "Back" }, { id: "left", label: "Left" }, { id: "right", label: "Right" },
  { id: "jump", label: "Jump, vault, press just before landing to hop" }, { id: "sprint", label: "Sprint" }, { id: "slide", label: "Slide from a sprint or in the air, otherwise crouch" }, { id: "dive", label: "Drop flat, or super jump near the top of a jump" },
  { id: "fire", label: "Fire" }, { id: "ads", label: "Aim" }, { id: "sight", label: "Swap between your main and backup sight" }, { id: "barrels", label: "Fire one barrel or both at once, on a gun that has two" }, { id: "reload", label: "Reload" }, { id: "melee", label: "Quick knife" }, { id: "tool", label: "Your character's power" },
  { id: "nade", label: "Grenade. Hold to cook, let go to throw" }, { id: "smoke", label: "Smoke, held the same way" },
  { id: "primary", label: "Main gun" }, { id: "secondary", label: "Second gun" }, { id: "knife", label: "Knife" }, { id: "strike", label: "Orbital strike, against zombies. Hold to aim it, fire to call it" }, { id: "loadout", label: "Change loadout" }, { id: "fly", label: "Look around while you're dead, or any time against bots" }, { id: "scores", label: "Scores" }, { id: "record", label: "Start or stop recording" }, { id: "keep", label: "Keep the last 20 seconds" },
  { id: "spot", label: "Sandbox marker: save this spot" }, { id: "return", label: "Sandbox marker: go back to it" }, { id: "bot", label: "Sandbox bot where you're looking" }, { id: "clear", label: "Sandbox bots gone" }, { id: "slow", label: "Sandbox slow motion" },
];
/** Two keys can share a job, so changing one never leaves you without the other. */
export const SLOTS_PER_ACTION = 2;
export const DEFAULT_KEYS: Keys = {
  forward: ["KeyW", "ArrowUp"], back: ["KeyS", "ArrowDown"], left: ["KeyA", "ArrowLeft"], right: ["KeyD", "ArrowRight"],
  jump: ["Space"], sprint: ["ShiftLeft", "ShiftRight"], slide: ["KeyC", "ControlLeft"], dive: ["KeyX", "KeyZ"], fire: ["Mouse0"], ads: ["Mouse2"], sight: ["KeyT"], barrels: ["KeyU"], reload: ["KeyR"], melee: ["KeyF", "KeyV"], tool: ["KeyQ", "Mouse1"],
  nade: ["KeyG"], smoke: ["KeyE"], primary: ["Digit1"], secondary: ["Digit2"], knife: ["Digit3"], strike: ["Digit4"], loadout: ["KeyB"], fly: ["KeyP"], scores: ["Tab"], record: ["KeyK"], keep: ["KeyL"],
  spot: ["KeyY"], return: ["KeyH"], bot: ["KeyN"], clear: ["KeyJ"], slow: ["KeyM"],
};

/** Saved keys over the defaults. A key somebody gave a new job stays out of its old one. */
export function keysFrom(saved: Partial<Keys> = {}): Keys {
  const taken = new Set(Object.values(saved).flat());
  return Object.fromEntries(ACTIONS.map(({ id }) => [id, saved[id] ? [...saved[id]!] : DEFAULT_KEYS[id].filter((c) => !taken.has(c))])) as Keys;
}
/** Puts `code` in one slot of an action and takes it off whatever had it. Returns the action that lost it. */
export function bind(keys: Keys, action: Action, slot: number, code: string | null): Action | null {
  let lost: Action | null = null; const at = code ? keys[action].indexOf(code) : -1;
  if (at >= 0) { const mine = [...keys[action]]; [mine[at], mine[slot]] = [mine[slot]!, code!]; keys[action] = mine.filter(Boolean); return null; }
  if (code) for (const { id } of ACTIONS) if (keys[id].includes(code)) { lost = id; keys[id] = keys[id].filter((c) => c !== code); }
  const mine = [...keys[action]]; if (code) mine[Math.min(slot, mine.length)] = code; else mine.splice(slot, 1);
  keys[action] = mine.slice(0, SLOTS_PER_ACTION); return lost;
}

/** The keys that pick a gun, in the order the guns are shown: the row of numbers, the two keys after 0, then the first one past P. */
const GUNS = "1234567890-=[";
export const gunKey = (i: number) => GUNS[i] ?? "";
/** Which of those keys this is, going by where it sits on the keyboard, or -1. */
export const gunOn = (code: string) => GUNS.indexOf(code === "Minus" ? "-" : code === "Equal" ? "=" : code === "BracketLeft" ? "[" : /^(?:Digit|Numpad)(\d)$/.exec(code)?.[1] ?? "none");
/** Like `gunOn`, but only the number keys, 1 to 9 then 0. */
export const numberOn = (code: string) => { const n = gunOn(code); return n < 10 ? n : -1; };

const NAMES: Record<string, string> = {
  Space: "Space", ShiftLeft: "Shift", ShiftRight: "Right Shift", ControlLeft: "Ctrl", ControlRight: "Right Ctrl", AltLeft: "Alt", AltRight: "Right Alt", MetaLeft: "Cmd", MetaRight: "Right Cmd", CapsLock: "Caps", Tab: "Tab", Enter: "Enter", Backspace: "Backspace",
  ArrowUp: "↑", ArrowDown: "↓", ArrowLeft: "←", ArrowRight: "→", Backquote: "`", Minus: "-", Equal: "=", BracketLeft: "[", BracketRight: "]", Backslash: "\\", Semicolon: ";", Quote: "'", Comma: ",", Period: ".", Slash: "/",
  Mouse0: "Left click", Mouse1: "Middle click", Mouse2: "Right click", Mouse3: "Mouse 4", Mouse4: "Mouse 5",
};
export const keyName = (code: string | undefined) => (!code ? "none" : NAMES[code] ?? code.replace(/^(Key|Digit)/, "").replace(/^Numpad/, "Num "));
