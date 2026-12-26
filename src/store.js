// Keeps settings in one file on the user's own computer.
// Only used when an app starts the server itself (--stdio), such as Claude Desktop. The public web server saves nothing.
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';

export function ownStore(folder = process.env.CREATOR_STUDIO_HOME || join(homedir(), '.creator-studio')) {
  const file = join(folder, 'settings.json');
  return {
    async load() { try { const x = JSON.parse(await readFile(file, 'utf8')); return x && typeof x === 'object' && !Array.isArray(x) ? x : {}; } catch { return {}; } },
    // Rename last, so a crash can't leave half a file.
    async save(settings) { await mkdir(folder, { recursive: true }); const temp = `${file}.${randomUUID()}.tmp`; await writeFile(temp, JSON.stringify(settings, null, 2)); await rename(temp, file); },
  };
}
