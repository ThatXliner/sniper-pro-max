import { expect, test } from "bun:test";
import { Bot, animate } from "../src/game/bots";
import { Manner } from "../src/game/manner";
import { Live } from "../src/net/live";
import { Tape, read, FORMAT } from "../src/game/tape";
import type { Rig } from "../src/game/rig";

const rig = () => ({ root: { visible: true }, setVisible() {}, gait: { phase: 0 }, pose(p: unknown) { (this as any).last = p; } }) as unknown as Rig;
const bot = () => new Bot(1, "test", 1, rig());

test("a prone remote body is posed flat for its hitbox", () => {
  const b = bot(); (b as any).prone = 1; animate(b, 0.1, () => {});
  expect((b.rig as any).last.prone).toBe(1);
});

test("a burst in the hand releases the remote grenade grip", () => {
  const b = bot(); b.manner = new Manner(true); b.manner.pulls("frag");
  const live = new (Live as any)({} , 2, 0, [], [], [], [], "", {}, false);
  live.stage = { burst() {} }; live.bots = [b];
  live.hear({ t: "burst", id: 1, n: 1, kind: "frag", p: [0, 0, 0], cooked: 3 });
  expect(b.manner.palm).toBe("frag");
  live.hear({ t: "burst", id: 1, n: 0, kind: "frag", p: [0, 0, 0], cooked: 3 });
  expect(b.manner.palm).toBeNull();
});

test("switching guns cancels a remote reload", () => {
  const b = bot(); b.manner = new Manner(true); b.manner.did("reload", b.gun);
  b.wear({ id: "ak47", parts: {}, paint: 0 }); b.manner.step(0.01, b, b.gun);
  expect(b.manner.act).not.toBe("reload");
});

test("replay body rows retain movement poses", () => {
  const b = bot(); b.alive = true; Object.assign(b.manner, { dive: 0.7, climb: 0.6, tilt: -0.3 }); (b as any).prone = 0.8;
  const tape = new Tape(() => [b.rig]); tape.begin(); tape.frame({} as any); tape.others([b]); tape.tick(1); const cut = tape.cut(0, 1)!;
  const story = read({ map: "souk", shape: 0, format: FORMAT, who: "", ...cut });
  expect(story.bodies.get(0)![0]).toMatchObject({ dive: 0.7, climb: 0.6, tilt: -0.3, prone: 0.8 });
});

test("ranked server remembers a prone body along its facing", async () => {
  const { Ledger } = await import("../server/verify");
  const l = new Ledger(); l.clear(0, [0, 0, 0], 1.78); l.move(1, [0, 0, 0], 0.8, 0);
  const [a, b] = l.bodies(1, 0.1)[0]!;
  expect(Math.abs(b.z - a.z)).toBeGreaterThan(0.7);
  expect(Math.abs(b.y - a.y)).toBeLessThan(0.2);
});
