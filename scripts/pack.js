// npm run pack     makes creator-studio.tar.gz to upload to a host. Your saved settings are never in it.
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const files = ['start.js', 'package.json', 'package-lock.json', 'README.md', 'CHANGELOG.md', 'LICENSE', 'src', 'ui', 'site', 'preview', 'scripts', 'knowledge', 'deploy', 'dist', '.env'].filter(f => existsSync(fileURLToPath(new URL(`../${f}`, import.meta.url))));
execFileSync('tar', ['-czf', 'creator-studio.tar.gz', ...files], { cwd: fileURLToPath(new URL('..', import.meta.url)), stdio: 'inherit' });
console.log(`Made creator-studio.tar.gz${files.includes('.env') ? ', with your .env file in it' : ''}.`);
