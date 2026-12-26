import { App, applyDocumentTheme, applyHostFonts, applyHostStyleVariables } from '@modelcontextprotocol/ext-apps';
import { buildRequest, getForm, limits, settle, siteName, summary, TASKS } from '../src/options.js';
import { CHANGES } from '../src/changes.js';
import { getRules } from '../src/rules.js';
import { getStudioRules } from '../src/studio-rules.js';
import { offlineRules } from '../src/human.js';
import { aboutMe, AGREEMENT, buildTaskRequest, formSummary, getTaskForm, GROUPS, itemsOf, SETTINGS, setSetting, settingsForm, startValues, STUDIOS, taskOf } from '../src/studios.js';

// carried: what an older copy of this screen handed over when the user pressed "Update now".
// alone: this is the offline file, opened without an AI app around it.
const BUILD = '__BUILD__', carried = window.creatorStudio, alone = 'offline' in document.documentElement.dataset;
const main = document.getElementById('app'), status = document.getElementById('status'), bar = document.getElementById('bar');
const app = carried?.app || new App({ name: 'Creator Studio', version: '3.3.0' });
// state: the song form. work: what the user picked in every other form, by task key. prefs: settings, by page.
// studio and key: what is open. page: which settings page. keeps: the server can save settings on this computer.
let state = settle({}), work = {}, prefs = {}, screen = 'home', studio, key, page_ = 'general', keeps = false, shown, version = '', timer, saver;
const isSong = () => key?.startsWith('music.');
const infoOf = k => taskOf(k) || TASKS[k.split('.')[1]];

const ICONS = {
  music: 'M9 18V5l12-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM21 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  terminal: 'M4 4h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1ZM7 9l3 3-3 3M13 15h4', rocket: 'M12 3c4 2 5 6 5 9l-2 4H9l-2-4c0-3 1-7 5-9ZM12 11a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3ZM7 12l-3 4 4 0M17 12l3 4-4 0M12 19v2', book: 'M12 6c-2-2-5-2-9-2v14c4 0 7 0 9 2 2-2 5-2 9-2V4c-4 0-7 0-9 2ZM12 6v14', flag: 'M5 21V4M5 4h13l-3 4 3 4H5',
  tag: 'M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9ZM8 8h.01', shield: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6ZM9 12l2 2 4-4', caption: 'M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1ZM7 12h4M14 12h3M7 15h2M12 15h5',
  smile: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM8.5 9.5h.01M15.5 9.5h.01M8 14c1 1.5 2.4 2.2 4 2.2s3-.7 4-2.2',
  cube: 'M12 3l8 4.5v9L12 21l-8-4.5v-9ZM4 7.5l8 4.5 8-4.5M12 12v9',
  plug: 'M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0ZM12 17v4',
  palette: 'M12 3a9 9 0 0 0 0 18c1.5 0 2-1 1.5-2-.6-1.3.2-2.5 1.5-2.5h2.5A3.5 3.5 0 0 0 21 13c0-5.5-4-10-9-10ZM7.5 12h.01M9.5 8h.01M14.5 8h.01', sparkle: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8ZM19 16v4M17 18h4M5 17v3M3.5 18.5h3', monitor: 'M4 4h16a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1ZM9 21h6M12 17v4M8 11l2-3 3 5 2-3',
  hash: 'M9 3 7 21M17 3l-2 18M4 8.5h17M3 15.5h17', bug: 'M8 8a4 4 0 0 1 8 0M7 8h10v6a5 5 0 0 1-10 0ZM12 8v11M3 13h4M17 13h4M4 7l3 2M20 7l-3 2M4 20l3.5-3M20 20l-3.5-3', headset: 'M4 7h16a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-4l-2.5-3h-3L8 17H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2ZM7 11h.01M17 11h.01',
  edit: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z', wave: 'M2 10v4M7 6v12M12 3v18M17 7v10M22 10v4',
  sliders: 'M4 6h10M18 6h2M4 12h2M10 12h10M4 18h8M16 18h4M14 4v4M6 10v4M12 16v4',
  gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1',
  refresh: 'M21 12a9 9 0 0 1-15.5 6.2L3 16M3 12A9 9 0 0 1 18.5 5.8L21 8M21 3v5h-5M3 21v-5h5', note: 'M9 18V4l8 3M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z', image: 'M4 3h16a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM10 8.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0ZM21 15l-5-5L5 21',
  film: 'M3 9h18v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1ZM3 9l1-5 17-1v6M8 4l2 5M14 3l2 6', youtube: 'M5 5h14a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3ZM10 9l5 3-5 3Z',
  twitch: 'M21 2H3v16h5v4l4-4h5l4-4ZM11 11V7M16 11V7', chat: 'M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2ZM8 8h8M8 12h5', mail: 'M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1ZM3 7l9 6 9-6',
  disc: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z', star: 'M12 3l2.7 5.8 6.3.8-4.6 4.4 1.2 6.3L12 17.2l-5.6 3.1 1.2-6.3L3 9.6l6.3-.8Z', wand: 'M4 20 15 9M17 7l1-1M15 3v2M20 8h2M20 3l-1 1M20 13l-1-1M11 4l1 1',
  grid: 'M3 3h7v9H3ZM14 3h7v5h-7ZM14 12h7v9h-7ZM3 16h7v5H3Z', live: 'M12 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2ZM8 16a6 6 0 0 1 0-8M16 8a6 6 0 0 1 0 8M5 19A10 10 0 0 1 5 5M19 5a10 10 0 0 1 0 14', text: 'M4 6V4h16v2M12 4v16M9 20h6',
  upload: 'M12 16V4M7 9l5-5 5 5M4 16v4h16v-4', phone: 'M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2ZM11 18h2', search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM21 21l-5-5', list: 'M4 6h16M4 12h10M4 18h7M17 13l4 3-4 3Z',
  chart: 'M4 20h17M6 16v-3M11 16v-6M16 16v-4M20 16V8M4 9l6-5 4 3 6-5', bulb: 'M9 18h6M10 21h4M8.5 15a6 6 0 1 1 7 0v3h-7Z', reply: 'M9 7 4 12l5 5M4 12h11a5 5 0 0 1 5 5v2', bell: 'M6 9a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7M10 20h4',
  code: 'M8 6l-6 6 6 6M16 6l6 6-6 6M14 4l-4 16', box: 'M12 2l9 5v10l-9 5-9-5V7ZM3 7l9 5 9-5M12 12v10', pad: 'M7 7h10a5 5 0 0 1 5 5v3a3 3 0 0 1-5.5 1.6L15 15H9l-1.5 1.6A3 3 0 0 1 2 15v-3a5 5 0 0 1 5-5ZM7 10v3M5.5 11.5h3M16 11h.01M18 13h.01',
  pen: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z', check: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM8 12l3 3 5-6', heart: 'M12 20S3 14 3 8.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 9 1.5C21 14 12 20 12 20Z', sound: 'M4 9v6h4l5 4V5L8 9ZM16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12', back: 'M15 18l-6-6 6-6', next: 'M9 18l6-6-6-6',
};
const icon = name => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true'); path.setAttribute('d', ICONS[name]); svg.append(path);
  return svg;
};
// Builds elements with text only, so song text can never run as code.
function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) if (k in node && !k.startsWith('aria')) node[k] = v; else if (v !== undefined) node.setAttribute(k, v);
  node.append(...children.flat().filter(c => c !== undefined && c !== null && c !== false && c !== ''));
  return node;
}
const say = message => { status.textContent = message; };

