// Every menu choice, and how one choice changes the others.
// The clickable screen and the server both use this file, so they always agree.
import { PROVIDERS, NEW_SITE } from './providers.js';

export const OTHER = 'Another music AI';
export const UNSURE = 'Not sure';

// Sub-style: [name, usual BPM, slowest, fastest, playbook heading in knowledge/SKILL.md]
const sub = (name, bpm, min, max, playbook) => ({ name, bpm, min, max, playbook });
export const STYLES = {
  'Hardstyle': [sub('Euphoric hardstyle', 152, 145, 160, 'Euphoric hardstyle'), sub('Rawstyle', 155, 150, 165, 'Rawstyle'), sub('Japanese hardstyle', 155, 150, 160, 'Japanese hardstyle')],
  'Hardcore': [sub('Frenchcore', 200, 180, 220, 'Frenchcore'), sub('Uptempo', 210, 200, 240, 'Uptempo hardcore'), sub('J-core', 180, 170, 200, 'J-core'), sub('Speedcore', 260, 250, 320, 'Speedcore')],
  'Dubstep': [sub('Dubstep', 140, 135, 150, 'Dubstep'), sub('Full-power dubstep', 145, 140, 150, 'Full-power dubstep'), sub('Military dubstep', 140, 135, 150, 'Military / cinematic dubstep'), sub('Military dubstep and Frenchcore', 200, 190, 210, 'Military dubstep × Frenchcore')],
  'Techno': [sub('Hard techno', 150, 140, 160, 'Hard techno')],
  'Phonk': [sub('Drift phonk', 145, 130, 165, 'Phonk'), sub('Brazilian phonk', 135, 125, 150, 'Phonk')],
  'Drum and bass': [sub('Drum and bass', 174, 165, 180, 'Drum and bass'), sub('Liquid drum and bass', 172, 165, 178, 'Drum and bass')],
  'Rock and metal': [sub('Nu metal / rap rock', 105, 90, 150, 'Alternative rock'), sub('Pop punk', 165, 140, 190), sub('Rock meets EDM', 150, 128, 160, 'Hybrid')],
  'Pop': [sub('Pop', 115, 95, 130, 'Pop / J-pop'), sub('J-pop / anime opening', 150, 120, 180, 'Pop / J-pop'), sub('Kawaii future bass', 155, 140, 165, 'Kawaii future bass'), sub('Nightcore', 170, 160, 185, 'Nightcore'), sub('Dark VTuber pop', 155, 140, 170, 'VTuber villain-pop')],
  'Hip hop': [sub('Hip hop', 90, 75, 105), sub('Trap', 140, 125, 160)],
  'Synthwave': [sub('Synthwave', 105, 85, 120, 'Cyberpunk')],
  'Chill': [sub('Lo-fi', 80, 65, 95, 'Lo-fi'), sub('Ambient', 70, 50, 90, 'Lo-fi')],
};
export const OWN_STYLE = 'My own style';

export const TASKS = {
  create: { title: 'Create a new song', note: 'Build a complete song from an idea.', icon: 'music', send: 'Write my song' },
  improve: { title: 'Improve an existing song', note: 'Fix lyrics, timing, vocals and style.', icon: 'edit', send: 'Improve my song' },
  remix: { title: 'Remix a song', note: 'Turn a song into another genre.', icon: 'wave', send: 'Remix my song' },
  tags: { title: 'Style and music tags', note: 'Only the style prompt, no lyrics.', icon: 'sliders', send: 'Write my style tags' },
  settings: { title: 'Studio settings', note: 'Change artist, music AI or plan.', icon: 'gear', send: 'Save settings' },
};

