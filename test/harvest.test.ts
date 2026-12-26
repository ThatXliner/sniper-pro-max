import { jumps } from "./jumps";

/** The three arches the aqueduct has lost, each way. */
await jumps("harvest", [21, -3, -27].flatMap((z) => [
  { name: `aqueduct at ${z}, toward the farm`, from: [40, 9.2, z + 8] as [number, number, number], toward: "z-" as const, edge: z + 1.35, lands: 9.2, past: z - 1.35 },
  { name: `aqueduct at ${z}, toward the villa`, from: [40, 9.2, z - 8] as [number, number, number], toward: "z+" as const, edge: z - 1.35, lands: 9.2, past: z + 1.35 },
]));