// Small things this browser keeps. Some apps block it, and then it just doesn't remember.
const shelf = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { if (v === undefined) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } } };

// ---- Is the server there, and is it newer than this screen? ----
let offline = alone, answered = 0, later = false, newest, clock;
const within = (promise, ms) => Promise.race([promise, new Promise((_, no) => setTimeout(() => no(new Error('no answer')), ms))]);
const callTool = async (name, args = {}, ms = 8000) => { const x = await within(app.callServerTool({ name, arguments: args }), ms); if (x.isError) throw new Error('refused'); return x.structuredContent; };
async function look() {
  if (alone) return undefined;
  try {
    const r = await callTool('check_for_updates'); offline = false; answered = Date.now(); newest = r;
    if (shelf.get('creator-studio-unsent')) savePrefs();
    return r;
  } catch { offline = true; return undefined; } finally { drawBar(); }
}
function drawBar() {
  const update = !offline && newest?.build && newest.build !== BUILD && !later, old = !update && !offline && newest?.newer;
  bar.replaceChildren(...(alone ? ['Offline copy. It copies your request, so you can paste it into any AI.'] : offline ? [el('span', {}, 'Offline mode. The server can\'t be reached, but the menus still work.'), link('Try again', look)]
    : update ? [el('span', {}, 'New menus are ready.'), el('button', { type: 'button', className: 'go', id: 'update', onclick: updateNow }, 'Update now'), link('Later', () => { later = true; drawBar(); })]
      : old ? [el('span', {}, newest.message), link('Open GitHub', () => app.openLink({ url: newest.url }))] : []));
  bar.hidden = !bar.childNodes.length;
}
// After an update, say what changed since the version this person last saw.
function showNews(known, all) {
  const box = document.getElementById('news'), fresh = all ? CHANGES : known ? CHANGES.filter(c => !known.includes(c.text)) : [];
  shelf.set('creator-studio-seen', CHANGES.map(c => c.text));
  box.hidden = !fresh.length;
  if (fresh.length) box.replaceChildren(el('h2', {}, `What's new in ${fresh[0].version}`), el('ul', { className: 'plainlist' }, fresh.slice(0, 8).map(c => el('li', {}, c.text))),
    el('button', { type: 'button', className: 'plain', id: 'news-ok', onclick: () => { box.hidden = true; } }, 'OK'));
}
// Swap this screen for the newest one, and keep the user's place.
function swap(html, quiet = false) {
  const page = new DOMParser().parseFromString(html, 'text/html'), code = page.querySelector('script')?.textContent;
  if (!code || !page.getElementById('app')) return false;
  clearInterval(clock); clearTimeout(timer);
  const before = { style: document.querySelector('style').textContent, body: [...document.body.childNodes] };
  window.creatorStudio = { app, result: lastResult, view: { version: 3, screen, studio, key, page: page_, state, work, prefs }, shown, known: CHANGES.map(c => c.text), quiet, started: false };
  page.querySelectorAll('script').forEach(x => x.remove());
  document.querySelector('style').textContent = page.querySelector('style').textContent; document.body.replaceChildren(...page.body.childNodes);
  const script = document.createElement('script'); script.textContent = code; document.body.append(script);
  if (window.creatorStudio.started) return true;
  document.querySelector('style').textContent = before.style; document.body.replaceChildren(...before.body); delete window.creatorStudio; listen(); return false;
}
async function updateNow() {
  bar.replaceChildren('Updating…');
  try {
    const { html, build } = await callTool('get_latest_screen', {}, 20000);
    shelf.set('creator-studio-screen', { build, html, from: BUILD });
    if (!swap(html)) throw new Error('blocked');
  } catch { later = true; drawBar(); say('The update did not work here. Start a new chat to get the new menus.'); }
}

