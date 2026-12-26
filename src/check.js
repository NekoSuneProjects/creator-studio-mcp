// Looks for mistakes that make a music AI sing badly or reject the text.
import { humanProblems } from './human.js';
import { settle, providerOf, hasExcludeBox, siteName, OTHER } from './options.js';

const SECTION = /^\[(intro|verse|pre|post|chorus|hook|bridge|break|build|drop|fake|final|instrumental|solo|outro|end)/i;
const LYRIC_LIMITS = { Suno: 5000, MiniMax: 3500, Constants: 5000 };

export function checkSong(song) {
  const s = settle({ music_ai: song.music_ai, plan: song.plan }), suno = s.music_ai === 'Suno', out = [];
  const style = song.style || '', lyrics = (song.lyrics || '').trim();
  if (/\bno \w+/i.test(style)) out.push('The style has a "no X" phrase. Say what you do want instead.');
  if (song.exclude && s.music_ai !== OTHER && !hasExcludeBox(s) && s.plan === 'Free' && suno) out.push('Suno Free has no exclude box. Put it in the style as what you do want.');
  for (const name of ['title', 'style', 'exclude', 'lyrics', 'tip']) out.push(...humanProblems(song[name], { emoji: name === 'lyrics' }).map(p => `${name[0].toUpperCase()}${name.slice(1)}: ${p}`));
  const settings = song.settings || '';
  if (/max mode|weirdness|style influence|personali[sz]e|persona\b/i.test(settings)) {
    if (!suno) out.push(`The settings mention options that only Suno has, not ${siteName(s)}.`);
    else if (s.plan === 'Free') out.push('The settings mention options that Suno Free doesn\'t have.');
  }
  if (suno && s.plan === 'Free' && /v6\.1/i.test(settings)) out.push('Suno Free uses v6-mini, not v6.1.');
  if (!lyrics) return out;
  if (providerOf(s).group === 'Instrumental only') out.push(`${siteName(s)} can't sing lyrics.`);
  const limit = LYRIC_LIMITS[s.music_ai];
  if (limit && lyrics.length > limit) out.push(`The lyrics have ${lyrics.length} characters. ${s.music_ai} allows ${limit}.`);
  const ends = /\[end\]$/i.test(lyrics);
  if (suno && !ends) out.push('The lyrics should finish with [End].');
  if (!suno && ends) out.push('Remove [End]. Only Suno needs it, and others may sing it.');
  let section = '';
  lyrics.split('\n').forEach((raw, i) => {
    const line = raw.trim();
    if (line.startsWith('[')) { if (SECTION.test(line)) section = line.replace(/[[\]]/g, '').split(':')[0].trim().toLowerCase(); return; }
    if (!line) return;
    if (/\d/.test(line)) out.push(`Lyrics line ${i + 1} has a digit. Write it as a word.`);
    if (/\p{Extended_Pictographic}/u.test(line)) out.push(`Lyrics line ${i + 1} has an emoji.`);
    if (/\(\s*x\s*\d|\bx\d\b/i.test(line)) out.push(`Lyrics line ${i + 1} has a repeat mark. Write the line out again.`);
    if (section === 'intro' || section === 'instrumental') out.push(`Lyrics line ${i + 1} has words under [${section}]. Leave that part empty.`);
  });
  return [...new Set(out)];
}
