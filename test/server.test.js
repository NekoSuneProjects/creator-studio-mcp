import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { request } from 'node:http';
import { fileURLToPath } from 'node:url';
import { TOOLS } from '../site/guides.js';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';

const main = fileURLToPath(new URL('../src/main.js', import.meta.url)), PORT = 20000 + process.pid % 20000;

async function tryEverything(transport, saves) {
  const client = new Client({ name: 'test', version: '1.0.0' });
  await client.connect(transport);
  try {
    const { tools } = await client.listTools(), call = (name, args = {}) => client.callTool({ name, arguments: args });
    assert.deepEqual(tools.map(t => t.name).sort(), ['ask_user', 'check_for_updates', 'find_vrchat_assets', 'get_latest_screen', 'get_music_options', 'get_song_rules', 'get_studio_options', 'get_studio_rules', 'open_creator_studio', 'read_vrchat_docs', 'show_result', 'show_song', ...(saves ? ['save_settings'] : [])].sort());
    assert.ok(tools.every(t => t.annotations.readOnlyHint || t.name === 'save_settings'));
    const uri = tools.find(t => t.name === 'open_creator_studio')._meta.ui.resourceUri;
    const [page] = (await client.readResource({ uri })).contents;
    const [older] = (await client.readResource({ uri: 'ui://creator-studio/an-old-one/studio.html' })).contents; assert.equal(older.text, page.text, 'an old address gives the newest menus');
    const check = (await call('check_for_updates')).structuredContent; assert.ok(uri.includes(check.build)); assert.ok(page.text.includes(check.build)); assert.equal((await call('get_latest_screen')).structuredContent.html, page.text);
    assert.equal(page.mimeType, 'text/html;profile=mcp-app'); assert.ok(page.text.includes('<main') && !/<script[^>]+src=/.test(page.text));
    const menu = await call('open_creator_studio');
    assert.equal(menu.structuredContent.view, 'studio'); assert.match(menu.content[0].text, /Music Studio[\s\S]*Communication Studio/);
    assert.match((await call('open_creator_studio', { task: 'music.create' })).content[0].text, /Create a new song[\s\S]*Style:/);
    assert.match((await call('open_creator_studio', { studio: 'youtube' })).content[0].text, /YouTube Shorts[\s\S]*Analytics help/);
    assert.match((await call('get_studio_rules', { task: 'talk.repair' })).content[0].text, /### talk\.repair/);
    assert.match((await call('find_vrchat_assets', { words: 'video player', github: false })).content[0].text, /ProTV[\s\S]*Packages\/dev\.architech\.protv/);
    assert.match((await call('read_vrchat_docs', { words: 'udon product purchase' })).content[0].text, /economy\/sdk\/udon-documentation/);
    assert.match((await call('get_studio_options', { task: 'twitch.title', choices: { kind: 'VRChat' } })).content[0].text, /FullBodyTracking/);
    assert.equal((await call('ask_user', { question: 'A joke?', answers: ['Yes', 'No'] })).structuredContent.view, 'question');
    assert.equal((await call('show_result', { task: 'twitch.title', title: 'T', parts: [{ label: 'Tags', text: 'Two words', kind: 'twitch_tags' }] })).structuredContent.problems.length, 1);
    assert.match((await call('get_song_rules', { style: 'Frenchcore', plan: 'Free' })).content[0].text, /### Frenchcore/);
    assert.equal((await call('get_music_options', { music_ai: 'Constants', plan: 'Plus' })).structuredContent.chosen['Music AI'], 'Constants (Plus)');
    assert.ok((await call('show_song', { title: 'T', style: 'no rap', music_ai: 'Suno' })).structuredContent.problems.length);
    assert.equal(menu.structuredContent.keeps, saves ? true : undefined);
    if (saves) {
      const settings = { music: { artist: 'Tester', done: true } }; await call('save_settings', { settings });
      assert.deepEqual((await call('open_creator_studio')).structuredContent.settings, settings);
      const wrong = await call('save_settings', { settings: { other: {} } }).catch(() => ({ isError: true })); assert.ok(wrong.isError);
    }
    const bad = await call('show_song', { title: 'T' }).catch(() => ({ isError: true })); assert.ok(bad.isError);
  } finally { await client.close(); }
}
test('works over stdio (Claude Desktop), and saves settings on this computer', async t => {
  const home = await mkdtemp(join(tmpdir(), 'studio-')); t.after(() => rm(home, { recursive: true, force: true }));
  await tryEverything(new StdioClientTransport({ command: process.execPath, args: [main, '--stdio'], env: { ...process.env, CREATOR_STUDIO_HOME: home } }), true);
});
test('works over HTTP (ChatGPT, claude.ai) and refuses unknown hosts', async t => {
  const home = await mkdtemp(join(tmpdir(), 'studio-')); t.after(() => rm(home, { recursive: true, force: true }));
  const web = spawn(process.execPath, [main], { env: { ...process.env, CREATOR_STUDIO_HOME: home, PORT, PUBLIC_HOST: 'music.example' } });
  t.after(() => web.kill());
  await new Promise((ok, fail) => { web.stdout.once('data', ok); web.stderr.once('data', d => fail(new Error(d))); });
  await tryEverything(new StreamableHTTPClientTransport(new URL(`http://localhost:${PORT}/mcp`)));
  assert.equal((await fetch(`http://localhost:${PORT}/mcp/anything`, { method: 'POST' })).status, 404);
  assert.deepEqual(await readdir(home), [], 'the web server saves nothing');
  const status = Host => new Promise((ok, fail) => request({ port: PORT, host: '127.0.0.1', path: '/', headers: { Host } }, r => { r.resume(); ok(r.statusCode); }).on('error', fail).end());
  const pages = await Promise.all(['/', '/try'].map(async p => (await fetch(`http://localhost:${PORT}${p}`)).text()));
  assert.match(pages[0], /Creator menus/); assert.match(pages[0], /Hermes Agent/); assert.doesNotMatch(pages[0], /<!--[A-Z]+-->|\/\*(CSS|JS)\*\//); assert.match(pages[1], /Test page/);
  const listed = new Set(TOOLS.map(([name]) => name)), real = new Client({ name: 'x', version: '1.0.0' }); await real.connect(new StreamableHTTPClientTransport(new URL(`http://localhost:${PORT}/mcp`)));
  assert.deepEqual(new Set((await real.listTools()).tools.filter(x => x._meta?.ui?.visibility?.join() !== 'app').map(x => x.name)), listed); await real.close();
  assert.equal(await status('evil.example'), 403); assert.equal(await status('music.example'), 200);
});
test('online it is public: no key, any website may connect', async t => {
  const port = PORT + 1, web = spawn(process.execPath, [main], { env: { ...process.env, SERVER_PORT: port, PUBLIC_HOST: 'https://music.example/' } });
  t.after(() => web.kill());
  await new Promise((ok, fail) => { web.stdout.once('data', ok); web.stderr.once('data', d => fail(new Error(d))); });
  const ask = (method, headers, body) => new Promise((ok, fail) => request({ port, host: '127.0.0.1', path: '/mcp', method, headers: { Host: 'music.example', Origin: 'https://some-ai.example', ...headers } }, r => { let s = ''; r.on('data', d => { s += d; }); r.on('end', () => ok({ code: r.statusCode, headers: r.headers, s })); }).on('error', fail).end(body));
  assert.equal((await ask('OPTIONS')).code, 204);
  const list = await ask('POST', { 'content-type': 'application/json', accept: 'application/json, text/event-stream' }, JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }));
  assert.equal(list.code, 200); assert.equal(list.headers['access-control-allow-origin'], '*'); assert.match(list.s, /open_creator_studio/); assert.doesNotMatch(list.s, /save_settings/);
});