const VOCALS = ['Female', 'Male', 'Male and female duet', 'Rap and singing', 'Anime / VTuber style'];
const OWN_VOICE = 'My own voice';
const INSTRUMENTAL = 'Instrumental';
const STARTS = {
  'An idea or story': ['What is the song about?', 'A first kiss in Paris at midnight, rain on the river…'],
  'How I am feeling': ['Tell it how you feel, in your own words', 'I feel left behind, but I want a fresh start…'],
  'My own lyrics': ['Paste your lyrics', 'With or without section tags'],
};
const UNWANTED = ['Muffled vocals', 'Robotic vocals', 'Vocal glitches', 'Spoken word', 'Screaming', 'Too much autotune', 'Chipmunk vocals', 'Rap', 'EDM', 'Rock guitars', 'Slow ballad'];
const LENGTHS = ['30 seconds', '1 minute', '2 minutes', '3 minutes', '4 minutes'];

export const providerOf = s => s.music_ai === OTHER ? NEW_SITE : PROVIDERS[s.music_ai];
export const siteName = s => s.music_ai === OTHER ? (s.other_ai || '').trim() || 'my music AI' : s.music_ai;
const cannotSing = s => providerOf(s).group === 'Instrumental only';
const has = (s, feature) => (providerOf(s)[feature] || []).includes(s.plan);
export const hasExcludeBox = s => has(s, 'exclude');
export const findSub = s => (STYLES[s.style] || []).find(x => x.name === s.substyle);
export const isPaid = s => ![undefined, 'Free', UNSURE].includes(s.plan);
export const noSinging = s => cannotSing(s) || s.vocals === INSTRUMENTAL;

const pick = (value, options, fallback) => options.includes(value) ? value : fallback;
const list = (value, options, max) => [...new Set(Array.isArray(value) ? value : [])].filter(v => options.includes(v)).slice(0, max);
const text = (value, max) => typeof value === 'string' ? value.slice(0, max) : '';
const number = (value, min, max, fallback) => Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : fallback;

function vocalOptions(s) {
  if (cannotSing(s)) return [INSTRUMENTAL];
  return [...VOCALS, ...(has(s, 'ownVoice') ? [OWN_VOICE] : []), INSTRUMENTAL];
}

/** Turn any set of choices, even old or wrong ones, into a valid set. */
export function settle(input = {}) {
  const s = { ...input };
  s.task = pick(s.task, Object.keys(TASKS), 'create');
  s.artist = text(s.artist, 100);
  s.other_ai = text(s.other_ai, 200);
  // An unknown name is a site we don't list, so keep it instead of dropping it.
  if (s.music_ai && s.music_ai !== OTHER && !PROVIDERS[s.music_ai]) {
    const name = String(s.music_ai).trim().toLowerCase();
    const known = Object.keys(PROVIDERS).find(k => [name, name.replace(/ ai$/, '')].includes(k.toLowerCase()));
    if (!known) s.other_ai = text(String(s.music_ai), 200);
    s.music_ai = known || OTHER;
  }
  s.music_ai ||= 'Suno';
  const plans = providerOf(s).plans;
  s.plan = plans ? pick(s.plan, [...plans, UNSURE], plans.find(p => p.toLowerCase() === String(s.plan || '').toLowerCase()) || UNSURE) : undefined;

  s.start = pick(s.start, Object.keys(STARTS), 'An idea or story');
  s.text = text(s.text, 20000);
  s.keep = pick(s.keep, KEEP, KEEP[0]);
  s.problems = list(s.problems, PROBLEMS, 5);

  // "Frenchcore" on its own is a sub-style, so find the style it belongs to.
  const parent = Object.keys(STYLES).find(k => STYLES[k].some(x => x.name === s.style));
  if (parent && !STYLES[s.style]) { s.substyle = s.style; s.style = parent; }
  s.style = pick(s.style, [...Object.keys(STYLES), OWN_STYLE], undefined);
  s.own_style = text(s.own_style, 200);
  const subs = STYLES[s.style] || [];
  s.substyle = pick(s.substyle, subs.map(x => x.name), subs[0]?.name);
  // A new style brings its own speed; the user's speed stays while the style does.
  const chosen = findSub(s), key = s.substyle || s.style;
  if (s.bpm_for !== undefined && s.bpm_for !== key) s.bpm = undefined;
  s.bpm = chosen ? number(s.bpm, chosen.min, chosen.max, chosen.bpm) : s.style ? number(s.bpm, 50, 320, 120) : undefined;
  s.bpm_for = key;

  s.mood = list(s.mood, MOODS, 3);
  s.vocals = cannotSing(s) ? INSTRUMENTAL : pick(s.vocals, vocalOptions(s), undefined);
  s.language = pick(s.language, LANGUAGES, 'English');
  s.length = pick(s.length, LENGTHS, undefined);
  s.exclude = list(s.exclude, UNWANTED, 8);
  s.exclude_more = text(s.exclude_more, 200);
  s.clean = pick(s.clean, CONTENT, CONTENT[0]);
  s.notes = text(s.notes, 1000);

  const sunoPaid = s.music_ai === 'Suno' && isPaid(s);
  s.model = sunoPaid ? pick(s.model, ['v6.1', 'v6.1-wild'], 'v6.1') : undefined;
  s.weirdness = sunoPaid ? number(s.weirdness, 0, 100, 25) : undefined;
  s.style_influence = sunoPaid ? number(s.style_influence, 0, 100, 80) : undefined;
  s.max_mode = sunoPaid ? pick(s.max_mode, ['On', 'Off'], 'On') : undefined;
  return s;
}

