// Makes the list of VRChat creator pages that read_vrchat_docs can find. Only names and headings are kept here, not the pages.
// Use: git clone --depth 1 https://github.com/vrchat-community/creator-docs, then: node scripts/vrchat-pages.js <that folder>
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
const root = join(process.argv[2], 'Docs/docs'), clean = x => x.replace(/<[^>]+>|[*_`]|\{#.*?\}/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').trim();
const pages = readdirSync(root, { recursive: true, withFileTypes: true }).filter(f => f.isFile() && /^[^_].*\.mdx?$/.test(f.name)).map(f => {
  const file = relative(root, join(f.parentPath ?? f.path, f.name)).replaceAll('\\', '/'), text = readFileSync(join(root, file), 'utf8').replace(/\r/g, ''), [, front = '', body = text] = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/) || [];
  const meta = k => clean((front.match(new RegExp(`^\\s*${k}:\\s*["']?(.*?)["']?\\s*$`, 'm')) || [])[1] || ''), plain = body.replace(/```[\s\S]*?```/g, '');
  const about = meta('description') || clean((plain.split('\n').find(l => /^[A-Z].{30,}/.test(l)) || ''));
  return [file, meta('title') || clean((plain.match(/^# (.+)$/m) || [])[1] || f.name.replace(/\.mdx?$/, '')), about.length > 110 ? `${about.slice(0, 110).replace(/\s\S*$/, '')}...` : about, [...plain.matchAll(/^#{2,3} (.+)$/gm)].map(m => clean(m[1])).join('; ').slice(0, 260)];
}).sort((a, b) => a[0] < b[0] ? -1 : 1);
writeFileSync(new URL('../knowledge/vrchat-pages.json', import.meta.url), `[\n${pages.map(p => JSON.stringify(p)).join(',\n')}\n]\n`);
console.log(`${pages.length} pages`);
