// Packs each screen into one HTML file, because MCP apps load a screen as a single page.
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { fill } from '../site/render.js';

const root = new URL('../', import.meta.url), path = p => fileURLToPath(new URL(p, root));
// In the screen, the writing rules are part of the code, because it has no files to read.
const knowledge = { name: 'knowledge', setup(b) { b.onLoad({ filter: /[\\/]src[\\/]knowledge\.js$/ }, async () => { const { TEXT } = await import('../src/knowledge.js'); return { contents: `export const TEXT = ${JSON.stringify(TEXT)}`, loader: 'js' }; }); } };
await mkdir(path('dist'), { recursive: true });
await Promise.all([['ui/studio', 'studio'], ['preview/preview', 'preview'], ['site/home', 'home']].map(async ([source, name]) => {
  const [html, css, js] = await Promise.all([
    readFile(path(`${source}.html`), 'utf8'), readFile(path(`${source}.css`), 'utf8'),
    build({ entryPoints: [path(`${source}.js`)], bundle: true, minify: true, format: 'iife', target: 'es2022', write: false, logLevel: 'error', plugins: [knowledge] }),
  ]);
  const code = js.outputFiles[0].text.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
  let page = fill(html).replace('/*CSS*/', () => css).replace('/*JS*/', () => code);
  if (name === 'studio') {
    const id = createHash('sha256').update(page).digest('hex').slice(0, 12); page = page.replaceAll('__BUILD__', id);
    await writeFile(path('dist/build.json'), JSON.stringify({ build: id }));
    // The offline copy is the same screen as a file you can open without any server.
    await writeFile(path('dist/offline.html'), page.replace('<html lang="en">', '<html lang="en" data-offline>'));
  }
  await writeFile(path(`dist/${name}.html`), page);
}));