// Settings are saved on this device. Forms are only kept with the chat.
function savePrefs() {
  shelf.set('creator-studio', prefs);
  if (!keeps) return;
  // Marked until the server has them, so changes made offline are sent later.
  shelf.set('creator-studio-unsent', true); clearTimeout(saver);
  saver = setTimeout(() => callTool('save_settings', { settings: prefs }).then(() => shelf.set('creator-studio-unsent', undefined)).catch(() => { if (!offline) look(); }), 400);
}
function remember() {
  clearTimeout(timer);
  timer = setTimeout(() => {
    const save = !alone && app.getHostCapabilities()?.viewState;
    if (save && !save.readOnly) app.setViewState({ version: 3, screen, studio, key, page: page_, state, work, prefs }).catch(() => {});
  }, 400);
}
// Music Studio asks for the artist name once, before the first song.
const needsSetup = () => screen === 'studio' && studio === 'music' && !prefs.music?.done;
const needsAgreement = () => screen === 'studio' && studio === 'reverse' && !prefs.reverse?.agreed;
const values = k => ({ ...startValues(k, prefs), ...work[k] });
// The open form, whichever studio it belongs to.
function current() {
  if (screen === 'settings') return { ...settingsForm(page_, prefs), ready: true, missing: '', send: 'Done', rows: [] };
  if (needsSetup()) { const fields = getForm({ ...prefs.music, task: 'settings' }).fields.map(f => f.id === 'artist' ? { ...f, placeholder: 'The name on your songs' } : f), ready = !!prefs.music?.artist?.trim(); return { fields, ready, missing: ready ? '' : 'Add your artist name first.', send: 'Save and start', rows: [] }; }
  if (isSong()) return { ...getForm(state), rows: summary(state), send: TASKS[state.task].send };
  const form = getTaskForm(key, values(key));
  return { ...form, rows: formSummary(form), send: taskOf(key).send };
}
function set(where, id, value) {
  prefs = setSetting(prefs, where, id, value); savePrefs(); bigger();
  if (where === 'music') state = settle({ ...state, ...prefs.music });
}
function change(id, value, redraw = true) {
  say('');
  if (screen === 'settings') set(page_, id, value);
  else if (needsSetup()) set('music', id, value);
  else if (isSong()) state = settle({ ...state, [id]: value });
  else work[key] = { ...work[key], [id]: value };
  remember();
  if (redraw) draw(); else drawEnd();
}
const openSettings = p => { page_ = p; screen = 'settings'; say(''); remember(); draw(); main.querySelector('h1')?.focus(); };
function go(next, patch = {}) { screen = next; ({ studio = studio, key } = patch); say(''); remember(); draw(); main.querySelector('h1')?.focus(); }
// Open a task. Its card stays lit in the studio it was opened from.
function openTask(k, filled) {
  key = k; screen = 'studio';
  if (isSong()) state = settle({ ...state, task: k.slice(6), ...filled });
  else work[k] = { ...work[k], ...filled };
  say(''); remember(); draw();
  const first = document.getElementById('form-start'); first?.focus({ preventScroll: true }); first?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
}
const bigger = () => { document.body.style.zoom = { Big: 1.2, 'Very big': 1.45 }[prefs.general?.size] || 1; };

