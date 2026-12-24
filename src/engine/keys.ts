export type Action = "forward" | "back" | "left" | "right" | "jump" | "sprint" | "slide" | "dive" | "reload" | "tool" | "smoke" | "nade" | "melee" | "primary" | "secondary" | "knife" | "scores" | "loadout" | "fire" | "ads" | "sight";
/** Which keys and mouse buttons do what. Codes are KeyboardEvent codes, or Mouse0 to Mouse4. */
export type Keys = Record<Action, string[]>;

/** Every action a key can be given, in the order the controls list shows them. */
export const ACTIONS: { id: Action; label: string }[] = [
  { id: "forward", label: "Forward" }, { id: "back", label: "Back" }, { id: "left", label: "Left" }, { id: "right", label: "Right" },
  { id: "jump", label: "Jump, vault, hold to keep hopping" }, { id: "sprint", label: "Sprint, or hold breath when scoped" }, { id: "slide", label: "Slide from a sprint or in the air, otherwise crouch" }, { id: "dive", label: "Dive, or super jump near the top of a jump" },
  { id: "fire", label: "Fire" }, { id: "ads", label: "Aim" }, { id: "sight", label: "Swap between your main and side sight" }, { id: "reload", label: "Reload" }, { id: "melee", label: "Quick knife" }, { id: "tool", label: "Your character's power" },
  { id: "nade", label: "Grenade. Hold to cook, let go to throw" }, { id: "smoke", label: "Smoke, held the same way" },
  { id: "primary", label: "Main gun" }, { id: "secondary", label: "Second gun" }, { id: "knife", label: "Knife" }, { id: "loadout", label: "Change loadout" }, { id: "scores", label: "Scores" },
];
/** Two keys can share a job, so changing one never leaves you without the other. */
export const SLOTS_PER_ACTION = 2;
export const DEFAULT_KEYS: Keys = {
  forward: ["KeyW", "ArrowUp"], back: ["KeyS", "ArrowDown"], left: ["KeyA", "ArrowLeft"], right: ["KeyD", "ArrowRight"],
  jump: ["Space"], sprint: ["ShiftLeft", "ShiftRight"], slide: ["KeyC", "ControlLeft"], dive: ["KeyX", "KeyZ"], fire: ["Mouse0"], ads: ["Mouse2"], sight: ["KeyT"], reload: ["KeyR"], melee: ["KeyF", "KeyV"], tool: ["KeyQ", "Mouse1"],
  nade: ["KeyG"], smoke: ["KeyE"], primary: ["Digit1"], secondary: ["Digit2"], knife: ["Digit3"], loadout: ["KeyB"], scores: ["Tab"],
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

/** The keys that pick a gun, in the order the guns are shown: the row of numbers, then the key next to 0. The silly guns all share that last one. */
const GUNS = "1234567890-"; export const SHARED = GUNS.length - 1;
export const gunKey = (i: number) => GUNS[Math.min(i, SHARED)] ?? "";
/** Which of those keys this is, going by where it sits on the keyboard, or -1. */
export const gunOn = (code: string) => GUNS.indexOf(code === "Minus" ? "-" : /^(?:Digit|Numpad)(\d)$/.exec(code)?.[1] ?? "none");
/** Which gun a key picks when you have `now` of `guns`, or -1. The shared key moves to the next of its guns each time. */
export const gunFor = (key: number, now: number, guns: number) => (key >= guns ? -1 : key === SHARED && now >= SHARED ? SHARED + ((now - SHARED + 1) % (guns - SHARED)) : key);

const NAMES: Record<string, string> = {
  Space: "Space", ShiftLeft: "Shift", ShiftRight: "Right Shift", ControlLeft: "Ctrl", ControlRight: "Right Ctrl", AltLeft: "Alt", AltRight: "Right Alt", MetaLeft: "Cmd", MetaRight: "Right Cmd", CapsLock: "Caps", Tab: "Tab", Enter: "Enter", Backspace: "Backspace",
  ArrowUp: "↑", ArrowDown: "↓", ArrowLeft: "←", ArrowRight: "→", Backquote: "`", Minus: "-", Equal: "=", BracketLeft: "[", BracketRight: "]", Backslash: "\\", Semicolon: ";", Quote: "'", Comma: ",", Period: ".", Slash: "/",
  Mouse0: "Left click", Mouse1: "Middle click", Mouse2: "Right click", Mouse3: "Mouse 4", Mouse4: "Mouse 5",
};
export const keyName = (code: string | undefined) => (!code ? "none" : NAMES[code] ?? code.replace(/^(Key|Digit)/, "").replace(/^Numpad/, "Num "));
