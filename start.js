// Keeps Creator Studio running and up to date. Use this on Pterodactyl:  node start.js
//  - Checks GitHub about once a minute. A new version is installed and tried on the side before it goes live.
//  - Restarts the app when it crashes or stops answering, and goes back a version if the new one keeps crashing.
//  - Uses no packages, and runs apart from the app, so it can still fetch a fix while the app is broken.
import { execFile, spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { createServer, request } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url)), HOME = join(ROOT, '.app'), RELEASES = join(HOME, 'releases'), STATE = join(HOME, 'state.json');
for (const k of ['PUBLIC_HOST', 'GIT_REPO', 'GIT_BRANCH', 'UPDATE_SECONDS']) if (!process.env[k]) delete process.env[k]; // A panel can pass empty values.
try { process.loadEnvFile(join(ROOT, '.env')); } catch (e) { if (e.code !== 'ENOENT') console.error('.env could not be read:', e.message); }
const REPO = process.env.GIT_REPO || 'https://github.com/NekoSuneProjects/creator-studio-mcp.git', BRANCH = process.env.GIT_BRANCH || 'main';
const EVERY = Math.max(5, Number(process.env.UPDATE_SECONDS) || 60) * 1000, UPDATES = process.env.AUTO_UPDATE !== '0';
const PORT = Number(process.env.SERVER_PORT || process.env.PORT || 3001);
const WAITS = [1, 2, 5, 10, 30, 60], CRASHES = 3, CRASH_WINDOW = 5 * 60_000;

const log = text => console.log(`[updater] ${text}`), short = sha => sha.slice(0, 7), nap = ms => new Promise(r => setTimeout(r, ms));
let said = ''; const once = text => { if (text !== said) log(said = text); };
const run = (file, args, options = {}) => new Promise((ok, fail) => execFile(file, args, { timeout: 120_000, maxBuffer: 1e7, windowsHide: true, ...options, env: { ...process.env, GIT_TERMINAL_PROMPT: '0', ...options.env } },
  (error, out, err) => error ? fail(new Error((err || out || error.message).trim().split('\n').slice(-4).join(' | '))) : ok(out.trim())));

// current: the version that runs. previous: the one before it. bad: versions that kept crashing.
let state = { current: null, previous: null, bad: [] };
const save = async () => { await mkdir(HOME, { recursive: true }); await writeFile(`${STATE}.tmp`, JSON.stringify(state)); await rename(`${STATE}.tmp`, STATE); };
const isSha = x => /^[0-9a-f]{40,64}$/.test(x || ''), folderOf = sha => sha ? join(RELEASES, sha) : ROOT;
const usable = folder => existsSync(join(folder, 'src', 'main.js'));
const install = folder => run('npm ci --no-audit --no-fund', [], { cwd: folder, shell: true, timeout: 300_000 });

// ---- Is a copy of the app answering properly? ----
const ask = (port, path, body) => new Promise((ok, fail) => {
  const r = request({ host: '127.0.0.1', port, path, method: body ? 'POST' : 'GET', timeout: 8000, headers: { Host: 'localhost', ...(body && { 'content-type': 'application/json', accept: 'application/json, text/event-stream' }) } }, x => {
    let text = ''; x.setEncoding('utf8'); x.on('data', d => { text += d; }); x.on('error', fail); x.on('end', () => x.statusCode === 200 ? ok(text) : fail(new Error(`${path} answered ${x.statusCode}`))); });
  r.on('timeout', () => r.destroy(new Error(`${path} did not answer`))); r.on('error', fail); r.end(body && JSON.stringify(body));
});
async function fullCheck(port) {
  await Promise.all([ask(port, '/'), ask(port, '/try')]);
  const uri = (await ask(port, '/mcp', { jsonrpc: '2.0', id: 1, method: 'tools/list' })).match(/ui:\/\/[^"\\]+/)?.[0];
  if (!uri) throw new Error('the tools are missing');
  if (!(await ask(port, '/mcp', { jsonrpc: '2.0', id: 2, method: 'resources/read', params: { uri } })).includes('<main')) throw new Error('the menu is missing');
}
const freePort = () => new Promise((ok, fail) => { const s = createServer().once('error', fail).listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => ok(port)); }); });