function control(f) {
  const id = `f-${f.id}`, hint = f.hint && el('p', { className: 'hint', id: `${id}-hint` }, f.hint);
  if (f.type === 'info') return el('p', { className: `info field${f.stop ? ' stop' : ''}`, id }, f.value);
  if (f.type === 'chips' || f.type === 'multi') {
    const many = f.type === 'multi', on = many ? f.value || [] : [f.value];
    return el('div', { className: 'field', role: 'group', 'aria-labelledby': `${id}-label` },
      el('span', { className: 'label', id: `${id}-label` }, f.label + (many && f.max ? ` (up to ${f.max})` : '')),
      el('div', { className: 'chips' }, f.options.map(o => el('button', {
        type: 'button', className: 'chip', id: `${id}-${o}`, 'aria-pressed': String(on.includes(o)), disabled: many && !on.includes(o) && on.length >= f.max,
        onclick: () => change(f.id, many ? (on.includes(o) ? on.filter(x => x !== o) : [...on, o]) : f.optional && on.includes(o) ? undefined : o),
      }, o))), hint);
  }
  if (f.type === 'select') return el('div', { className: 'field' }, el('label', { className: 'label', htmlFor: id }, f.label),
    el('select', { id, onchange: e => change(f.id, e.target.value) }, Object.entries(f.groups).map(([name, items]) => el('optgroup', { label: name }, items.map(o => el('option', { value: o, selected: o === f.value }, o))))), hint);
  if (f.type === 'range') {
    const out = el('output', { htmlFor: id }, `${f.value} ${f.unit}`);
    return el('div', { className: 'field' }, el('div', { className: 'range' }, el('label', { className: 'label', htmlFor: id }, f.label), out),
      el('input', { type: 'range', id, min: f.min, max: f.max, value: f.value, oninput: e => { out.textContent = `${e.target.value} ${f.unit}`; change(f.id, Number(e.target.value), false); }, onchange: draw }), hint);
  }
  const box = el(f.type === 'textarea' ? 'textarea' : 'input', { id, value: f.value || '', placeholder: f.placeholder || '', oninput: e => change(f.id, e.target.value, false) });
  if (f.type === 'text') box.type = 'text';
  return el('div', { className: 'field' }, el('label', { className: 'label', htmlFor: id }, f.label), box, hint);
}

const rows = list => el('dl', {}, list.flatMap(([k, v]) => [el('dt', {}, k), el('dd', {}, v)]));
const heading = (title, { back, name = 'grid', pill, sub, gear } = {}) => el('header', {}, back && el('button', { type: 'button', className: 'back', 'aria-label': 'Back', onclick: () => screen === 'settings' && studio !== 'settings' ? go('studio', { key }) : go('home') }, icon('back')), el('span', { className: 'logo' }, icon(name)),
  el('div', {}, el('h1', { tabIndex: -1 }, title), sub && el('p', { className: 'hint' }, sub)), pill && el('span', { className: 'pill', id: 'pill' }, pill),
  gear && el('button', { type: 'button', className: 'back', id: 'gear', title: 'Settings', 'aria-label': `${title} settings`, onclick: () => openSettings(gear) }, icon('gear')));

