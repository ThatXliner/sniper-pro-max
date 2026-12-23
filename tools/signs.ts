/** Paints the signs, posters and billboards of Blue Hour into one texture. Every name on them is made up. */
import { join } from "node:path";
import sharp from "sharp";
import { SIGNS, SIGN_SHEET as SIZE, type SignId } from "../src/world/signs";

const RAW = "assets-src/polyhaven";

const text = (s: string, x: number, y: number, size: number, font: string, fill: string, more = "") => `<text x="${x}" y="${y}" font-family="${font}" font-size="${size}" fill="${fill}" text-anchor="middle" ${more}>${s.replace(/&/g, "&amp;")}</text>`;
const rays = (cx: number, cy: number, r: number, n: number, fill: string) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * Math.PI, b = ((i + 0.5) / n) * 2 * Math.PI; return `<path d="M${cx} ${cy}L${cx + Math.cos(a) * r} ${cy + Math.sin(a) * r}L${cx + Math.cos(b) * r} ${cy + Math.sin(b) * r}Z" fill="${fill}"/>`; }).join("");
const fish = (x: number, y: number, s: number, fill: string, eye: string) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-150 0C-90 -62 60 -66 130 -6L196 -54C184 -20 184 24 196 58L130 8C60 66 -90 62 -150 0Z" fill="${fill}"/><circle cx="-98" cy="-10" r="9" fill="${eye}"/><path d="M-62 -34Q-44 0 -62 34" stroke="${eye}" stroke-width="6" fill="none"/><path d="M-20 -14H92M-20 8H84" stroke="${eye}" stroke-width="5" opacity=".55"/></g>`;