/** Start a copy on a spare port, with an empty settings folder, and see if it works. */
async function tryOut(folder) {
  const port = await freePort(), home = join(tmpdir(), `studio-try-${process.pid}-${port}`), { SERVER_PORT, ...env } = process.env;
  await run(process.execPath, ['--check', join(folder, 'start.js')]);
  const child = spawn(process.execPath, ['src/main.js'], { cwd: folder, env: { ...env, PORT: String(port), HOST: '127.0.0.1', CREATOR_STUDIO_HOME: home }, stdio: ['ignore', 'ignore', 'pipe'] });
  let errors = '', ended = false; child.stderr.on('data', d => { errors = (errors + d).slice(-600); }); const gone = new Promise(r => { child.once('exit', r); child.once('error', r); }); gone.then(() => { ended = true; });
  try {
    let problem;
    for (let i = 0; i < 40 && !ended; i++) { try { await fullCheck(port); await nap(1500); if (!ended) return; } catch (e) { problem = e; } await nap(500); }
    throw new Error(errors.trim().split('\n').filter(Boolean).slice(0, 5).join(' | ') || problem?.message || 'it stopped by itself');
  } finally { child.kill(); if (await Promise.race([gone, nap(5000).then(() => 'slow')]) === 'slow') { child.kill('SIGKILL'); await Promise.race([gone, nap(3000)]); } await rm(home, { recursive: true, force: true }).catch(() => {}); }
}

// ---- The live app ----
let child, stopping = false, switching = false, crashes = [], timer;
function start() {
  clearTimeout(timer);
  const folder = folderOf(state.current);
  if (!usable(folder)) { log('No working version yet. Waiting for one on GitHub.'); return; }
  const me = child = spawn(process.execPath, ['src/main.js'], { cwd: folder, stdio: ['ignore', 'inherit', 'inherit', 'ipc'], env: { ...process.env, CREATOR_STUDIO_HOME: process.env.CREATOR_STUDIO_HOME || join(ROOT, '.creator-studio') } });
  let done = false; const ended = why => { if (done) return; done = true; if (child === me) { child = undefined; if (!stopping && !switching) crashed(why).catch(e => log(e.message)); } };
  me.on('message', x => { if (x === 'check') wake?.(); });
  me.on('error', e => ended(e.message)); me.on('exit', (code, signal) => ended(signal || `code ${code}`));
}
async function stop() {
  const old = child; if (!old) return;
  const gone = new Promise(r => old.once('exit', r)); old.kill();
  if (await Promise.race([gone, nap(5000).then(() => 'slow')]) === 'slow') { old.kill('SIGKILL'); await Promise.race([gone, nap(3000)]); }
}
async function crashed(why) {
  const now = Date.now(); crashes = [...crashes.filter(t => now - t < CRASH_WINDOW), now];
  if (crashes.length >= CRASHES && state.previous && usable(folderOf(state.previous))) {
    log(`Version ${short(state.current)} keeps crashing (${why}). Going back to ${short(state.previous)}. Push a fix and it updates by itself.`);
    state = { current: state.previous, previous: null, bad: [...state.bad, state.current].slice(-20) }; crashes = []; await save(); start(); return;
  }
  const wait = WAITS[Math.min(crashes.length, WAITS.length) - 1];
  log(`The app stopped (${why}). Starting it again in ${wait} s. Still checking GitHub for a fix.`); timer = setTimeout(start, wait * 1000);
}
// An app can hang without crashing, so ask it now and then.
let silent = 0;
async function watch() {
  const me = child;
  if (me && !switching) { try { await ask(PORT, '/'); silent = 0; } catch { if (child === me && ++silent >= 3) { silent = 0; log('The app stopped answering. Restarting it.'); me.kill('SIGKILL'); } } }
}

