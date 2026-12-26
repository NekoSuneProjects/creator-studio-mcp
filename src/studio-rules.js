// Picks the writing rules for one task from knowledge/studios.md.
import { TEXT } from './knowledge.js';
import { HUMAN_RULES } from './human.js';
import { part } from './rules.js';

const ALL = TEXT.studios;
// Some tasks also need the rules of other studios.
const ALSO = { 'release.pack': ['image.cover', 'image.thumb', 'youtube.upload', 'youtube', 'notify', 'notify.email'] };
const pick = key => key.includes('.') ? part(ALL, key, '###') : part(ALL, key).split('\n### ')[0].trim();
export function getStudioRules(task) {
  const [studio] = task.split('.'), general = part(ALL, studio).split('\n### ')[0].trim();
  const own = ALL.includes(`\n### ${task}\n`) ? part(ALL, task, '###') : '';
  return ['# Creator Studio rules', part(ALL, 'all'), HUMAN_RULES, general, own, ...(ALSO[task] || []).map(pick)].filter(Boolean).join('\n\n');
}
