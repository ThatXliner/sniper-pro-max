import { Watch } from "../game/level";
import { badge } from "./badge";
import { h } from "./dom";

/** A small note in the corner when banking a match raises your level. It never takes input. */
export function levelUp(xp: () => number, account: () => string | null) {
  const root = h("div", "levelup"); root.setAttribute("role", "status"); let timer: ReturnType<typeof setTimeout> | undefined;
  const watch = new Watch(xp, account, (n) => {
    clearTimeout(timer); root.innerHTML = `${badge(n)}<span><b>Level ${n}</b><small>Level up</small></span>`; root.classList.remove("on"); void root.offsetWidth; root.classList.add("on");
    timer = setTimeout(() => root.classList.remove("on"), 3800);
  });
  return { root, watch };
}