function drawHome() {
  const item = (name, title, note, onclick, id) => el('li', {}, el('button', { type: 'button', id, onclick }, el('span', { className: 'icon' }, icon(name)), el('div', {}, el('b', {}, title), el('small', {}, note)), icon('next')));
  main.replaceChildren(heading('Creator Studio', { sub: `By NekoSuneProjects${version && ` · v${version}`}` }),
    ...Object.entries(GROUPS).map(([group, ids]) => el('section', { className: 'group' }, el('h2', {}, group), el('ul', { className: 'menu' }, ids.map(id => { const s = STUDIOS[id]; return item(s.icon, s.title, s.note, () => { if (id === 'settings') { studio = id; openSettings('general'); } else go('studio', { studio: id }); }, `studio-${id}`); }), ids.includes('settings') && item('refresh', 'Check for updates', 'See if new menus are out.', checkUpdates, 'check-updates')))));
}
const drawFields = (fields, from) => {
  const sections = new Map();
  for (const f of fields) sections.set(f.section, [...(sections.get(f.section) || []), f]);
  return [...sections].map(([name, list], i) => el('section', {}, el('h2', i === 0 ? { id: 'form-start', tabIndex: -1 } : {}, from ? `${i + from}. ${name}` : name), list.map(control)));
};
function drawStudio() {
  const s = STUDIOS[studio];
  if (needsSetup()) return drawSetup();
  if (needsAgreement()) return drawAgreement();
  main.replaceChildren(...[heading(s.title, { back: true, name: s.icon, pill: 'Pick one', gear: studio }), s.warn && el('p', { className: 'info warn', id: 'warn', role: 'note' }, s.warn), el('h2', {}, '1. What do you need?'),
    el('div', { className: 'cards' }, itemsOf(studio).map(k => el('button', { type: 'button', className: 'card', id: `task-${k}`, 'aria-pressed': String(k === key), onclick: () => openTask(k) }, el('b', {}, icon(infoOf(k).icon), infoOf(k).title), el('small', {}, infoOf(k).note)))),
    ...(key ? [...drawFields(current().fields, 2), el('div', { className: 'end', id: 'end' })] : [])].filter(Boolean));
  drawEnd();
}
function drawSetup() {
  main.replaceChildren(heading('Set up Music Studio', { back: true, name: 'note' }), el('p', { className: 'info field' }, 'You only do this once. Change it any time in Settings.'),
    ...drawFields(current().fields), el('div', { className: 'end', id: 'end' }), el('div', { className: 'row skip' }, el('button', { type: 'button', className: 'plain', id: 'skip', onclick: finishSetup }, 'I don\'t have a name yet')));
  drawEnd();
}
function drawAgreement() {
  const block = (title, items) => el('section', {}, el('h2', {}, title), el('ul', { className: 'plainlist' }, items.map(x => el('li', {}, x))));
  main.replaceChildren(heading('Reverse Engineer Studio', { back: true, name: 'code' }), el('p', { className: 'info field' }, 'Read this first. You only see it once.'),
    block('Allowed', AGREEMENT.yes), block('Not allowed', AGREEMENT.no), block('You agree that', AGREEMENT.terms),
    el('div', { className: 'row' }, el('button', { type: 'button', className: 'go', id: 'agree', onclick: () => { prefs = { ...prefs, reverse: { ...prefs.reverse, agreed: true } }; savePrefs(); remember(); draw(); main.querySelector('h1')?.focus(); } }, 'I agree'),
      el('button', { type: 'button', className: 'plain', id: 'disagree', onclick: () => go('home') }, 'No, go back')));
}
function finishSetup() {
  prefs = { ...prefs, music: { ...prefs.music, done: true } }; state = settle({ ...state, ...prefs.music });
  savePrefs(); tellAI(); say(''); remember(); draw(); main.querySelector('h1')?.focus();
}
function drawSettings() {
  const pages = el('div', { className: 'chips pages', role: 'group', 'aria-label': 'Settings pages' }, Object.entries(SETTINGS).map(([id, p]) => el('button', { type: 'button', className: 'chip', id: `page-${id}`, 'aria-pressed': String(id === page_), onclick: () => { page_ = id; say(''); remember(); draw(); } }, p.title)));
  main.replaceChildren(heading('Settings', { back: true, name: 'gear' }), pages, ...drawFields(current().fields),
    el('section', {}, el('p', { className: 'hint' }, 'Changes save as you make them. These are your starting choices, and you can still change them in each form.'),
      el('div', { className: 'row' }, el('button', { type: 'button', className: 'plain', id: 'reset', onclick: reset }, `Clear ${SETTINGS[page_].title} settings`), page_ === 'general' && el('button', { type: 'button', className: 'plain', id: 'updates', onclick: checkUpdates }, 'Check for updates'), page_ === 'general' && el('button', { type: 'button', className: 'plain', id: 'whatsnew', onclick: () => { showNews([], true); document.getElementById('news').scrollIntoView({ block: 'nearest' }); } }, 'What\'s new'))), el('div', { className: 'end', id: 'end' }));
  drawEnd();
}
function reset(event) {
  // Two presses, so one slip doesn't lose anything.
  if (event.target.dataset.sure) { const { [page_]: _, ...rest } = prefs; prefs = rest; if (page_ === 'music') state = settle({ task: state.task }); savePrefs(); bigger(); remember(); draw(); say('Cleared.'); return; }
  event.target.dataset.sure = 1; event.target.textContent = 'Press again to clear';
}
// The live summary. It updates on its own while the user types or drags.
function drawEnd() {
  const end = document.getElementById('end');
  if (!end) return;
  const { ready, missing, rows: list, send: label, fields } = current(), pill = document.getElementById('pill');
  // A line that is worked out from other boxes, such as an avatar's rank, changes while the user types.
  for (const f of fields) if (f.type === 'info') { const line = document.getElementById(`f-${f.id}`); if (line && line.textContent !== f.value) line.textContent = f.value; }
  if (pill) { pill.textContent = ready ? 'Ready' : 'Not ready yet'; pill.classList.toggle('on', ready); }
  end.replaceChildren(...(list.length ? [el('h2', {}, 'Your choices'), rows(list)] : []),
    el('div', { className: 'row' }, el('button', { type: 'button', className: 'go', id: 'send', disabled: !ready, onclick: screen === 'settings' ? closeSettings : needsSetup() ? finishSetup : send }, label), missing && el('span', { className: 'hint' }, missing)));
}

