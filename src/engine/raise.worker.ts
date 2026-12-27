import { cardOf } from "../world/catalogue";
import { packed, raised } from "./raise";

/** Null when it can't be done here, so the page does it itself and says what's wrong. */
onmessage = async ({ data: id }: MessageEvent<string>) => {
  try { const { made, owned } = packed(raised((await cardOf(id)!.load()).default)); postMessage(made, { transfer: owned }); } catch { postMessage(null); }
};