const ART: Record<SignId, (w: number, h: number) => string> = {
  orbit: (w, h) => `<rect x="10" y="10" width="${w - 20}" height="${h - 20}" fill="#1d3f58"/><rect x="26" y="26" width="${w - 52}" height="${h - 52}" fill="none" stroke="#e9d9b4" stroke-width="7"/>
    <g fill="none" stroke="#e9b44c" stroke-width="9"><ellipse cx="158" cy="206" rx="106" ry="38" transform="rotate(-24 158 206)"/><circle cx="158" cy="206" r="58" fill="#c8503c" stroke="none"/></g>
    ${text("ORBIT", 628, 250, 188, "Futura", "#f0e2bf", 'font-weight="bold" letter-spacing="14"')}${text("RADIOS & TELEVISIONS", 528, 364, 62, "Futura", "#e9b44c", 'letter-spacing="6"')}${text("mended while you wait", 540, 446, 56, "Snell Roundhand", "#f0e2bf", 'font-weight="bold"')}`,
  moth: (w, h) => `<rect x="10" y="10" width="${w - 20}" height="${h - 20}" fill="#d9c9a3"/><rect x="24" y="24" width="${w - 48}" height="${h - 48}" fill="none" stroke="#5d2630" stroke-width="6"/><rect x="38" y="38" width="${w - 76}" height="${h - 76}" fill="none" stroke="#5d2630" stroke-width="3"/>
    ${text("Moth & Sons", 512, 232, 142, "Didot", "#5d2630", 'font-weight="bold"')}${text("TAILORS SINCE LAST TUESDAY", 512, 338, 50, "Copperplate", "#3c3a36", 'letter-spacing="4"')}${text("coats turned, holes explained", 512, 420, 54, "Snell Roundhand", "#5d2630", 'font-weight="bold"')}`,
  sardine: (w, h) => `<rect width="${w}" height="${h}" fill="#e8553f"/>${rays(700, 300, 900, 20, "#ef7a4a")}<circle cx="700" cy="286" r="196" fill="#f7cf6b"/>${fish(700, 236, 1.12, "#245a78", "#f7efe0")}${fish(716, 344, 0.92, "#2f7f8f", "#f7efe0")}
    ${text("SARDINA", 262, 200, 88, "Futura", "#fff3dc", 'font-weight="bold" letter-spacing="-1"')}${text("the small fish", 256, 300, 62, "Brush Script MT", "#fff3dc")}${text("with big ideas", 256, 366, 62, "Brush Script MT", "#fff3dc")}<rect y="${h - 58}" width="${w}" height="58" fill="#245a78"/>${text("IN OIL  ·  IN TOMATO  ·  IN A HURRY", 512, h - 18, 34, "Futura", "#f7efe0", 'letter-spacing="7"')}`,
  soap: (w, h) => `<rect width="${w}" height="${h}" fill="#273a78"/>${Array.from({ length: 60 }, (_, i) => `<circle cx="${(i * 397) % w}" cy="${(i * 211) % h}" r="${1.5 + (i % 4)}" fill="#cfd9ff" opacity="${0.35 + (i % 5) * 0.12}"/>`).join("")}<circle cx="236" cy="250" r="170" fill="#f3e9c9"/><circle cx="312" cy="214" r="150" fill="#273a78"/>
    <g fill="#fff" opacity=".85"><circle cx="396" cy="392" r="34"/><circle cx="342" cy="438" r="22"/><circle cx="440" cy="446" r="18"/></g>${text("MOON", 712, 206, 138, "Futura", "#fff6dc", 'font-weight="bold" letter-spacing="8"')}${text("SOAP", 718, 342, 128, "Futura", "#f59ab0", 'font-weight="bold" letter-spacing="26"')}${text("laundry you can find in the dark", 700, 440, 48, "Brush Script MT", "#cfd9ff")}`,
  wash: (w, h) => `<rect width="${w}" height="${h}" fill="#1f7f86"/><rect y="${h - 22}" width="${w}" height="22" fill="#f3ead2"/><circle cx="96" cy="86" r="62" fill="#f3ead2"/><circle cx="96" cy="86" r="42" fill="#7fc7cf"/><path d="M54 90q21 -16 42 0t42 0a42 42 0 0 1 -84 0Z" fill="#fff"/>${text("LAVANDERÍA LUNA", 588, 112, 70, "Futura", "#f3ead2", 'font-weight="bold" letter-spacing="4"')}`,
  bread: (w, h) => `<rect width="${w}" height="${h}" fill="#8c2f2b"/><rect x="10" y="10" width="${w - 20}" height="${h - 20}" fill="none" stroke="#edc77a" stroke-width="5"/>${text("Pan de Ayer", 318, 124, 98, "Snell Roundhand", "#f6e4b8", 'font-weight="bold"')}${text("YESTERDAY'S BREAD", 800, 86, 31, "Futura", "#edc77a", 'letter-spacing="3"')}${text("HALF PRICE", 800, 134, 42, "Futura", "#f6e4b8", 'font-weight="bold" letter-spacing="6"')}`,
  cafe: (w, h) => `<rect width="${w}" height="${h}" fill="#20352c"/><rect y="0" width="${w}" height="14" fill="#c99a4b"/><rect y="${h - 14}" width="${w}" height="14" fill="#c99a4b"/>${text("CAFÉ EL ÚLTIMO", 512, 128, 98, "Bodoni 72", "#f0dfb6", 'font-weight="bold" letter-spacing="6"')}`,
  keys: (w, h) => `<rect width="${w}" height="${h}" fill="#e2b23c"/><g fill="#2b2a28"><circle cx="82" cy="94" r="42"/><circle cx="82" cy="94" r="17" fill="#e2b23c"/><rect x="118" y="84" width="112" height="20"/><rect x="186" y="100" width="16" height="30"/><rect x="212" y="100" width="16" height="22"/></g>${text("KEYS · SHOES · UMBRELLAS", 628, 116, 50, "Rockwell", "#2b2a28", 'font-weight="bold"')}`,
  tejados: (w, h) => `<rect width="${w}" height="${h}" fill="#f1d9b2"/><circle cx="128" cy="150" r="92" fill="#d9483b"/><path d="M0 250L46 200L92 250L128 190L172 250L214 206L256 250V300H0Z" fill="#23324d"/>${text("LOS TEJADOS", 128, 50, 30, "Futura", "#23324d", 'font-weight="bold"')}${text("ONE NIGHT ONLY", 128, 326, 23, "Futura", "#d9483b", 'font-weight="bold"')}${text("again", 128, 366, 38, "Brush Script MT", "#23324d")}`,
  slipper: (w, h) => `<rect width="${w}" height="${h}" fill="#efece2"/>${text("LOST", 128, 78, 76, "Impact", "#1d1d1d", 'letter-spacing="6"')}<rect x="28" y="100" width="200" height="146" fill="#c9c4b4"/><path d="M62 212C70 168 104 150 146 158C190 166 206 186 206 206C206 222 190 226 160 226H78C66 226 60 222 62 212Z" fill="#7a5a86"/><path d="M146 158C190 166 206 186 206 206L132 200C128 180 134 164 146 158Z" fill="#a585b3"/>${text("one slipper, left", 128, 288, 32, "Marker Felt", "#1d1d1d")}${text("last seen Building 3B", 128, 328, 25, "Marker Felt", "#1d1d1d")}${text("SENTIMENTAL", 128, 366, 24, "Marker Felt", "#b03527")}`,
  nobody: (w, h) => `<rect width="${w}" height="${h}" fill="#2f6f9e"/><rect y="256" width="${w}" height="128" fill="#f2efe4"/><circle cx="128" cy="150" r="58" fill="none" stroke="#f2efe4" stroke-width="6" stroke-dasharray="14 9"/><path d="M48 256C52 214 88 206 128 206S204 214 208 256" fill="none" stroke="#f2efe4" stroke-width="6" stroke-dasharray="14 9"/>${text("VOTE", 128, 62, 46, "Futura", "#f2efe4", 'font-weight="bold" letter-spacing="8"')}${text("NOBODY", 128, 316, 46, "Futura", "#b03527", 'font-weight="bold"')}${text("nobody keeps promises", 128, 358, 22, "Futura", "#2b2a28")}`,
  pigeons: (w, h) => `<rect width="${w}" height="${h}" rx="18" fill="#f2efe4"/><rect x="12" y="12" width="${w - 24}" height="${h - 24}" rx="12" fill="none" stroke="#b03527" stroke-width="9"/>${text("BEWARE", 128, 84, 42, "Futura", "#b03527", 'font-weight="bold"')}${text("OF THE", 128, 126, 30, "Futura", "#2b2a28")}${text("PIGEONS", 128, 174, 40, "Futura", "#b03527", 'font-weight="bold"')}<path d="M70 300C76 252 116 236 148 250C156 226 186 222 192 242L212 250L192 256C190 294 160 318 124 318L52 338Z" fill="#2b2a28"/>`,
  dancing: (w, h) => `<rect width="${w}" height="${h}" rx="18" fill="#1f4f8f"/><rect x="12" y="12" width="${w - 24}" height="${h - 24}" rx="12" fill="none" stroke="#f2efe4" stroke-width="6"/>${text("NO", 128, 118, 96, "Futura", "#f2efe4", 'font-weight="bold"')}${text("DANCING", 128, 184, 38, "Futura", "#f2efe4", 'font-weight="bold"')}${text("ON THE ROOF", 128, 232, 30, "Futura", "#f2efe4")}${text("before ten", 128, 306, 48, "Brush Script MT", "#f7cf6b")}`,
  street: (w, h) => `<rect width="${w}" height="${h}" rx="10" fill="#1c3f77"/><rect x="9" y="9" width="${w - 18}" height="${h - 18}" rx="6" fill="none" stroke="#f2efe4" stroke-width="5"/>${text("CALLE LARGA", 256, 92, 62, "Futura", "#f2efe4", 'font-weight="bold" letter-spacing="3"')}`,
};
/** Painted straight onto a wall, so the brick shows through and the paint has worn off its high spots. */
const PAINTED: Partial<Record<SignId, { brick: string; metres: number }>> = { orbit: { brick: "red_bricks_04", metres: 2.4 }, moth: { brick: "factory_brick", metres: 2.6 } };