// Reads text out loud, when the app allows it.
function aloud(value) {
  const voice = window.speechSynthesis;
  if (voice.speaking) { voice.cancel(); say('Stopped.'); return; }
  const words = new SpeechSynthesisUtterance(value); words.rate = .9;
  words.onend = () => say(''); words.onerror = () => say('This app blocked reading aloud.');
  voice.speak(words); say('Reading. Press again to stop.');
}
const part = (name, value) => value && el('div', { className: 'part' }, el('div', { className: 'row' }, el('h2', {}, name), el('span', { className: 'row' },
  window.speechSynthesis && el('button', { type: 'button', className: 'plain', 'aria-label': `Read ${name} aloud`, onclick: () => aloud(value) }, 'Read aloud'),
  el('button', { type: 'button', className: 'plain', 'aria-label': `Copy ${name}`, onclick: e => copy(value, name, e.target) }, 'Copy'))), el('pre', { tabIndex: 0 }, value));
const ask = (label, message) => el('button', { type: 'button', className: 'plain', onclick: () => post(message, `Asked for: ${label.toLowerCase()}.`) }, label);
const link = (label, onclick) => el('button', { type: 'button', className: 'plain', onclick }, label);
const problemBox = problems => problems.length === 0 ? '' : el('div', { className: 'bad' }, el('h2', {}, 'Fix before you use it'), el('ul', {}, problems.map(p => el('li', {}, p))));

function drawResult() {
  const { result: r, problems } = shown, id = r.task.split('.')[0], again = `Change "${r.title}" (${r.task}) and show it again with show_result.`;
  studio = id;
  const asks = ['talk', 'grammar'].includes(id) ? [['Shorter', 'Make it shorter.'], ['Kinder', 'Make it kinder.'], ['More like me', 'Make it sound more like how I talk.'], ['Not what I mean', 'That is not what I mean. Ask me one small question with ask_user.']]
    : id === 'fix' && r.task !== 'fix.report' || ['vrchat.help', 'udon.fix', 'udon.feature', 'udon.menu', 'udon.tool', 'vrchat.shader', 'vrchat.vfx', 'vrchat.screen'].includes(r.task) ? [['It worked', 'It worked. What is the next step, if there is one?'], ['Did not work', 'That did not work. Ask me what I see now with ask_user.'], ['I don\'t get it', 'I do not understand that step. Explain it in smaller words.']]
    : r.task === 'image.redraw' ? [['Closer to my drawing', 'Make it closer to my drawing. Keep every shape and place the same.'], ['More creative', 'Go a bit further, but keep the layout.'], ['Something moved', 'Something is in the wrong place. Ask me what with ask_user, then fix only that.']]
    : id === 'model' ? [['Next step', 'Do the next step.'], ['Something broke', 'Something is wrong. Ask me what I see with ask_user, then fix it one step at a time.'], ['More add-ons', 'Give me ideas for add-on parts that fit the same sockets.'], ['Simpler words', 'Explain it in simpler words.']]
    : r.task === 'image.emotes' ? [['Fix one emote', 'One emote is wrong. Ask me which one and why with ask_user, then change only that one.'], ['More emotes', 'Give me more emotes with the same character and style. Ask me which ones with ask_user.'], ['Cut them out', 'Cut the sheet into one see-through PNG per emote, if you can run code. If not, tell me how in small steps.'], ['Make them move', 'Turn these emotes into looping GIFs with a small movement, if you can run code. If not, tell me how in small steps.']]
    : id === 'planner' ? [['What do I do next?', 'I am done with that. What do I do next? One step only.'], ['Smaller steps', 'Make the steps smaller.'], ['I am stuck', 'I am stuck on this step. Help me start.']]
    : id === 'read' ? [['Shorter', 'Make it shorter.'], ['Smaller words', 'Use smaller words.'], ['Help me reply', 'Help me write a short reply to it. Use get_studio_rules with task talk.reply.']]
    : id === 'safety' ? [['I already clicked', 'I already clicked it or answered. Use get_studio_rules with task safety.clicked and tell me what to do first.'], ['How do I check?', 'How can I check it safely? Small steps.'], ['Smaller words', 'Use smaller words.']]
    : ['code', 'subtitle', 'udon'].includes(id) ? [['Simpler words', 'Explain it in simpler words.'], ['Shorter', 'Make it shorter.'], ['Something is wrong', 'Something is wrong here. Ask me what with ask_user.']]
    : id === 'reverse' ? [['Simpler words', 'Explain it in simpler words.'], ['Next step', 'Do the next step.'], ['Change the plan', 'I want to change the plan. Ask me what with ask_user.']]
    : [['More choices', 'Give me different choices.'], ['Shorter', 'Make it shorter.'], ['Stronger', 'Make it more eye-catching, but still true.']];
  main.replaceChildren(heading(r.title, { name: STUDIOS[id].icon, sub: STUDIOS[id].title }), problemBox(problems),
    r.notes?.length ? el('ul', { className: 'notes' }, r.notes.map(n => el('li', {}, n))) : '', ...r.parts.map(p => part(p.label, p.text)),
    el('div', { className: 'row' }, asks.map(([label, message]) => ask(label, `${message} ${again}`)), link('Open the menu', () => go('studio', { studio: id }))));
}
function drawQuestion() {
  const { question, answers } = shown.ask;
  const answer = async text => {
    main.querySelectorAll('button,textarea').forEach(x => { x.disabled = true; });
    const sent = await post(`My answer to "${question}": ${text}`, 'Sent.');
    if (!sent) main.querySelectorAll('button,textarea').forEach(x => { x.disabled = false; });
  };
  const box = el('textarea', { id: 'own', placeholder: 'Spelling does not matter' });
  main.replaceChildren(heading(question, { name: 'chat' }), el('div', { className: 'answers' }, answers.map(a => el('button', { type: 'button', className: 'chip', onclick: () => answer(a) }, a))),
    el('div', { className: 'field' }, el('label', { className: 'label', htmlFor: 'own' }, 'Or use your own words'), box),
    el('div', { className: 'row' }, el('button', { type: 'button', className: 'go', onclick: () => box.value.trim() ? answer(box.value.trim()) : say('Tap an answer, or type one.') }, 'Send'),
      link('Not sure', () => answer('I am not sure. Help me with an example, or pick for me.')), link('Read aloud', () => aloud(`${question} ${answers.join('. ')}`)), link('Stop asking', () => answer('No more questions. Just write it with what you know.'))));
}
function drawSong() {
  const { song, problems, limits: allowed } = shown;
  const story = [song.style, song.lyrics].filter(Boolean).join('\n\n'), next = (from, k, values) => { studio = from; openTask(k, values); };
  studio = 'music';
  main.replaceChildren(heading(song.title, { name: 'note', sub: 'Music Studio' }), problemBox(problems),
    ...[part('Title', song.title), part('Style', song.style), part('Leave out', song.exclude), part('Lyrics', song.lyrics), part('Settings', song.settings)].filter(Boolean),
    el('p', { className: 'info field' }, song.tip ? `${song.tip}\n${allowed}` : allowed),
    el('div', { className: 'row' }, song.lyrics && ask('Stronger hook', `Give "${song.title}" a stronger hook, keep the rest, and show it again with show_song.`),
      song.lyrics && ask('Fix the timing', `Check the syllables in every line of "${song.title}", fix lines that would rush, and show it again with show_song.`),
      ask('New style', `Write a different style prompt for "${song.title}" in the same genre, and show it again with show_song.`),
      link('Open the menu', () => go('studio', { studio: 'music' }))),
    el('h2', { className: 'next' }, 'Next'), el('div', { className: 'row' }, link('Make the cover', () => next('image', 'image.cover', { song: song.title, idea: story })),
      link('Plan the video', () => next('video', 'video.music', { song: song.title, lyrics: story })),
      link('Release pack', () => next('release', 'release.pack', { kind: 'Song', title: song.title, genre: song.style.split(/[,.]/)[0], idea: story })),
      link('YouTube upload', () => next('youtube', 'youtube.upload', { kind: 'Song or music', song: song.title, genre: song.style.split(/[,.]/)[0], idea: `The song "${song.title}"`, lyrics: song.lyrics || '' }))));
}
function draw() {
  const focus = document.activeElement?.id, y = scrollY;
  ({ home: drawHome, studio: drawStudio, settings: drawSettings, song: drawSong, result: drawResult, question: drawQuestion })[screen]();
  document.body.dataset.studio = ['home', 'settings', 'question'].includes(screen) ? '' : studio;
  main.removeAttribute('aria-busy');
  if (focus) document.getElementById(focus)?.focus({ preventScroll: true });
  scrollTo(0, y);
}