const KEEP = ['Nothing, keep every word', 'Only timing and section tags', 'Improve them, keep my story and hook'];
const PROBLEMS = ['Vocal rushes', 'Vocal cuts out', 'Vocal is muffled', 'Wrong genre', 'Weak hook', 'Song ends suddenly', 'Wrong singer'];
const MOODS = ['Happy', 'Romantic', 'Sad', 'Angry', 'Epic', 'Hopeful', 'Dark', 'Dreamy', 'Calm', 'Hype', 'Funny'];
const LANGUAGES = ['English', 'Spanish', 'Japanese', 'German', 'French', 'Portuguese', 'English and Japanese'];
const CONTENT = ['Clean', 'Mild language is fine', 'Explicit is fine'];

/** What the chosen plan allows, in one or two sentences. */
export function limits(s) {
  const { free, paid, note } = providerOf(s), name = siteName(s);
  if (s.music_ai === OTHER) return 'Your AI will look up this site\'s limits and rights, or ask you.';
  if (note) return `${name}: ${note}`;
  if (s.plan === UNSURE) return `Free: ${free}.\nPaid: ${paid}.`;
  return `${name} ${s.plan}: ${s.plan === 'Free' ? free : paid}.`;
}

/** The form for one task, as plain data. Call it again after every choice. */
export function getForm(input) {
  const s = settle(input), fields = [], paid = s.music_ai === 'Suno' && isPaid(s);
  const add = (section, id, type, label, extra = {}) => fields.push({ section, id, type, label, value: s[id], ...extra });
  const writes = ['create', 'improve', 'remix'].includes(s.task);

  if (s.task === 'settings') add('You', 'artist', 'text', 'Artist name', { placeholder: 'Optional' });
  const groups = {};
  for (const [name, p] of Object.entries(PROVIDERS)) (groups[p.group || 'Songs with vocals'] ||= []).push(name);
  groups['Something else'] = [OTHER];
  add('Music AI', 'music_ai', 'select', 'Which music AI?', { groups });
  if (s.music_ai === OTHER) add('Music AI', 'other_ai', 'text', 'Its name or link', { placeholder: 'https://…' });
  const plans = providerOf(s).plans;
  if (plans) add('Music AI', 'plan', 'chips', 'Your plan', { options: [...plans, UNSURE] });
  add('Music AI', 'limits', 'info', '', { value: limits(s) });
  if (paid && s.task !== 'settings') add('Music AI', 'model', 'chips', 'Model', { options: ['v6.1', 'v6.1-wild'], hint: 'Wild is for experiments.' });
  if (s.task === 'settings') return { state: s, fields, ready: true };

  if (s.task === 'create') {
    const starts = noSinging(s) ? Object.keys(STARTS).slice(0, 2) : Object.keys(STARTS);
    if (!starts.includes(s.start)) s.start = starts[0];
    add('Song', 'start', 'chips', 'Start from', { options: starts, value: s.start });
    const [label, placeholder] = STARTS[s.start];
    add('Song', 'text', 'textarea', label, { placeholder });
  }
  if (s.task === 'improve') {
    add('Song', 'text', 'textarea', 'Paste your song', { placeholder: 'Title, lyrics and style, if you have them' });
    add('Song', 'problems', 'multi', 'What is wrong with it?', { options: PROBLEMS, max: 5 });
  }
  if (s.task === 'remix') add('Song', 'text', 'textarea', 'Paste the song to remix', { placeholder: 'Title and lyrics' });
  if (s.task === 'improve' || s.task === 'remix' || (s.task === 'create' && s.start === 'My own lyrics')) add('Song', 'keep', 'chips', 'What can change in the lyrics?', { options: KEEP });

  add('Sound', 'style', 'chips', s.task === 'remix' ? 'Turn it into' : 'Style', { options: [...Object.keys(STYLES), OWN_STYLE], optional: true });
  if (s.style === OWN_STYLE) add('Sound', 'own_style', 'text', 'Describe your style', { placeholder: 'Two or three genres, instruments, a feeling' });
  if ((STYLES[s.style] || []).length > 1) add('Sound', 'substyle', 'chips', `Which ${s.style.toLowerCase()}?`, { options: STYLES[s.style].map(x => x.name) });
  if (s.style) {
    const range = findSub(s) || { min: 50, max: 320 };
    add('Sound', 'bpm', 'range', 'Speed', { min: range.min, max: range.max, unit: 'BPM', hint: s.bpm >= 170 && !noSinging(s) ? 'Vocals will be written in half-time so they don\'t rush.' : '' });
  }
  add('Sound', 'mood', 'multi', 'Mood', { options: MOODS, max: 3 });
  if (cannotSing(s)) add('Sound', 'no_singing', 'info', '', { value: `${siteName(s)} only makes instrumentals, so this will be a music prompt without lyrics.` });
  else add('Sound', 'vocals', 'chips', 'Vocals', { options: vocalOptions(s), optional: true });
  add('Sound', 'exclude', 'multi', hasExcludeBox(s) ? 'Leave out (goes in the exclude box)' : 'Leave out', {
    options: UNWANTED, max: 8, hint: hasExcludeBox(s) ? '' : 'No exclude box on this plan, so the style is written to steer away from these.' });
  add('Sound', 'exclude_more', 'text', 'Anything else to leave out', { placeholder: 'Optional' });

  if (writes) {
    add('Details', 'length', 'chips', 'Length', { options: LENGTHS, optional: true, hint: s.music_ai === 'Suno' && s.plan === 'Free' ? 'About 2 minutes works best on Suno Free.' : '' });
    if (!noSinging(s)) {
      add('Details', 'language', 'chips', 'Language', { options: LANGUAGES });
      add('Details', 'clean', 'chips', 'Lyrics', { options: CONTENT });
    }
    add('Details', 'notes', 'text', 'Anything else', { placeholder: 'Optional' });
  }
  if (paid) {
    add('Suno settings', 'style_influence', 'range', 'Style Influence', { min: 0, max: 100, unit: '%', hint: 'Higher stays closer to your style.' });
    add('Suno settings', 'weirdness', 'range', 'Weirdness', { min: 0, max: 100, unit: '%', hint: 'Lower is safer. Raise it for experiments.' });
    add('Suno settings', 'max_mode', 'chips', 'Max Mode', { options: ['On', 'Off'], hint: 'Steadier vocals on longer songs, but it uses more credits.' });
  }
  const needsText = ['improve', 'remix'].includes(s.task) || (s.task === 'create' && s.start === 'My own lyrics');
  const missing = needsText && !s.text.trim() ? 'Paste your song first.'
    : s.task === 'remix' && !s.style ? 'Pick the style to remix it into.'
    : s.task === 'create' && !s.text.trim() && !s.style ? 'Add an idea or pick a style first.'
    : s.task === 'tags' && !s.style ? 'Pick a style first.' : '';
  return { state: s, fields, ready: !missing, missing };
}

