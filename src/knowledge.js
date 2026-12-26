// The writing rules as text. The build puts the same text inside the screen, so it also works offline.
import { readFileSync } from 'node:fs';
const read = name => readFileSync(new URL(`../knowledge/${name}`, import.meta.url), 'utf8').replace(/\r/g, '');
export const TEXT = { skill: read('SKILL.md'), models: read('suno-models.md'), sites: read('music-platforms.md'), studios: read('studios.md'), version: read('VERSION'), changes: read('../CHANGELOG.md') };