const raw = (b: Buffer | string, w: number, h: number) => sharp(b).resize(w, h, { fit: "fill" }).removeAlpha().raw().toBuffer();
const noise = (x: number, y: number) => { const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return n - Math.floor(n); };
const smooth = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (noise(i, j) * (1 - u) + noise(i + 1, j) * u) * (1 - v) + (noise(i, j + 1) * (1 - u) + noise(i + 1, j + 1) * u) * v; };

export async function signs() {
  const maps = { diff: Buffer.alloc(SIZE * SIZE * 3, 60), nor: Buffer.alloc(SIZE * SIZE * 3), arm: Buffer.alloc(SIZE * SIZE * 3) };
  for (let i = 0; i < SIZE * SIZE; i++) { maps.nor.set([128, 128, 255], i * 3); maps.arm.set([255, 150, 0], i * 3); }
  for (const [id, [x0, y0, w, h, metres]] of Object.entries(SIGNS) as [SignId, (typeof SIGNS)[SignId]][]) {
    const art = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${ART[id](w, h)}</svg>`)).ensureAlpha().raw().toBuffer();
    const wall = PAINTED[id], px = wall ? Math.round((w / metres) * wall.metres) : 0;
    const under = wall ? await Promise.all((["diff", "nor", "arm"] as const).map((k) => raw(join(RAW, wall.brick, `${k}.jpg`), px, px))) : null;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const o = ((y0 + y) * SIZE + x0 + x) * 3, a = (y * w + x) * 4, u = under ? ((y % px) * px + (x % px)) * 3 : 0;
      const streak = smooth(x / 9, y / 90), patch = smooth(x / 46 + 9, y / 46), grit = smooth(x / 3, y / 3);
      let cover = art[a + 3]! / 255;
      if (under) { const lum = (under[0]![u]! + under[0]![u + 1]! + under[0]![u + 2]!) / 765; cover *= Math.max(0.12, Math.min(0.9, 1.5 - patch * 0.85 - lum * 0.5 - grit * 0.42 - streak * 0.3)); }
      const dirt = under ? 0.9 : 0.8 + 0.2 * Math.min(1, streak * 0.7 + patch * 0.8), edge = under ? 1 : Math.min(1, 0.72 + Math.min(x, y, w - 1 - x, h - 1 - y) / 40);
      for (let c = 0; c < 3; c++) {
        const base = under ? under[0]![u + c]! : 118;
        maps.diff[o + c] = Math.min(255, base * (1 - cover) + art[a + c]! * dirt * edge * cover);
        if (under) { maps.nor[o + c] = under[1]![u + c]!; maps.arm[o + c] = under[2]![u + c]!; }
      }
    }
  }
  for (const [k, b] of Object.entries(maps)) await sharp(b, { raw: { width: SIZE, height: SIZE, channels: 3 } }).webp({ quality: k === "nor" ? 86 : 84 }).toFile(`public/tex/signs_${k}.webp`);
  const { channels } = await sharp(maps.diff, { raw: { width: SIZE, height: SIZE, channels: 3 } }).stats();
  return channels.map((c) => +((c.mean / 255) ** 2.2).toFixed(4));
}
if (import.meta.main) console.log(await signs());
