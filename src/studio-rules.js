// Picks the writing rules for one task from knowledge/studios.md.
import { TEXT } from './knowledge.js';
import { HUMAN_RULES } from './human.js';
import { part } from './rules.js';

const ALL = TEXT.studios;
export function getStudioRules(task) {
  const [studio] = task.split('.'), general = part(ALL, studio).split('\n### ')[0].trim();
  const own = ALL.includes(`\n### ${task}\n`) ? part(ALL, task, '###') : '';
  return ['# Creator Studio rules', part(ALL, 'all'), HUMAN_RULES, general, own].filter(Boolean).join('\n\n');
}
