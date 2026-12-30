import type { Tool } from "./config";

/** How far Reel can fire a hook, in metres. */
export const HOOK_RANGE = 64;

/** Who you play as. Each has one power on a key and one small thing that's always true. */
export interface Character {
  tool: Tool; name: string; power: string; /** the power in plain words, for the list */ plain: string; does: string; also: string;
  /** charges, and seconds until one comes back */ carry: number; refill: number;
  /** seconds a kill takes off that wait */ perKill: number;
  /** seconds the power runs for, if it runs */ lasts?: number;
  /** jacket, vest and visor */ cloth: number; vest: number; visor: number;
  /** 24 by 24 line drawing */ icon: string;
}
export const CHARACTERS: Character[] = [
  { tool: "grapple", name: "Reel", power: "Grapple", plain: "Grapple hook", does: `Hook anything within ${HOOK_RANGE} m and fly to it. Hook again mid-swing to chain them, or jump to let go.`, also: "Hooks only come back with your feet on the ground, one every 3 s. A kill hands you one anywhere.", carry: 3, refill: 3, perKill: 3, cloth: 0x9a5b2c, vest: 0x23303a, visor: 0xffb347, icon: '<path d="M4 20 15 9M12 6l6-2 2 0-0 2-2 6-3-3zM4 20l3 0M4 20l0-3"/>' },
  { tool: "blink", name: "Skip", power: "Teleport", plain: "Teleport", does: "Look where you want to be, up to 30 m away or on top of a wall, then click to fade out and step from the shadows there.", also: "They keep shooting at the spot you left, and you arrive quietly, still moving the way you went in: a slide comes out a slide. A kill takes 5 s off the wait.", carry: 1, refill: 15, perKill: 5, cloth: 0x2f5f78, vest: 0xb9b4a6, visor: 0x6fe3ff, icon: '<path d="M14 4v16M18 6v12M9 8v8M5 10.5v3"/>' },
  { tool: "wall", name: "Shift", power: "Wall", plain: "Ice only your side sees through", does: "Hold it to see where the wall goes, and let go to raise it. Shoot first to call it off. Your side sees and shoots through it like glass. To everyone else it's frosted ice they can't see or shoot past.", also: "Every round you send through chips it and shows them where you are. It slams up in an instant and melts after a while, and each part can be shot down. A kill takes time off the wait.", carry: 1, refill: 10, perKill: 5, lasts: 10, cloth: 0x4b3f78, vest: 0xd0c8ba, visor: 0xc79bff, icon: '<path d="M3 20h18M4.500 20V7l3.500-2.500V20M8 20V5.500L12 3.500V20M12 20V4l4 2.500V20M16 20V7.500l3.500 2V20"/>' },
  { tool: "pulse", name: "Sonar", power: "Pulse", plain: "See through walls", does: "See every enemy through walls for 6 s, with a mark on each head your gun can reach.", also: "The number is how much stone is in the way. A kill takes 5 s off the wait.", carry: 1, refill: 7.5, perKill: 5, lasts: 6, cloth: 0x4d6b3c, vest: 0x2b2620, visor: 0xb8ff6a, icon: '<circle cx="12" cy="12" r="2"/><path d="M7.5 7.5a6.4 6.4 0 0 0 0 9M16.500 7.500a6.400 6.400 0 0 1 0 9M4.500 4.500a10.600 10.600 0 0 0 0 15M19.500 4.500a10.600 10.600 0 0 1 0 15"/>' },
  { tool: "updraft", name: "Gust", power: "Updraft", plain: "Launch into the air", does: "A gust throws you the way you look: straight up, or a dash forward when you look level. Slower than a grapple, but it needs nothing to hook.", also: "Gusts come back even in the air. Hold jump to glide wherever you look, and let go to drop.", carry: 3, refill: 5, perKill: 3, cloth: 0xb7b2a4, vest: 0x7a3b24, visor: 0xe8e2ff, icon: '<path d="M12 20V6M7 10.500l5-5 5 5M5 20c1.500-3 1.500-5 1-8M19 20c-1.500-3-1.500-5-1-8"/>' },
  { tool: "none", name: "Nobody", power: "No power", plain: "No power", does: "Just you and the gun.", also: "Stamina comes back twice as fast.", carry: 0, refill: 1, perKill: 0, cloth: 0x3a3c40, vest: 0x141518, visor: 0x9aa0a6, icon: '<circle cx="12" cy="12" r="8"/><path d="M6.500 17.500l11-11"/>' },
];
export const characterOf = (tool: Tool): Character => CHARACTERS.find((c) => c.tool === tool) ?? CHARACTERS[0]!;