/** The choices as short label and value pairs, for the live summary and the message. */
export function summary(input) {
  const { state: s } = getForm(input), rows = [];
  const add = (label, value) => value && value.length !== 0 && rows.push([label, Array.isArray(value) ? value.join(', ') : String(value)]);
  add('Music AI', siteName(s) + (s.plan ? ` (${s.plan})` : ''));
  add('Artist', s.artist);
  if (s.task === 'settings') return rows;
  if (s.task === 'create') add('Start from', s.start);
  if (s.task !== 'tags' && s.task === 'create' ? s.start === 'My own lyrics' : ['improve', 'remix'].includes(s.task)) add('You may change', s.keep);
  add('Problems', s.task === 'improve' && s.problems);
  add('Style', s.style === OWN_STYLE ? s.own_style || 'you choose' : s.substyle);
  add('Speed', s.bpm && `${s.bpm} BPM`);
  add('Mood', s.mood);
  add('Vocals', s.vocals);
  add('Leave out', [...s.exclude, s.exclude_more.trim()].filter(Boolean));
  if (s.task !== 'tags') {
    add('Length', s.length);
    if (!noSinging(s)) { add('Language', s.language); add('Lyrics', s.clean); }
    add('Also', s.notes.trim());
  }
  if (s.model) add('Suno settings', `${s.model}, Style Influence ${s.style_influence}%, Weirdness ${s.weirdness}%, Max Mode ${s.max_mode.toLowerCase()}`);
  return rows;
}

