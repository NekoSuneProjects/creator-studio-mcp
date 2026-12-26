// Finds a page in VRChat's creator docs and reads its newest version from their public source.
import { readFileSync } from 'node:fs';
const RAW = 'https://raw.githubusercontent.com/vrchat-community/creator-docs/main/Docs/docs/', SITE = 'https://creators.vrchat.com/';
export const PAGES = JSON.parse(readFileSync(new URL('../knowledge/vrchat-pages.json', import.meta.url), 'utf8')).map(([file, title, about, headings]) => ({ file, page: file.replace(/(^|\/)index\.mdx?$/, '$1').replace(/\.mdx?$/, '').replace(/\/$/, ''), title, about, headings }));
const SMALL = new Set('a an and are can do does for from how i in is it me my of on or the to use vrchat what when why with you'.split(' '));
const wordsOf = x => (x.toLowerCase().match(/[a-z0-9]+/g) || []).filter(w => w.length > 1 && !SMALL.has(w));
/** The best pages for some words. */
export function findPages(text, most = 8) {
  const wanted = [...new Set(wordsOf(text))], has = (hay, w) => wordsOf(hay).some(x => x === w || (w.length > 3 && (x.startsWith(w) || (x.length > 3 && w.startsWith(x)))));
  return PAGES.map(p => ({ p, score: wanted.reduce((n, w) => n + (has(p.title, w) ? 6 : 0) + (has(p.page, w) ? 3 : 0) + (has(p.headings, w) ? 2 : 0) + (has(p.about, w) ? 2 : 0), 0) - p.page.split('/').length * 0.1 }))
    .filter(x => x.score > 1).sort((a, b) => b.score - a.score).slice(0, most).map(x => x.p);
}
/** One page from a link or a path. Only pages on the list can be read. */
export function pageOf(link) {
  const path = String(link).trim().replace(/^https?:\/\/creators\.vrchat\.com\//i, '').replace(/[?#].*$/, '').replace(/^\/|\/$/g, '').toLowerCase();
  return PAGES.find(p => p.page.toLowerCase() === path || p.file.toLowerCase() === path);
}
const plain = t => t.replace(/\r/g, '').replace(/^---\n[\s\S]*?\n---\n/, '').replace(/^import .*$/gm, '').replace(/^:::.*$/gm, '').replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/<(?:iframe|video)[\s\S]*?<\/(?:iframe|video)>/g, '').replace(/<\/?(?:[A-Z]\w*|div|span|br|details|summary)\b[^>]*>/g, '').replace(/\n{3,}/g, '\n\n').trim();
const kept = new Map(), PART = 12000;
export async function readPage(link, part = 1, get = fetch) {
  const p = pageOf(link); if (!p) return undefined;
  let copy = kept.get(p.file);
  if (!copy || Date.now() - copy.at > 3600_000) {
    try {
      const res = await get(RAW + p.file, { signal: AbortSignal.timeout(8000) }); if (!res.ok) throw new Error(`answer ${res.status}`);
      copy = { at: Date.now(), text: plain(await res.text()).slice(0, 300_000) }; kept.set(p.file, copy);
    } catch { if (!copy) return { ...p, url: `${SITE}${p.page}/`, failed: true }; }
  }
  const parts = Math.max(1, Math.ceil(copy.text.length / PART)), at = Math.min(parts, Math.max(1, part));
  return { ...p, url: `${SITE}${p.page}/`, parts, part: at, text: copy.text.slice((at - 1) * PART, at * PART) };
}
