import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { aboutMe, buildTaskRequest, checkResult, fieldsAsText, getTaskForm, itemsOf, SETTINGS, setSetting, settingsForm, startValues, STUDIO_KEYS, STUDIOS, taskOf } from '../src/studios.js';
import { getStudioRules } from '../src/studio-rules.js';
import { checkSong } from '../src/check.js';
import { TASKS } from '../src/options.js';

const field = (k, s, id) => getTaskForm(k, s).fields.find(f => f.id === id), one = (kind, text, task = 'youtube.upload') => checkResult({ task, parts: [{ label: 'P', text, kind }] });

test('every choice in every form works and is clean', () => {
  for (const key of STUDIO_KEYS) {
    const seen = new Set(), queue = [{}];
    while (queue.length) {
      const s = queue.pop(), form = getTaskForm(key, s), all = JSON.stringify([form.fields, buildTaskRequest(key, s), fieldsAsText(form.fields)]);
      assert.doesNotMatch(all, /undefined|\[object|NaN|\u2014|\p{Extended_Pictographic}/u, `${key} ${JSON.stringify(s)}`);
      assert.equal(new Set(form.fields.map(f => f.id)).size, form.fields.length, `${key} has the same field twice`);
      assert.ok(form.ready || form.missing);
      for (const f of form.fields) for (const o of f.options || Object.values(f.groups || {}).flat()) {
        const id = `${f.id}:${o}`; if (seen.has(id)) continue; seen.add(id);
        const next = { ...form.state, [f.id]: f.type === 'multi' ? [o] : o }; assert.deepEqual(field(key, next, f.id).value, next[f.id]); queue.push(next);
      }
    }
    assert.ok(getStudioRules(key).length > 900, key);
  }
});
test('every card opens something, and every task with its own rules exists', () => {
  for (const id of Object.keys(STUDIOS)) for (const k of itemsOf(id)) assert.ok(taskOf(k) || TASKS[k.split('.')[1]], k);
  for (const [, k] of readFileSync(new URL('../knowledge/studios.md', import.meta.url), 'utf8').matchAll(/^### (\S+)/gm)) assert.ok(taskOf(k), k);
});
test('choices change other choices', () => {
  assert.ok(field('twitch.title', { kind: 'VRChat' }, 'tags').options.includes('FullBodyTracking')); assert.ok(!field('twitch.title', { kind: 'Music' }, 'tags').options.includes('FullBodyTracking'));
  assert.deepEqual(field('twitch.title', { kind: 'Music', tags: ['VR', 'DJ'] }, 'tags').value, ['DJ']);
  assert.match(field('video.music', { minutes: 2, clip: '10' }, 'count').value, /12 clips/);
  assert.ok(field('youtube.upload', {}, 'lyrics')); assert.ok(!field('youtube.upload', { kind: 'Gaming' }, 'lyrics')); assert.ok(field('youtube.upload', { kind: 'Gaming' }, 'game'));
  assert.ok(field('notify.song', { places: ['Discord', 'X'] }, 'ping')); assert.match(field('notify.song', { places: ['X'] }, 'room').value, /280/); assert.ok(!field('notify.song', { places: ['X'] }, 'ping'));
  assert.ok(field('talk.understand', { source: 'A screenshot' }, 'shot')); assert.ok(!field('talk.understand', { source: 'A screenshot' }, 'theirs'));
});
test('the button waits for what is needed', () => {
  assert.equal(getTaskForm('talk.say', {}).ready, false); assert.equal(getTaskForm('talk.say', { mine: 'hi' }).ready, true);
  assert.equal(getTaskForm('notify.song', { idea: 'x' }).missing, 'Pick where you will post it.');
});
test('wording help asks first, unless told not to', () => {
  assert.match(buildTaskRequest('talk.say', { mine: 'x' }), /ask_user, one small question/); assert.doesNotMatch(buildTaskRequest('talk.say', { mine: 'x', ask: 'Just write it' }), /ask_user/);
});
test('grammar studio', () => {
  assert.ok(!itemsOf('talk').includes('grammar.fix')); assert.equal(itemsOf('grammar')[0], 'grammar.fix'); assert.match(field('grammar.fix', { kind: 'Song lyrics' }, 'kind').hint, /rhymes/); assert.ok(field('grammar.language', { to: 'Another one' }, 'other'));
  assert.equal(checkResult({ task: 'grammar.fix', notes: ['word '.repeat(16)] }).length, 1);
});
test('settings reach the message', () => {
  assert.equal(aboutMe({}), ''); assert.match(aboutMe({ general: { answers: 'Short lines' }, music: { artist: 'Tester' } }, 'youtube'), /Tester[\s\S]*short lines/);
  assert.equal(settingsForm('general', { general: { size: 'Huge' } }).state.size, 'Normal');
});
test('length checks', () => {
  assert.deepEqual(one('youtube_title', 'a'.repeat(100)), []); assert.equal(one('youtube_title', 'a'.repeat(101)).length, 1);
  assert.equal(one('youtube_description', 'é'.repeat(2501)).length, 1); assert.equal(one('youtube_description', 'a <b>').length, 1); assert.equal(one('youtube_title', 'THIS IS ALL SHOUTING').length, 1);
  assert.deepEqual(one('twitch_tags', 'English, VRChat'), []); assert.equal(one('twitch_tags', Array(11).fill('a').join()).length, 1); assert.equal(one('instagram', '#a #b #c #d #e #f').length, 1);
  assert.equal(checkResult({ task: 'talk.check', notes: ['word '.repeat(16)] }).length, 1);
});
test('writing that looks like an AI wrote it is caught', () => {
  for (const bad of ['Big news \u2014 out now', 'One \u2013 two', '𝓗𝓮𝓵𝓵𝓸', 'New song 🎵', "Let's dive in"]) assert.equal(one(undefined, bad).length, 1, bad);
  for (const good of ['Artist - Song | Frenchcore', 'Friday 8pm-10pm', 'It is out now.', 'ひかり', 'Beyoncé']) assert.deepEqual(one(undefined, good), [], good);
  assert.deepEqual(checkResult({ parts: [{ label: 'P', text: 'New song 🎵' }], emoji: true }), []);
  assert.equal(checkSong({ music_ai: 'Suno', title: 'Fire \u2014 Rain', style: 'pop' }).length, 1);
});
test('each studio has its own settings, and they fill in its forms', () => {
  assert.deepEqual(Object.keys(SETTINGS).slice(1), Object.keys(STUDIOS).filter(x => x !== 'settings'));
  // Every setting must do something: be a field in a form of that studio, or be sent with the message.
  for (const id of Object.keys(STUDIOS).filter(x => STUDIOS[x].tasks)) for (const f of settingsForm(id, { image: { who: 'Describe one' }, twitch: { kind: 'Music' }, video: { tool: 'Another video AI' } }).fields) {
    const used = Object.keys(STUDIOS[id].tasks).some(t => getTaskForm(`${id}.${t}`, { who: 'Describe one', tool: 'Another video AI', kind: ['notify', 'youtube', 'twitch'].includes(id) ? 'Song or music' : undefined, idea: 'x', need: ['Social posts'] }).fields.some(x => x.id === f.id)); assert.ok(used, `${id}.${f.id}`);
  }
  let p = setSetting({}, 'image', 'look', 'Chibi'); p = setSetting(p, 'music', 'artist', 'Tester');
  assert.equal(field('image.cover', startValues('image.cover', p), 'look').value, 'Chibi'); assert.equal(field('image.cover', startValues('image.cover', p), 'artist').value, 'Tester');
  assert.equal(field('video.music', startValues('video.music', p), 'look').value, 'Dark anime');
  p = setSetting(setSetting(p, 'music', 'plan', 'Pro'), 'music', 'music_ai', 'AIVA'); assert.notEqual(p.music.plan, undefined); assert.equal(p.music.artist, 'Tester'); assert.equal(p.image.look, 'Chibi');
});
test('reverse engineer studio keeps to its limits', () => {
  const ready = s => getTaskForm('reverse.game', s).ready, dead = { game: 'Old Closed Shooter', closed: '3 years ago or more', company: 'Closed too', copy: 'Yes', need: ['New server'] };
  assert.equal(ready(dead), true);
  for (const bad of [{ game: 'GTA 6' }, { game: 'gta' }, { game: 'Rockstar Games' }, { game: 'Fortnite' }, { closed: 'Still online' }, { closed: 'Less than 3 years ago' }, { company: 'Still open' }, { copy: 'No' }]) { const form = getTaskForm('reverse.game', { ...dead, ...bad }); assert.equal(form.ready, false, JSON.stringify(bad)); assert.ok(form.fields.some(f => f.stop)); }
  assert.equal(ready({ ...dead, company: 'Still open, and gave permission' }), true);
  const app = { name: 'My App', rights: 'I made it', target: 'Docker web app' };
  assert.equal(getTaskForm('reverse.convert', app).ready, true); assert.equal(getTaskForm('reverse.convert', { ...app, rights: 'None of these' }).ready, false); assert.equal(getTaskForm('reverse.convert', { ...app, rights: undefined }).ready, false);
  assert.ok(field('reverse.convert', app, 'reach')); assert.ok(!field('reverse.convert', { ...app, target: 'Windows app' }, 'reach')); assert.ok(field('reverse.convert', { ...app, target: 'Windows app' }, 'window'));
  assert.equal(getTaskForm('reverse.device', { device: 'Lamp', owner: 'No' }).ready, false);
  assert.match(buildTaskRequest('reverse.convert', app), /accepted the Reverse Engineer Studio agreement/); assert.doesNotMatch(buildTaskRequest('talk.say', { mine: 'x' }), /agreement/);
  for (const key of ['reverse.convert', 'reverse.read', 'reverse.device', 'reverse.game']) assert.match(getStudioRules(key), /Never help with: games or online services that are still active, malware, backdoors/);
});
test('offline messages carry the rules and call no tools', async () => {
  const { offlineRules } = await import('../src/human.js'), { buildRequest } = await import('../src/options.js'), { getRules } = await import('../src/rules.js');
  for (const text of [buildTaskRequest('talk.say', { mine: 'helo' }, offlineRules(getStudioRules('talk.say'))), buildRequest({ style: 'Frenchcore' }, offlineRules(getRules({ style: 'Frenchcore' })))]) { assert.match(text, /tools are offline/); assert.doesNotMatch(text, /call get_\w+ with/); assert.ok(text.length > 3000 && text.length < 30000, String(text.length)); }
});
test('what is new can be read', async () => {
  const { CHANGES } = await import('../src/changes.js'), { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  assert.equal(CHANGES[0].version, version, 'add the new version to CHANGELOG.md'); assert.ok(CHANGES.every(c => c.text.length < 140));
});
test('the main menu groups hold every studio once', async () => {
  const { GROUPS } = await import('../src/studios.js'); assert.deepEqual(Object.values(GROUPS).flat().sort(), Object.keys(STUDIOS).sort());
});
test('avatar ranks follow VRChat\'s table', async () => {
  const { rankAvatar } = await import('../src/vrchat.js'), rank = (p, v) => rankAvatar(p, v)?.rank;
  assert.equal(rank('PC', {}), undefined); assert.equal(rank('PC', { triangles: '32,000' }), 'Excellent'); assert.equal(rank('PC', { triangles: '32001' }), 'Good'); assert.equal(rank('PC', { triangles: '70k' }), 'Good'); assert.equal(rank('PC', { triangles: '70001' }), 'Very Poor');
  assert.equal(rank('PC', { triangles: '1000', materials: '20' }), 'Poor'); assert.equal(rank('Quest', { triangles: '20000' }), 'Poor'); assert.equal(rank('Quest', { physbones: '0' }), 'Excellent'); assert.equal(rank('PC', { triangles: 'lots' }), undefined);
  assert.deepEqual(rankAvatar('PC', { triangles: '90 000', bones: '10' }).causes, [{ name: 'Triangles', now: 90000, next: 70000, nextRank: 'Good' }]);
  assert.match(buildTaskRequest('vrchat.rank', { triangles: '90000' }), /Result: PC rank: Very Poor/); assert.equal(getTaskForm('vrchat.rank', {}).ready, false);
});
test('Discord limits', () => { assert.equal(one('discord', 'a'.repeat(2001)).length, 1); assert.equal(one('discord_topic', 'a'.repeat(1024)).length, 0); assert.equal(one('discord_event', 'a'.repeat(1001)).length, 1); });
test('captions are checked', () => {
  const good = '1\n00:00:01,000 --> 00:00:03,000\nHello\n\n2\n00:00:03,000 --> 00:00:05,500\nWorld'; assert.deepEqual(one('srt', good), []); assert.deepEqual(one('srt', good.replace(/\n/g, '\r\n')), []);
  for (const bad of [good.replace('2\n', '3\n'), good.replace('00:00:03,000 -->', '00:00:02,000 -->'), good.replace('00:00:05,500', '00:00:02,500'), good.replace('00:00:05,500', '5.5'), good.replace('World', 'w'.repeat(43)), good.replace('World', '')]) assert.ok(one('srt', bad).length, bad);
});
test('shop price is worked out', () => {
  assert.match(field('shop.price', { price: 10, fee: 10, sales: 20 }, 'keep').value, /£9\.00 each[\s\S]*£180\.00/); assert.match(field('shop.price', { money: 'Yen', price: 1500, fee: 0, sales: 2 }, 'keep').value, /¥1,500 each[\s\S]*¥3,000/); assert.match(buildTaskRequest('shop.price', { product: 'Hat' }), /Result: You keep/);
});
test('safety gives urgent advice at once, and a release pack has every rule it needs', () => {
  assert.ok(field('safety.clicked', { did: ['I paid money'] }, 'bank')); assert.ok(!field('safety.clicked', { did: ['I opened a link'] }, 'bank')); assert.match(getStudioRules('release.pack'), /### youtube\.upload[\s\S]*### notify\.email/);
});
test('the emote maker writes a full brief', async () => {
  const { EMOTES, grid } = await import('../src/emotes.js'), v = { emotes: ['Hype', 'Love'], own: 'Rage quit: throws a "controller"\n\nBoop', outfit: 'black hoodie' };
  const brief = x => JSON.parse(buildTaskRequest('image.emotes', x).match(/Brief for the image AI:\n(\{[\s\S]*?\n\})/)[1]), b = brief(v);
  assert.deepEqual(b.emotes_list.map(e => e.emote_name), ['Hype', 'Love', 'Rage quit', 'Boop']); assert.equal(b.emotes_list[2].description, 'throws a "controller"'); assert.equal(b.base_image_reference.overrides.outfit, 'black hoodie'); assert.match(b.style.format, /exactly 4 emotes, 2 across and 2 down/); assert.match(b.emotes_list[0].props_or_text, /HYPE/);
  assert.equal(brief({ ...v, words: 'No words' }).emotes_list[0].props_or_text, 'None'); assert.equal(brief({ ...v, who: 'I have no picture', person: 'a fox' }).base_image_reference.character, 'a fox');
  assert.match(buildTaskRequest('image.emotes', v), /picture is in this chat/); assert.ok(!JSON.stringify(b).includes('undefined'));
  const all = Object.keys(EMOTES); assert.ok(all.every(k => EMOTES[k].length === 5 && EMOTES[k][4] && EMOTES[k][0] && EMOTES[k][1]));
  assert.equal(getTaskForm('image.emotes', {}).ready, false); assert.equal(getTaskForm('image.emotes', v).ready, true); assert.equal(getTaskForm('image.emotes', { emotes: all.slice(0, 12), own: 'One more' }).ready, false); assert.equal(getTaskForm('image.emotes', { ...v, who: 'I have no picture' }).ready, false);
  assert.equal(brief({ own: 'My character spins, winks, then waves' }).emotes_list[0].emote_name, 'My character spins'); assert.equal(getTaskForm('image.emotes', { type: 'Moving GIFs', own: 'spin and wink' }).ready, true);
  const gif = { ...v, type: 'Moving GIFs' }, g1 = brief(gif), g2 = brief({ ...gif, method: 'Draw each frame', frames: 8, speed: 'Fast', place: 'Discord stickers' });
  assert.equal(b.animation, undefined); assert.match(g1.animation.output, /GIF/); assert.equal(g1.animation.frames, 12); assert.match(g1.emotes_list[0].motion, /Bounces/); assert.ok(g1.emotes_list[2].motion);
  assert.match(g2.animation.output, /^APNG, exactly 320x320/); assert.match(g2.style.format, /exactly 8 frames, 3 across and 3 down/); assert.equal(g2.animation.frames_per_second, 15); assert.equal(getTaskForm('image.emotes', { ...gif, own: 'a\nb\nc' }).ready, false);
  assert.ok(field('image.emotes', startValues('image.emotes', { image: { who: 'No character' } }), 'attach'));
  for (let n = 1; n <= 12; n++) { const g = grid(n); assert.ok(g.columns * g.rows >= n && g.columns * (g.rows - 1) < n); }
});
