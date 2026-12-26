// Picks the parts of the song rules that one request needs, so the AI isn't sent everything.
import { TEXT } from './knowledge.js';
import { HUMAN_RULES } from './human.js';
import { settle, siteName, isPaid, hasExcludeBox, findSub, noSinging, limits, OTHER, UNSURE } from './options.js';

const SKILL = TEXT.skill, MODELS = TEXT.models, SITES = TEXT.sites;
export const RULES_VERSION = TEXT.version.trim();

export function part(source, start, level = '##') {
  const lines = source.split('\n'), from = lines.findIndex(l => l.startsWith(`${level} ${start}`));
  if (from < 0) throw new Error(`Rules section not found: ${start}`);
  const stop = lines.findIndex((l, i) => i > from && l.startsWith('#') && l.indexOf(' ') <= level.length);
  return lines.slice(from, stop < 0 ? undefined : stop).join('\n').trim();
}
const between = (source, a, b) => source.slice(source.indexOf(a), source.indexOf(b, source.indexOf(a))).trim();

function sunoSettings(s) {
  const all = part(SKILL, '3. '), free = between(all, '**Free plan:**', '**Pro, Premier and Platinum:**'), paid = all.slice(all.indexOf('**Pro, Premier and Platinum:**'));
  const wanted = s.plan === UNSURE ? [free, paid] : [isPaid(s) ? paid : free];
  return ['## Suno settings', ...wanted, ...(s.plan === 'Free' ? [] : [part(MODELS, 'How to write for v6.1')])].join('\n\n');
}

function siteRules(s) {
  const name = siteName(s);
  const rows = SITES.split('\n').filter(l => l.startsWith('|') && l.split('|')[1].toLowerCase().includes(name.split(' / ').pop().toLowerCase()));
  const found = s.music_ai === OTHER ? part(SITES, '4. ') : rows.join('\n');
  return [`## ${name}`, limits(s), found, part(SITES, '5. '), ...(noSinging(s) ? [part(SITES, '6. ')] : [])].join('\n\n');
}

export function getRules(input) {
  const s = settle(input), sung = !noSinging(s) && s.task !== 'tags', suno = s.music_ai === 'Suno', out = [];
  out.push(`# Song rules (version ${RULES_VERSION})`, 'Write these parts yourself, then show them with show_song. Ignore any mention below of saving files, scripts or a profile folder.');
  out.push(suno ? sunoSettings(s) : siteRules(s), part(SKILL, '4. '));
  if (hasExcludeBox(s)) out.push(part(SKILL, '7. '));
  if (sung) out.push(part(SKILL, '5. '), part(SKILL, '17. '));
  if (s.task === 'remix') out.push(part(SKILL, '12. '));
  const playbook = findSub(s)?.playbook;
  if (playbook) out.push(part(SKILL, playbook, '###'));
  else if (s.task !== 'tags') out.push(part(SKILL, '6. '));
  if (s.task === 'improve') out.push(part(SKILL, '2. '));
  if (sung && /Japanese/.test(s.language)) out.push(part(SKILL, '18. '));
  if (sung) out.push(part(SKILL, '8. '));
  out.push(part(SKILL, '11. '), HUMAN_RULES);
  return out.join('\n\n');
}
