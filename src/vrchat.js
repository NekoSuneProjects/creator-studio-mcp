// VRChat's avatar performance limits, from creators.vrchat.com/avatars/avatar-performance-ranking-system (checked December 2026).
// Each list is the most you can have for Excellent, Good, Medium and Poor. Anything above is Very Poor.
export const RANKS = ['Excellent', 'Good', 'Medium', 'Poor', 'Very Poor'];
export const STATS = {
  triangles: { name: 'Triangles', PC: [32000, 70000, 70000, 70000], Quest: [7500, 10000, 15000, 20000] },
  materials: { name: 'Material slots', PC: [4, 8, 16, 32], Quest: [1, 1, 2, 4] },
  skinned: { name: 'Skinned meshes', PC: [1, 2, 8, 16], Quest: [1, 1, 2, 2] },
  texture: { name: 'Texture memory (MB)', PC: [40, 75, 110, 150], Quest: [10, 18, 25, 40] },
  bones: { name: 'Bones', PC: [75, 150, 256, 400], Quest: [75, 90, 150, 150] },
  physbones: { name: 'PhysBones', PC: [4, 8, 16, 32], Quest: [0, 4, 6, 8] },
};
const amount = x => { const m = String(x ?? '').trim().replace(/(\d)[, ](?=\d{3}\b)/g, '$1').match(/^(\d+(?:\.\d+)?)\s*(k)?\b/i); return m ? Number(m[1]) * (m[2] ? 1000 : 1) : undefined; };
/** The avatar's rank is its worst number. Returns the rank, and which numbers cause it. */
export function rankAvatar(platform, values) {
  const found = Object.entries(STATS).flatMap(([id, s]) => { const n = amount(values[id]); if (n === undefined) return []; const i = s[platform].findIndex(max => n <= max); return [{ name: s.name, n, rank: i < 0 ? 4 : i, limits: s[platform] }]; });
  if (!found.length) return undefined;
  const worst = Math.max(...found.map(f => f.rank));
  return { rank: RANKS[worst], causes: worst ? found.filter(f => f.rank === worst).map(f => ({ name: f.name, now: f.n, next: f.limits[worst - 1], nextRank: RANKS[f.limits.indexOf(f.limits[worst - 1])] })) : [], missing: Object.keys(STATS).length - found.length };
}
export function rankText(platform, values) {
  const r = rankAvatar(platform, values);
  if (!r) return 'Type your numbers to see the rank.';
  const n = x => x.toLocaleString('en-GB');
  return [`${platform} rank: ${r.rank}${r.missing ? ', from the numbers so far' : ', from these six numbers'}.`, ...r.causes.map(c => `${c.name}: ${n(c.now)}. Get to ${n(c.next)} or less for ${c.nextRank}.`), platform === 'Quest' && ['Poor', 'Very Poor'].includes(r.rank) && 'Quest and phone users can\'t see this by default.'].filter(Boolean).join('\n');
}
