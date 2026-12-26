// Reads CHANGELOG.md, to tell people what changed.
import { TEXT } from './knowledge.js';
export const CHANGES = TEXT.changes.split(/^## /m).slice(1).flatMap(part => { const [version, ...lines] = part.split('\n'); return lines.filter(l => l.startsWith('- ')).map(l => ({ version: version.trim(), text: l.slice(2).trim() })); });
