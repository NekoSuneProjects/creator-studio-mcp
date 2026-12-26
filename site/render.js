// Turns the studio list and the setup guides into plain HTML when the site is built, so the page reads fine without scripts.
import { GROUPS, itemsOf, STUDIOS, taskOf } from '../src/studios.js';
import { TASKS } from '../src/options.js';
import { GUIDES, TOOLS } from './guides.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const idOf = name => `add-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
const studios = Object.values(GROUPS).flat().filter(id => id !== 'settings').map(id => [id, STUDIOS[id]]).map(([id, s]) =>
  `<li><h3>${esc(s.title)}</h3><p>${esc(s.note)}</p><p class="items">${itemsOf(id).map(k => esc((taskOf(k) || TASKS[k.split('.')[1]]).title)).join(', ')}</p></li>`).join('');
const code = text => `<div class="code"><pre tabindex="0"><code>${esc(text)}</code></pre><button type="button" class="copy">Copy</button></div>`;
// A code block belongs to the step before it, so the numbers stay right.
function steps(list) {
  const out = [];
  for (const s of list) if (s.code) out[out.length - 1] += code(s.code); else out.push(`<p>${esc(s)}</p>`);
  return `<ol>${out.map(x => `<li>${x}</li>`).join('')}</ol>`;
}
const panel = g => `<article class="panel" id="${idOf(g.name)}"${g.online ? ' data-online' : ''}${g.docker ? ' data-docker' : ''}><h3>${esc(g.name)}</h3><p class="kind">${g.cards ? 'Shows the clickable menus' : 'Shows the menus as text, unless your version supports MCP Apps'}</p>${steps(g.steps)}${g.note ? `<p class="note">${esc(g.note)}</p>` : ''}</article>`;
const nav = Object.entries(GUIDES).map(([group, list]) => `<div><h3>${esc(group)}</h3><ul>${list.map(g => `<li><a href="#${idOf(g.name)}">${esc(g.name)}</a></li>`).join('')}</ul></div>`).join('');
const tools = TOOLS.map(([name, what]) => `<tr><th scope="row"><code>${name}</code></th><td>${esc(what)}</td></tr>`).join('');

export const fill = html => html.replace('<!--STUDIOS-->', () => studios).replace('<!--NAV-->', () => nav).replace('<!--PANELS-->', () => Object.values(GUIDES).flat().map(panel).join('')).replace('<!--TOOLS-->', () => tools);
