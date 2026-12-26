// Ready-made parts for VRChat worlds: a list of known parts, plus a live GitHub search with a safety filter.
import { readFileSync } from 'node:fs';
export const ASSETS = JSON.parse(readFileSync(new URL('../knowledge/vrchat-assets.json', import.meta.url), 'utf8')).map(([kind, name, mark, url, licence, good]) => ({ kind, name, mark, url, licence, good }));
export const ASSET_KINDS = [...new Set(ASSETS.map(a => a.kind))];
// Never list things that break VRChat's rules, get around the SDK, or hurt people.
const BAD = /automat|auto ?(fish|farm|click|play|p\b)|macro|\bbots?\b|\bafk\b|patch|bypass|crack|\bripp?(er|ing|ed)?\b|yoink|steal|stealer|grabber|\bdox|token|hack|cheat|inject|decompil|crash|exploit|spoof|blocker|mod ?menu|melon ?loader|bepinex|\bmods?\b|\bnuke|leak|malware|keylog|ripper|unlocker|remove.{0,12}limit|disable.{0,20}limit|analytics|client\b.*(rat|menu)/i;
export const isSafe = r => !BAD.test(`${r.full_name} ${r.description || ''} ${(r.topics || []).join(' ')}`.replace(/[_-]/g, ' '));
const wordsOf = x => (x.toLowerCase().match(/[a-z0-9]+/g) || []).filter(w => w.length > 1 && !['vrchat', 'for', 'the', 'and', 'udon', 'world', 'worlds', 'prefab', 'asset', 'assets', 'package'].includes(w));
const stem = w => w.length > 3 ? w.replace(/s$/, '') : w;
export function findAssets(words = '', kind) {
  const want = wordsOf(words).map(stem);
  return ASSETS.filter(a => !kind || a.kind === kind).map(a => { const hay = wordsOf(`${a.kind} ${a.name} ${a.good}`).map(stem); return { a, n: want.filter(w => hay.some(h => h === w || (w.length > 3 && h.startsWith(w)))).length }; })
    .filter(x => !want.length || x.n).sort((x, y) => y.n - x.n).map(x => x.a);
}
const kept = new Map();
/** More from GitHub. Nobody looked at these yet. */
export async function searchGitHub(words, get = fetch) {
  const text = wordsOf(words).slice(0, 5).join(' '); if (!text) return [];
  const old = kept.get(text); if (old && Date.now() - old.at < 3600_000) return old.list;
  try {
    const res = await get(`https://api.github.com/search/repositories?q=${encodeURIComponent(`vrchat ${text} fork:false archived:false stars:>=3`)}&sort=stars&per_page=30`, { signal: AbortSignal.timeout(8000), headers: { accept: 'application/vnd.github+json', 'user-agent': 'creator-studio' } });
    if (!res.ok) return undefined;
    const known = new Set(ASSETS.map(a => a.url.toLowerCase()));
    const list = ((await res.json()).items || []).filter(r => isSafe(r) && !known.has(r.html_url.toLowerCase())).slice(0, 10).map(r => ({ name: r.full_name, url: r.html_url, licence: r.license?.spdx_id && r.license.spdx_id !== 'NOASSERTION' ? r.license.spdx_id : 'Not clear, check first', stars: r.stargazers_count, changed: r.pushed_at.slice(0, 10), about: (r.description || '').replace(/\s+/g, ' ').slice(0, 140) }));
    if (kept.size > 200) kept.clear(); kept.set(text, { at: Date.now(), list }); return list;
  } catch { return undefined; }
}
