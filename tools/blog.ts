import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { marked } from "marked";

/** The blog: markdown in `blog/posts`, made into plain pages a search engine can read without running the game. A post marked `draft: true` shows up while developing and is left out of a build. */
const SITE = "https://guns.bryanhu.com", NAME = "Sniper Pro Max", DIR = "blog/posts";
const ABOUT = "A fast sniper game you play in your browser, against bots anywhere and against people online.";
const FONT = "node_modules/@fontsource-variable/archivo/files/archivo-latin-standard-normal.woff2";

export interface Post { slug: string; title: string; date: string; description: string; draft: boolean; html: string }

/** `key: value` lines between two `---` lines at the top. Values are taken as they are, with surrounding quotes dropped. */
function front(text: string): { meta: Record<string, string>; body: string } {
  const m = /^---\n([\s\S]*?)\n---\n?/.exec(text); if (!m) return { meta: {}, body: text };
  const meta: Record<string, string> = {}; for (const line of m[1]!.split("\n")) { const at = line.indexOf(":"); if (at > 0) meta[line.slice(0, at).trim()] = line.slice(at + 1).trim().replace(/^(["'])(.*)\1$/, "$2"); }
  return { meta, body: text.slice(m[0].length) };
}

export function posts(drafts: boolean): Post[] {
  let files: string[] = []; try { files = readdirSync(DIR).filter((f) => f.endsWith(".md")); } catch { /* no posts yet */ }
  return files.map((f) => {
    const { meta, body } = front(readFileSync(join(DIR, f), "utf8")), slug = f.slice(0, -3);
    if (!meta.title || !/^\d{4}-\d{2}-\d{2}$/.test(meta.date ?? "")) throw new Error(`${DIR}/${f} needs a title and a date like 2027-01-31`);
    return { slug, title: meta.title, date: meta.date!, description: meta.description ?? "", draft: meta.draft === "true", html: marked.parse(body, { async: false }) };
  }).filter((p) => drafts || !p.draft).sort((a, b) => b.date.localeCompare(a.date));
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const day = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });

function page(o: { title: string; description: string; path: string; body: string; article?: Post }) {
  const url = SITE + o.path, a = o.article;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(o.title)}</title>
<meta name="description" content="${esc(o.description)}" />
<link rel="canonical" href="${url}" />
<link rel="alternate" type="application/rss+xml" title="${NAME} blog" href="/blog/feed.xml" />
<meta property="og:site_name" content="${NAME}" /><meta property="og:type" content="${a ? "article" : "website"}" /><meta property="og:url" content="${url}" />
<meta property="og:title" content="${esc(a?.title ?? o.title)}" /><meta property="og:description" content="${esc(o.description)}" />
<meta property="og:image" content="${SITE}/og.jpg" /><meta property="og:image:width" content="1200" /><meta property="og:image:height" content="630" /><meta name="twitter:card" content="summary_large_image" />
${a ? `<meta property="article:published_time" content="${a.date}" />\n<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": "BlogPosting", headline: a.title, description: a.description, datePublished: a.date, url, image: `${SITE}/og.jpg`, publisher: { "@type": "Organization", name: NAME, url: SITE } }).replace(/</g, "\\u003c")}</script>\n` : ""}<meta name="theme-color" content="#17130f" />
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 32 32%27%3E%3Crect width=%2732%27 height=%2732%27 rx=%277%27 fill=%27%2317130f%27/%3E%3Cpath d=%27M16 3v8M16 21v8M3 16h8M21 16h8%27 stroke=%27%23f6eee0%27 stroke-width=%272.4%27/%3E%3Ccircle cx=%2716%27 cy=%2716%27 r=%273%27 fill=%27%23ff3b66%27/%3E%3C/svg%3E" />
<link rel="stylesheet" href="/blog/blog.css" />
<script defer src="https://analytics.bryanhu.com/script.js" data-website-id="05e0bba3-4ab8-418e-ab04-a33dfbbbb817" data-domains="guns.bryanhu.com"></script>
</head>
<body>
<header><a class="home" href="/blog/">${NAME} <span>blog</span></a><a class="play" href="/">Play the game →</a></header>
${o.body}
<footer><a class="cta" href="/"><b>Play ${NAME}</b><span>${esc(ABOUT)}</span></a><nav><a href="/blog/">All posts</a><a href="/blog/feed.xml">RSS</a><a href="/stats/">Stats</a></nav></footer>
</body>
</html>
`;
}

function index(list: Post[]) {
  const body = list.length
    ? `<main><h1>Blog</h1><p class="lead">Notes on how ${NAME} is made, and why it plays the way it does.</p><ol class="posts">${list.map((p) => `<li><a href="/blog/${p.slug}/"><time datetime="${p.date}">${day(p.date)}</time>${p.draft ? `<em>Draft</em>` : ""}<h2>${esc(p.title)}</h2>${p.description ? `<p>${esc(p.description)}</p>` : ""}</a></li>`).join("")}</ol></main>`
    : `<main><h1>Blog</h1><p class="lead">Notes on how ${NAME} is made, and why it plays the way it does. The first post is on its way.</p></main>`;
  return page({ title: `${NAME} blog`, description: `Notes on how ${NAME} is made, and why it plays the way it does.`, path: "/blog/", body });
}

const post = (p: Post) => page({ title: `${p.title} · ${NAME}`, description: p.description || ABOUT, path: `/blog/${p.slug}/`, article: p, body: `<main><article><time datetime="${p.date}">${day(p.date)}</time>${p.draft ? `<em>Draft, left out of the build</em>` : ""}<h1>${esc(p.title)}</h1>${p.html}</article></main>` });

function feed(list: Post[]) {
  const items = list.map((p) => `<item><title>${esc(p.title)}</title><link>${SITE}/blog/${p.slug}/</link><guid>${SITE}/blog/${p.slug}/</guid><pubDate>${new Date(`${p.date}T12:00:00Z`).toUTCString()}</pubDate><description>${esc(p.description)}</description></item>`).join("");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>${NAME} blog</title><link>${SITE}/blog/</link><description>Notes on how ${NAME} is made.</description><language>en</language>${items}</channel></rss>\n`;
}

const sitemap = (list: Post[]) => `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${["/", "/stats/", "/blog/", ...list.map((p) => `/blog/${p.slug}/`)].map((u) => `<url><loc>${SITE}${u}</loc></url>`).join("")}</urlset>\n`;

/** Every file the blog adds to the site, by path. */
export function files(drafts: boolean): Record<string, string | Uint8Array> {
  const list = posts(drafts), out: Record<string, string | Uint8Array> = {
    "blog/index.html": index(list), "blog/feed.xml": feed(list), "blog/blog.css": readFileSync("blog/blog.css", "utf8"), "blog/archivo.woff2": new Uint8Array(readFileSync(FONT)),
    "sitemap.xml": sitemap(list.filter((p) => !p.draft)), "robots.txt": `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`,
  };
  for (const p of list) out[`blog/${p.slug}/index.html`] = post(p);
  return out;
}

/** `bun tools/blog.ts [out] [--drafts]`: writes the blog into a built site, `dist` unless told otherwise. The build runs it after Vite. */
if (import.meta.main) {
  const args = process.argv.slice(2), out = args.find((a) => !a.startsWith("--")) ?? "dist", all = files(args.includes("--drafts"));
  for (const [name, body] of Object.entries(all)) { const at = join(out, name); mkdirSync(dirname(at), { recursive: true }); writeFileSync(at, body); }
  console.log(`blog: ${Object.keys(all).length} files into ${out}`);
}
