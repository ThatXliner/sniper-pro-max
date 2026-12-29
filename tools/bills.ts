/** Puts the posters of Last Orders on one sheet: `bun tools/bills.ts` writes `bills` and prints its mean colour for albedo.json. Anything an office would have typeset is drawn here. The rest are pictures in `tools/bills/`, lettering and all, made with OpenAI's image generation. Every act, cat and train on them is made up. */
import { join } from "node:path";
import sharp from "sharp";
import { BILL_SHEET as SIZE, BILLS, billCell, type BillId } from "../src/world/marks";
import { onPaper } from "./paper";

const say = (s: string, x: number, y: number, size: number, fill: string, more = "") => `<text x="${x}" y="${y}" font-family="Helvetica Neue" font-weight="bold" font-size="${size}" fill="${fill}" ${more}>${s}</text>`;
const NAVY = "#17386e", CHALK = "#f1f0ea", INK = "#26282c", GREEN = "#c3d8bd";
/** On 500 by 700. */
const DRAWN: Partial<Record<BillId, string>> = {
  // the railway, when it had money: the train is most of the way off the sheet
  "last-train": `<rect width="500" height="700" fill="${NAVY}"/>${say("LAST", 34, 134, 128, CHALK, 'letter-spacing="-2"')}${say("TRAIN", 34, 246, 128, CHALK, 'letter-spacing="-2"')}<rect x="38" y="282" width="424" height="7" fill="${CHALK}"/>
    <path d="M322 372H500V520H296V424Q296 372 322 372Z" fill="${CHALK}"/><path d="M322 398H372V446H316V424Q316 398 322 398ZM396 398H446V446H396ZM470 398H500V446H470Z" fill="${NAVY}"/><circle cx="348" cy="536" r="19" fill="${CHALK}"/><circle cx="410" cy="536" r="19" fill="${CHALK}"/><circle cx="492" cy="536" r="19" fill="${CHALK}"/><rect y="560" width="500" height="9" fill="${CHALK}"/>${say("LEAVES EARLY", 36, 650, 64, CHALK, 'letter-spacing="-2"')}`,
  // and when it hadn't
  "no-train": `<rect width="500" height="700" fill="${CHALK}"/><g transform="rotate(-2.2 250 350)">${say("NO TRAINS", 36, 142, 82, INK, 'letter-spacing="-2"')}<rect x="38" y="176" width="420" height="5" fill="${INK}"/>
    ${Array.from({ length: 8 }, (_, i) => { const n = i / 7, y = 252 + n ** 1.7 * 262, w = 46 + n ** 1.7 * 158, h = 7 + n * 17; return `<rect x="${250 - w}" y="${y}" width="${w * 2}" height="${h}" fill="${INK}"/>`; }).join("")}<path d="M226 236H234L142 552H112ZM266 236H274L388 552H358Z" fill="${INK}"/><text x="38" y="642" font-family="Courier New" font-weight="bold" font-size="58" fill="${INK}">TRY WALKING</text></g>`,
  "count-dave": `<rect width="500" height="700" fill="${GREEN}"/>${say("COUNT", 250, 104, 98, INK, 'text-anchor="middle" letter-spacing="-3"')}${say("THE TILL", 250, 200, 98, INK, 'text-anchor="middle" letter-spacing="-3"')}
    <path d="M92 236H408L470 470H30Z" fill="${INK}"/><path d="M112 256H388L436 450H64Z" fill="${GREEN}"/><path d="M174 256H186L160 450H146ZM244 256H256V450H244ZM314 256H326L354 450H340ZM86 344H414L417 357H83Z" fill="${INK}"/><path d="M30 470H470V548H30Z" fill="${INK}"/><rect x="206" y="496" width="88" height="22" rx="11" fill="${GREEN}"/>${say("NOT YOU, DAVE", 250, 640, 60, INK, 'text-anchor="middle" letter-spacing="-2"')}`,
};
const svg = (s: string) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 700" width="1000" height="1400">${s}</svg>`);
/** What somebody has stuck on since. The mime's printed SOLD OUT goes, because nobody prints a poster for a show that's full. */
const OVER: Partial<Record<BillId, string>> = {
  "mime-act": `<defs><filter id="lift" x="-10%" y="-30%" width="120%" height="170%"><feDropShadow dx="5" dy="9" stdDeviation="5" flood-color="#000" flood-opacity="0.75"/></filter></defs><rect x="14" y="167" width="190" height="50" fill="#08090b"/>
    <g transform="rotate(-8 250 420)"><g filter="url(#lift)"><path d="M34 362L462 357L470 374L461 391L472 409L463 428L471 446L464 474L250 479L38 475L29 455L39 437L27 418L37 399L28 381Z" fill="#f3ecd8"/></g><path d="M150 359L158 478M338 358L331 477" stroke="#cfc4a8" stroke-width="3"/><path d="M158 359L166 478M346 358L339 477" stroke="#fffaf0" stroke-width="4"/>${say("SOLD OUT", 250, 448, 82, "#c22f24", 'text-anchor="middle"')}
    <path d="M2 352L70 334L80 366L12 386Z M428 336L494 352L486 386L420 368Z" fill="#d8c078" fill-opacity="0.88"/></g>`,
};
export const picture = async (id: BillId) => { const d = DRAWN[id], o = OVER[id], p = d ? sharp(svg(d)) : sharp(join(import.meta.dir, "bills", `${id}.webp`)).resize(1000, 1400, { fit: "fill" }); return sharp(await (o ? p.composite([{ input: svg(o) }]) : p).png().toBuffer()); };

export async function bills() {
  const cells = await Promise.all(BILLS.map(async (id) => { const [left, top, width, height] = billCell(id); const flat = await (await picture(id)).resize(width, height, { fit: "fill", kernel: "lanczos3" }).removeAlpha().raw().toBuffer(); return { left, top, input: onPaper(flat), raw: { width, height, channels: 3 as const } }; }));
  const art = await sharp({ create: { width: SIZE, height: SIZE, channels: 3, background: "#8a8478" } }).composite(cells).removeAlpha().raw().toBuffer(), sum = [0, 0, 0];
  for (let i = 0; i < art.length; i++) sum[i % 3]! += (art[i]! / 255) ** 2.2;
  await sharp(art, { raw: { width: SIZE, height: SIZE, channels: 3 } }).webp({ quality: 86, smartSubsample: true }).toFile("public/tex/bills_diff.webp");
  // paper is the same all over, so these are one colour: takes a tint, dull, not metal, and flat
  for (const [kind, r, g, b] of [["arm", 255, 225, 0], ["nor", 128, 128, 255]] as const) await sharp({ create: { width: 8, height: 8, channels: 3, background: { r, g, b } } }).webp({ lossless: true }).toFile(`public/tex/bills_${kind}.webp`);
  return sum.map((v) => +(v / (SIZE * SIZE)).toFixed(4));
}
if (import.meta.main) console.log(JSON.stringify({ bills: await bills() }));