async function copy(value, name, button) {
  let done = false;
  try { await navigator.clipboard.writeText(value); done = true; } catch {
    const box = el('textarea', { value, className: 'copybox' }); document.body.append(box); box.select(); done = document.execCommand('copy'); box.remove(); button?.focus();
  }
  if (button && done) { button.textContent = 'Copied'; setTimeout(() => { button.textContent = 'Copy'; }, 1500); }
  say(done ? `${name} copied.` : 'This app blocked copying. Select the text and copy it yourself.');
}
async function post(message, done) {
  if (alone) { await copy(message, 'Request'); say('Copied. Paste it into any AI chat and send it.'); return true; }
  try {
    const result = await app.sendMessage({ role: 'user', content: [{ type: 'text', text: message }] });
    if (result?.isError) throw new Error('refused');
    say(done); return true;
  } catch {
    await copy(message, 'Request');
    say('This app didn\'t accept the message. It was copied, so paste it into the chat and send it.');
    return false;
  }
}
async function send(event) {
  const button = event.target; button.disabled = true; say('Sending…');
const me = aboutMe(prefs, key.split('.')[0]);
  if (!alone && Date.now() - answered > 30_000) await look();
  // With the server down, the rules travel inside the message.
  const rules = offline && offlineRules(isSong() ? getRules(state) : getStudioRules(key));
  await post((isSong() ? buildRequest(state, rules) : buildTaskRequest(key, values(key), rules)) + (me ? `\n${rules ? '\n' : ''}About me: ${me}` : ''), 'Sent. Look below in the chat.');
  setTimeout(() => { if (button.isConnected) button.disabled = !current().ready; }, 1500);
}
// Tells the AI too, for apps that forget what a card saved.
function tellAI() {
  if (alone) return;
  const m = settle({ ...prefs.music, task: 'settings' });
  app.updateModelContext({ content: [{ type: 'text', text: `Creator Studio settings. ${aboutMe(prefs)} Music AI: ${siteName(m)}${m.plan ? `, plan: ${m.plan}` : ''}. ${limits(m)} When you open Creator Studio again, pass artist, music_ai and plan.` }] }).catch(() => {});
}
function closeSettings() { tellAI(); if (studio === 'settings') go('home'); else go('studio', { key }); say('Saved.'); }
async function checkUpdates() {
  if (alone) { say(`This is an offline copy (${BUILD}). Download it again to update.`); return; }
  say('Checking…'); later = false;
  const r = await look(); say(!r ? 'Could not reach the server. Offline mode is on.' : r.build !== BUILD ? 'New menus are out. Press Update now at the top.' : r.message);
  // Take the user to the button, because it is at the top and this menu is long.
  document.getElementById('update')?.focus();
}

