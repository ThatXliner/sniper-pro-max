import { at as file } from "../engine/files";
import { cardOf } from "../world/catalogue";
import { button, h } from "./dom";

/** An open live game, as `/live/status` lists it. */
export interface Room { id: string; map: string; people: number; seats: number }
/** Who's about: the open rooms, fullest first, and how many are playing or waiting for ranked. */
export interface Status { rooms: Room[]; ranked: number }
export const NOBODY: Status = { rooms: [], ranked: 0 };

const count = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
/** Reads what the server sent. A room on a map this build doesn't know is left out. */
export function readStatus(raw: unknown): Status {
  const o = (raw && typeof raw === "object" ? raw : {}) as { rooms?: unknown; ranked?: unknown };
  const rooms = (Array.isArray(o.rooms) ? o.rooms : []).flatMap((r: Partial<Room>) => (r && typeof r.id === "string" && typeof r.map === "string" && cardOf(r.map) ? [{ id: r.id, map: r.map, people: count(r.people), seats: Math.max(1, count(r.seats)) }] : []));
  return { rooms: rooms.sort((a, b) => b.people - a.people), ranked: count(o.ranked) };
}
/** Everybody in an open room or the ranked queue. */
export const online = (s: Status) => s.rooms.reduce((n, r) => n + r.people, s.ranked);

const people = (n: number) => `${n} ${n === 1 ? "person" : "people"}`;
/** The one open room, large: its map's picture, what it's like, and who's in it. */
export function roomSpot(r: Room, join: () => void) {
  const m = cardOf(r.map)!, open = Math.max(0, r.seats - r.people);
  return button("spot", `<img src="${file(`/ui/map-${m.id}.webp`)}" alt="" decoding="async" draggable="false"/><span class="what"><b>${m.name}</b><span class="blurb">${m.blurb}</span><span class="seats" aria-hidden="true">${"<i class=\"on\"></i>".repeat(Math.min(r.people, r.seats))}${"<i></i>".repeat(open)}</span><span class="crowd">${r.people ? `${people(r.people)} playing` : "Bots only, be first"}</span><span class="go">Join</span></span>`, join);
}
/** Maps to open a room on, as posters, for when nobody has one open. */
export function posters(maps: readonly string[], start: (map: string) => void) {
  const d = h("div", "posters");
  for (const m of maps.map(cardOf)) if (m) d.append(button("poster", `<img src="${file(`/ui/map-${m.id}.webp`)}" alt="" decoding="async" draggable="false"/><b>${m.name}</b><span class="go">Start</span>`, () => start(m.id)));
  return d;
}
/** Rooms as rows: the map, a pip for every seat with the people's lit, and a way in. `full` adds the map's size and the bots. */
export function roomTable(rooms: readonly Room[], join: (r: Room) => void, full = false) {
  const t = h("table", `rooms${full ? " full" : ""}`), body = document.createElement("tbody"); t.append(body);
  for (const r of rooms) {
    const m = cardOf(r.map)!, bots = Math.max(0, r.seats - r.people), row = document.createElement("tr");
    row.innerHTML = `<td class="thumb"><img src="${file(`/ui/map-${m.id}.webp`)}" alt="" loading="lazy" decoding="async" draggable="false"/></td><td class="name"><b>${m.name}</b>${full ? `<small>${m.size[0]!.toUpperCase()}${m.size.slice(1)}</small>` : ""}</td><td class="seats" aria-label="${people(r.people)} in ${r.seats} seats">${"<i class=\"on\"></i>".repeat(Math.min(r.people, r.seats))}${"<i></i>".repeat(bots)}</td><td class="count">${r.people ? `${people(r.people)}${full ? `, ${bots} ${bots === 1 ? "bot" : "bots"}` : ""}` : "Bots only, be first"}</td>`;
    const go = button("join", r.people ? "Join" : "Start", () => join(r)); go.ariaLabel = `${r.people ? "Join" : "Start"} ${m.name}`; const cell = document.createElement("td"); cell.append(go); row.append(cell); row.onclick = (e) => { if (e.target !== go) go.click(); }; body.append(row);
  }
  return t;
}