// ---- Updates ----
const tries = {};
// The app asks for a check when someone opens the menu. Never more often than every 15 seconds.
let wake, checked = 0;
const pause = () => new Promise(r => { const t = setTimeout(done, EVERY); function done() { clearTimeout(t); wake = undefined; r(); } wake = () => { if (Date.now() - checked > 15_000) done(); }; });
async function update() {
  let sha; checked = Date.now();
  try { sha = (await run('git', ['ls-remote', '--', REPO, `refs/heads/${BRANCH}`])).split(/\s/)[0]; } catch (e) { once(`GitHub can't be read right now, so the app stays as it is. ${e.message}`); return; }
  if (!isSha(sha)) { once(`There is no "${BRANCH}" branch on GitHub.`); return; }
  if (sha === state.current) { once('Up to date.'); return; }
  if (state.bad.includes(sha) || tries[sha] >= 3) return;
  tries[sha] = (tries[sha] || 0) + 1; log(`New version ${short(sha)} found. Trying it on the side first.`);
  const temp = join(RELEASES, `new-${process.pid}`), folder = folderOf(sha);
  try {
    await rm(temp, { recursive: true, force: true }); await mkdir(RELEASES, { recursive: true });
    await run('git', ['clone', '--quiet', '--depth', '1', '--branch', BRANCH, '--', REPO, temp]);
    if (await run('git', ['rev-parse', 'HEAD'], { cwd: temp }) !== sha) { log('Something newer was pushed. Checking again soon.'); tries[sha] = 0; return; }
    await install(temp); await tryOut(temp);
    await rm(folder, { recursive: true, force: true }); await rename(temp, folder);
  } catch (e) { log(`Version ${short(sha)} does not work, so it did not go live. ${e.message}${tries[sha] >= 3 ? ' Push a fix and it tries again.' : ''}`); return; }
  finally { await rm(temp, { recursive: true, force: true }).catch(() => {}); }
  if (stopping) return;
  switching = true;
  try { clearTimeout(timer); await stop(); state = { ...state, previous: state.current, current: sha }; crashes = []; silent = 0; await save(); } finally { switching = false; start(); }
  said = ''; log(`Now running version ${short(sha)}.`);
  const news = (await readFile(join(folder, 'CHANGELOG.md'), 'utf8').catch(() => '')).split(/^## /m)[1];
  if (news) log(`What's new in ${news.trim()}`);
  // This launcher stays as it is, so a bad push can never break the part that fetches fixes.
  if (await readFile(join(folder, 'start.js'), 'utf8').catch(() => '') !== await readFile(join(ROOT, 'start.js'), 'utf8')) log('This version has a different start.js. To use it, copy it over the old one and restart.');
  const keep = [state.current, state.previous];
  for (const name of await readdir(RELEASES)) if (isSha(name) && !keep.includes(name)) await rm(join(RELEASES, name), { recursive: true, force: true }).catch(() => {});
}

// Nothing that goes wrong here may stop the launcher.
process.on('uncaughtException', e => log(`Problem: ${e.message}`)); process.on('unhandledRejection', e => log(`Problem: ${e?.message || e}`));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, async () => { if (stopping) process.exit(1); stopping = true; clearTimeout(timer); await stop(); process.exit(0); });

try { const old = JSON.parse(await readFile(STATE, 'utf8')); state = { current: isSha(old.current) ? old.current : null, previous: isSha(old.previous) ? old.previous : null, bad: (old.bad || []).filter(isSha) }; } catch {}
if (!usable(folderOf(state.current))) state.current = state.previous && usable(folderOf(state.previous)) ? state.previous : null;
if (state.current) start();
else {
  if (UPDATES) await update();
  // Nothing from GitHub yet, so use the files that were uploaded.
  if (!state.current && usable(ROOT)) { try { if (!existsSync(join(ROOT, 'node_modules')) || !existsSync(join(ROOT, 'dist', 'studio.html'))) { log('Installing the uploaded files.'); await install(ROOT); } } catch (e) { log(`Install failed. ${e.message}`); } }
  if (!child) start();
}
setInterval(() => watch().catch(() => {}), 20_000);
while (UPDATES && !stopping) { await pause(); if (!stopping) await update().catch(e => log(`Update problem: ${e.message}`)); }
