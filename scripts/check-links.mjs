/**
 * Opens every store address the site links to and compares its title with ours.
 *   npm run check:links            (needs Node 22.18 or later)
 * Behind a proxy: NODE_USE_ENV_PROXY=1 npm run check:links
 */
import { ALL_OPPORTUNITIES, STORE, orchards } from "../src/content/opportunities.ts";

const plain = (s) => s.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/[ًٌٍَُِّْ]/g, "").replace(/[–\-()]/g, " ").replace(/\s+/g, " ").trim();
const pages = [[STORE, null], [ALL_OPPORTUNITIES, null], ...orchards.flatMap((o) => [[o.url, o.title], ...o.items.map((i) => [i.url, i.title])])];
const listing = plain(await (await fetch(ALL_OPPORTUNITIES)).text());
const results = await Promise.all(pages.map(async ([url, title]) => {
  const res = await fetch(url).catch((e) => ({ ok: false, status: e.message, text: async () => "" }));
  const html = await res.text();
  const heading = plain([...html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/g)].map((m) => m[1]).join(" ") || (html.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? ""));
  const same = !title || heading.includes(plain(title));
  const listed = !url.includes("/products/") || listing.includes(plain(title));
  console.log(`${res.ok && same && listed ? "✓" : "✗"} ${res.status} ${title ?? decodeURI(url)}${same ? "" : `  ← the store says: ${heading}`}${listed ? "" : "  ← no longer in the store's list"}`);
  return res.ok && same && listed;
}));
if (results.includes(false)) process.exit(1);