function theme(ctx = {}) {
  if (ctx.theme) applyDocumentTheme(ctx.theme);
  if (ctx.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
  if (ctx.styles?.css?.fonts) applyHostFonts(ctx.styles.css.fonts);
}
let restored = false, lastResult;
function listen() {
  app.onhostcontextchanged = theme; app.ontoolresult = begin;
  // Look when the menu opens, and every two minutes while it's on screen.
  clock = setInterval(() => { if (!document.hidden) look(); }, 120_000);
}
function begin(result) {
  lastResult = result;
  const data = result.structuredContent;
  if (!data?.view) { main.replaceChildren(el('p', {}, 'The studio could not open. Ask your AI to open it again.')); return; }
  version = data.version || '';
  keeps = data.keeps === true;
  if (!restored) {
    prefs = shelf.get('creator-studio') || {};
    if (data.settings && Object.keys(data.settings).length && !shelf.get('creator-studio-unsent')) prefs = data.settings;
  }
  bigger();
  if (data.view !== 'studio') { shown = data; if (!restored) { state = settle({ ...state, ...prefs.music, ...(data.song && { music_ai: data.song.music_ai, plan: data.song.plan }) }); screen = data.view; } draw(); return; }
  if (restored) { draw(); return; }
  const { task, text, artist, studio: asked, ...given } = data.given;
  if (artist) { prefs = setSetting(prefs, 'music', 'artist', artist); prefs.music.done = true; savePrefs(); }
  // A plan belongs to one music AI, so don't mix a saved plan with a different one.
  const { plan, other_ai, ...rest } = prefs.music || {};
  state = settle({ ...(given.music_ai && given.music_ai !== rest.music_ai ? rest : prefs.music), ...given });
  if (!prefs.music?.done && given.music_ai) prefs = setSetting(setSetting(prefs, 'music', 'music_ai', given.music_ai), 'music', 'plan', given.plan);
  studio = data.studio;
  if (!studio) { screen = 'home'; draw(); return; }
  if (studio === 'settings') { openSettings('general'); return; }
  screen = 'studio';
  if (!task) { draw(); return; }
  if (task.startsWith('music.')) return openTask(task, { text });
  // Put the user's words in the first long box of that form.
  const box = getTaskForm(task).fields.find(f => f.type === 'textarea')?.id;
  openTask(task, text && box ? { [box]: text } : {});
}
function restore(v) {
  restored = true; ({ screen, studio, key, page: page_ = 'general', work, prefs } = v); state = settle(v.state); bigger();
}
if (carried) {
  carried.started = true; listen(); theme(app.getHostContext()); restore(carried.view); shown = carried.shown; answered = Date.now();
  const data = carried.result?.structuredContent || {}; version = data.version || ''; keeps = data.keeps === true; lastResult = carried.result;
  draw(); if (!carried.quiet) { say('Updated.'); showNews(carried.known); } look();
} else if (alone) {
  prefs = shelf.get('creator-studio') || {}; state = settle({ ...prefs.music }); bigger(); draw(); drawBar();
} else {
  listen();
  app.connect().then(async () => {
    const ctx = app.getHostContext(); theme(ctx);
    if (ctx?.viewState?.version === 3) { restore(ctx.viewState); if (!['song', 'result', 'question'].includes(screen)) draw(); }
    if (screen === 'home' || screen === 'studio') showNews(shelf.get('creator-studio-seen'));
    const now = await look(), kept = shelf.get('creator-studio-screen');
    // The app gave us an old copy, but this browser already has the update the user chose. Use it without asking again.
    // Offline, use it only if it replaced this very copy, so nobody goes back a version.
    if (kept?.html && kept.build !== BUILD && lastResult && (now ? kept.build === now.build : kept.from === BUILD)) swap(kept.html, true);
  });
}
