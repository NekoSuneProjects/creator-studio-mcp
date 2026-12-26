import { AppBridge, PostMessageTransport } from '@modelcontextprotocol/ext-apps/app-bridge';
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';

const chat = document.getElementById('chat'), bridges = [];
const embed = new URLSearchParams(location.search).has('embed');
let theme = embed && matchMedia('(prefers-color-scheme:light)').matches ? 'light' : 'dark';
document.body.className = theme; document.body.classList.toggle('embed', embed);
const add = (className, text) => { const p = document.createElement('div'); p.className = className; p.textContent = text; chat.append(p); chat.lastElementChild.scrollIntoView({ block: 'nearest' }); };
const client = new Client({ name: 'Creator Studio test page', version: '1.0.0' });
const ready = client.connect(new StreamableHTTPClientTransport(new URL('/mcp', location.href)));

async function open(name, args) {
  await ready;
  const { tools } = await client.listTools(), uri = tools.find(t => t.name === name)._meta.ui.resourceUri;
  const [page, result] = await Promise.all([client.readResource({ uri }), client.callTool({ name, arguments: args })]);
  const frame = document.createElement('iframe');
  frame.title = name; frame.setAttribute('sandbox', 'allow-scripts allow-forms allow-same-origin'); frame.allow = 'clipboard-write';
  chat.append(frame);
  const bridge = new AppBridge(client, { name: 'Test page', version: '1.0.0' }, { openLinks: {}, serverTools: {}, message: { text: {} }, updateModelContext: { text: {} } }, { hostContext: { theme, displayMode: 'inline', platform: 'web' } });
  bridge.onsizechange = ({ height }) => { if (height) frame.style.height = `${height + 2}px`; };
  bridge.onmessage = async ({ content }) => { add('me', content.map(c => c.text).join('\n')); return {}; };
  bridge.onupdatemodelcontext = async ({ content }) => { add('note', `The AI was told: ${content.map(c => c.text).join(' ')}`); return {}; };
  bridge.onopenlink = async ({ url }) => { if (/^https:/.test(url)) window.open(url, '_blank', 'noopener'); return {}; };
  bridge.oninitialized = () => { bridge.sendToolInput({ arguments: args }); bridge.sendToolResult(result); };
  await bridge.connect(new PostMessageTransport(frame.contentWindow, frame.contentWindow));
  frame.srcdoc = page.contents[0].text;
  bridges.push(bridge);
}
const start = (name, args) => open(name, args).catch(e => add('note', `Something went wrong: ${e.message}`));
document.getElementById('menu').onclick = () => start('open_creator_studio', {});
document.getElementById('song').onclick = () => start('show_song', {
  title: 'Sample Light', music_ai: 'Suno', plan: 'Free', settings: 'v6-mini, Custom', tip: 'Make two or three takes and keep the best.',
  style: 'Euphoric hardstyle, 152 BPM, 4/4, clear female lead singing on the beat, bright synth lead, hard pitched kicks, vocal-forward mix',
  lyrics: '[Intro]\n\n[Verse 1]\nCity lights are fading low\nI can feel the morning glow\nEvery step is bringing me\nCloser to the open sea\n\n[Drop]\n\n[Chorus]\nHold the light, hold it high\nWe are more than one goodbye\n\n[Outro]\n\n[End]' });
document.getElementById('result').onclick = () => start('show_result', { task: 'talk.check', title: 'Your message', notes: ['Change a little.', '"Whatever" may sound angry.', 'You mean: both ideas are fine.'], parts: [{ label: 'Send this', text: 'I like both ideas. You pick!' }] });
document.getElementById('question').onclick = () => start('ask_user', { question: 'How did you mean it?', answers: ['As a joke', 'As a real question', 'I was upset'] });
document.getElementById('theme').onclick = () => { theme = theme === 'dark' ? 'light' : 'dark'; document.body.className = theme; bridges.forEach(b => b.setHostContext({ theme, displayMode: 'inline', platform: 'web' })); };
start('open_creator_studio', {});
