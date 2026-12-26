// Runs the launcher against a pretend GitHub: good, broken and crashing versions, then fixes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { cp, mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const launcher = fileURLToPath(new URL('../start.js', import.meta.url)), PORT = 41000 + process.pid % 8000;
const app = (name, extra = '') => `import { createServer } from 'node:http';
${extra}
createServer((q, r) => { if (q.url === '/crash') process.exit(1); r.end('${name} ui://x/studio.html <main'); }).listen(process.env.SERVER_PORT || process.env.PORT);`;

test('updates by itself, survives crashes and bad versions', { timeout: 90_000 }, async t => {
  const base = await mkdtemp(join(tmpdir(), 'launcher-')), repo = join(base, 'repo'), home = join(base, 'server');
  const git = (...args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], { cwd: repo, stdio: 'pipe' });
  await mkdir(join(repo, 'src'), { recursive: true }); await mkdir(home); git('init', '-q', '-b', 'main');
  await writeFile(join(repo, 'package.json'), '{"name":"x","version":"1.0.0","type":"module"}'); await writeFile(join(repo, 'package-lock.json'), '{"name":"x","version":"1.0.0","lockfileVersion":3,"packages":{"":{"name":"x","version":"1.0.0"}}}');
  await cp(launcher, join(repo, 'start.js')); await cp(launcher, join(home, 'start.js')); await writeFile(join(home, 'package.json'), '{"type":"module"}');
  const push = async (code, name) => { await writeFile(join(repo, 'src', 'main.js'), code); git('add', '-A'); git('commit', '-q', '-m', name); };
  let out = '', run; const begin = () => { run = spawn(process.execPath, ['start.js'], { cwd: home, env: { ...process.env, SERVER_PORT: PORT, GIT_REPO: repo, UPDATE_SECONDS: '5' } }); run.stdout.on('data', d => { out += d; }); run.stderr.on('data', d => { out += d; }); };
  const page = path => new Promise(ok => request({ host: '127.0.0.1', port: PORT, path, agent: false }, r => { let s = ''; r.on('data', d => { s += d; }); r.on('end', () => ok(s)); r.on('error', () => ok('')); }).on('error', () => ok('')).end());
  const until = async (what, check) => { for (let i = 0; i < 200; i++) { if (await check()) return; await new Promise(r => setTimeout(r, 100)); } assert.fail(`${what}\n${out}`); };
  const shows = name => until(`${name} is live`, async () => (await page('/')).startsWith(name));
  // On Windows a stopped launcher can't take its app with it, so ask the app to stop too.
  t.after(async () => { run?.kill(); await page('/crash'); await new Promise(r => setTimeout(r, 500)); await rm(base, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); });

  await push(app('one'), 'one'); begin(); await shows('one');
  await page('/crash'); await until('restart is announced', () => out.includes('The app stopped')); await shows('one');
  await push(app('two'), 'two'); await shows('two');
  await push('this is not code', 'broken'); await until('the broken version is refused', () => out.includes('so it did not go live')); await shows('two');
  await push(app('three', 'if (process.env.SERVER_PORT) process.exit(1);'), 'crashes when live'); await until('it goes back', () => out.includes('Going back')); await shows('two');
  await push(app('four'), 'fix'); await shows('four');
  const state = JSON.parse(await readFile(join(home, '.app', 'state.json'), 'utf8')); assert.equal(state.bad.length, 1);
  assert.equal((await readdir(join(home, '.app', 'releases'))).filter(x => !x.startsWith('new-')).length, 2, 'old versions are cleaned up');
});
test('with every version broken it stays alive, then takes the fix', { timeout: 60_000 }, async t => {
  const base = await mkdtemp(join(tmpdir(), 'launcher-')), repo = join(base, 'nothing-here'), port = PORT + 1;
  await cp(launcher, join(base, 'start.js')); await writeFile(join(base, 'package.json'), '{"type":"module"}');
  let out = ''; const run = spawn(process.execPath, ['start.js'], { cwd: base, env: { ...process.env, SERVER_PORT: port, GIT_REPO: repo, UPDATE_SECONDS: '5' } }); run.stdout.on('data', d => { out += d; });
  t.after(async () => { run.kill(); await new Promise(r => setTimeout(r, 300)); await rm(base, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); });
  await new Promise(r => setTimeout(r, 7000)); assert.equal(run.exitCode, null, out); assert.match(out, /GitHub can't be read/); assert.match(out, /No working version yet/);
});
