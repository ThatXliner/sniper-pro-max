import { Watch } from "../game/level";
import { badge } from "./badge";
import { h } from "./dom";
import { Hold } from "./hold";

/** Says so at the top of the screen when you reach a new level, and chimes. It never takes input. */
export function levelUp(xp: () => number, /** XP earned so far this match */ earned: () => number, account: () => string | null, /** `small` is when it shows as a note over a menu */ chime: (small: boolean) => void, /** the earliest time the kill feedback and the multi-kill text have cleared the way, on `performance.now()`'s clock */ clear: () => number) {
  const root = h("div", "levelup"); root.setAttribute("role", "status"); let timer: ReturnType<typeof setTimeout> | undefined;
  const hold = new Hold(clear, (n) => {
    clearTimeout(timer); chime(root.matches(".menu.on ~ .levelup")); root.innerHTML = `<b>Level up</b>${badge(n)}${earned() ? `<small>+${earned().toLocaleString("en")} XP this match</small>` : ""}`; root.classList.remove("on"); void root.offsetWidth; root.classList.add("on");
    timer = setTimeout(() => root.classList.remove("on"), 3800);
  }), watch = new Watch(xp, account, (n) => hold.push(n));
  /** Takes the level as it is now as the one to beat, and forgets one that was waiting. */
  const rebase = () => { hold.cancel(); watch.rebase(); };
  return { root, watch, rebase };
}