/** What get_song_rules needs to know. */
export const ruleArgs = s => Object.fromEntries(Object.entries({
  task: s.task, music_ai: siteName(s), plan: s.plan, style: s.substyle, language: noSinging(s) ? undefined : s.language, instrumental: noSinging(s) || undefined,
}).filter(([, v]) => v !== undefined));

/** The chat message sent when the user presses the button. */
export function buildRequest(input, offline) {
  const { state: s } = getForm(input), body = s.text.trim();
  const heading = s.task === 'create' ? { 'How I am feeling': 'How I feel', 'My own lyrics': 'My lyrics' }[s.start] || 'My idea' : 'My song';
  return [
    `${TASKS[s.task].title}:`, summary(s).map(([k, v]) => `- ${k}: ${v}`).join('\n'),
    s.task !== 'tags' && body ? `\n${heading}:\n"""\n${body}\n"""` : '',
    offline || `\nUse Creator Studio: call get_song_rules with ${JSON.stringify(ruleArgs(s))}, follow those rules, then show the result with show_song. Choose good defaults for anything I left out.`,
  ].filter(Boolean).join('\n');
}

/** The same menu as text, for apps that can't show the clickable screen. */
export function textMenu(input) {
  const { state: s, fields } = getForm(input), rows = fields.filter(f => ['chips', 'multi', 'select'].includes(f.type));
  return rows.map((f, i) => `${i + 1}. ${f.label}${f.max ? ` (up to ${f.max})` : ''}: ${(f.options || Object.values(f.groups).flat()).join(' / ')}${typeof f.value === 'string' ? ` [now: ${f.value}]` : ''}`).join('\n') + `\n\n${limits(s)}`;
}
