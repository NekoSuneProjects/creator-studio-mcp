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
test('3D: guns, castles and stages are PC only, and parts can come off', async () => {
  const { MODELS } = await import('../src/model-studio.js'), has = (v, id) => !!field('model.build', v, id);
  for (const kind of ['Gun or weapon', 'Castle or building', 'Stage']) { assert.ok(has({ kind, platform: 'PC and Quest' }, 'pc'), kind); assert.ok(!has({ kind }, 'platform')); assert.match(buildTaskRequest('model.build', { kind, idea: 'x' }), /PC only/); assert.ok(has({ kind, where: 'VRChat avatar', platform: 'PC and Quest' }, 'shader'), kind); }
  assert.ok(has({ kind: 'Small prop' }, 'platform')); assert.ok(has({ kind: 'Small prop', platform: 'PC and Quest', where: 'VRChat avatar' }, 'mobile'));
  assert.ok(Object.keys(MODELS).length >= 24); for (const [kind, m] of Object.entries(MODELS)) { assert.ok(m.parts.length && m.moves.length && m.eg && m.size[0] < m.size[1], kind); assert.equal(field('model.build', { kind }, 'kind').value, kind); assert.equal(has({ kind }, 'pc'), !!m.pc, kind); }
  assert.equal(getTaskForm('model.build', { kind: 'Something else', idea: 'x' }).ready, false); assert.equal(getTaskForm('model.build', { kind: 'Something else', other: 'chess set', idea: 'x' }).ready, true); assert.ok(!has({}, 'off')); assert.ok(has({ parts: ['Scope'] }, 'off')); assert.ok(has({ more_parts: 'wings' }, 'off'));
  assert.equal(getTaskForm('model.parts', { idea: 'x' }).ready, false); assert.equal(getTaskForm('model.parts', { idea: 'x', moves: ['Reload'] }).ready, true); assert.match(getStudioRules('model.parts'), /Socket_<part>/);
});
test('redrawing keeps the layout and has a creativity slider', () => {
  assert.equal(field('image.redraw', { creative: 5 }, 'creative').value, 10); assert.match(field('image.redraw', { creative: 20 }, 'level').value, /Almost the same/); assert.match(field('image.redraw', { creative: 100 }, 'level').value, /Big changes/);
  assert.match(buildTaskRequest('image.redraw', {}), /picture is in this chat/); assert.ok(field('image.redraw', { changes: ['How I look'] }, 'me')); assert.match(getStudioRules('image.redraw'), /Always keep: the layout/);
});
test('Udon: avatar menus show their size, and forms ask for the right things', async () => {
  const { menuCost } = await import('../src/udon-studio.js');
  assert.deepEqual(menuCost({ switches: 6, sliders: 1, outfits: 4 }), { bits: 17, pages: 2, controls: 11 }); assert.equal(menuCost({ switches: 8, sliders: 0, outfits: 0 }).pages, 1); assert.equal(menuCost({ switches: 9, sliders: 0, outfits: 0 }).pages, 2); assert.equal(menuCost({ switches: 15, sliders: 0, outfits: 0 }).pages, 2); assert.equal(menuCost({ switches: 16, sliders: 0, outfits: 0 }).pages, 3); assert.equal(menuCost({ switches: 0, sliders: 0, outfits: 4 }).bits, 3);
  const avatar = { place: 'Round menu on my avatar', has: ['Outfits'] }; assert.equal(getTaskForm('udon.menu', avatar).ready, true); assert.ok(getTaskForm('udon.menu', { ...avatar, switches: 64, sliders: 16, outfits: 32 }).ready); assert.match(buildTaskRequest('udon.menu', avatar), /Menu size: 11 controls, 2 pages/); assert.ok(!field('udon.menu', {}, 'cost'));
  assert.equal(getTaskForm('udon.fix', {}).ready, false); assert.equal(getTaskForm('udon.check', { script: 'x' }).ready, true); assert.match(getStudioRules('udon.fix'), /RequestSerialization/);
});
test('VRChat docs: finds pages, and only reads pages on the list', async () => {
  const { findPages, pageOf, PAGES, readPage } = await import('../src/vrchat-docs.js'); assert.ok(PAGES.length > 250); const first = w => findPages(w).slice(0, 4).map(p => p.page);
  assert.ok(first('udon product events').some(p => p.startsWith('economy/sdk'))); assert.ok(first('ai usage disclosure').includes('worlds/ai-usage-disclosure')); assert.ok(first('save player data score').some(p => p.includes('persistence'))); assert.deepEqual(findPages('zzqqxx'), []);
  assert.equal(pageOf('https://creators.vrchat.com/economy/sdk/udon-documentation/').title, 'Udon Documentation'); assert.ok(pageOf('https://creators.vrchat.com/worlds/')); assert.equal(pageOf('https://example.com/x'), undefined); assert.equal(pageOf('../../package.json'), undefined);
  const asked = [], get = async url => { asked.push(url); return new Response(`---\ntitle: x\n---\nimport a from 'b'\n# Hi\n${'word '.repeat(5000)}`); }, a = await readPage('worlds/items', 1, get), b = await readPage('worlds/items', 99, get);
  assert.match(asked[0], /^https:\/\/raw\.githubusercontent\.com\/vrchat-community\/creator-docs\/main\/Docs\/docs\/worlds\/items\.md$/); assert.equal(asked.length, 1); assert.ok(a.text.startsWith('# Hi') && a.parts === 3 && b.part === 3); assert.ok((await readPage('worlds/layers', 1, async () => { throw new Error('down'); })).failed);
});
test('VRChat: honest AI answer, safe effects', () => {
  assert.equal(getTaskForm('vrchat.publish', { ai: ['No AI at all', 'Scripts or shaders'] }).ready, false); assert.equal(getTaskForm('vrchat.publish', { ai: ['Scripts or shaders'] }).ready, true); assert.ok(!field('vrchat.publish', { kind: 'Avatar' }, 'ai'));
  assert.equal(field('vrchat.sell', { time: 'For some time', price: 90000 }, 'price').value, 10000); assert.ok(field('vrchat.vfx', {}, 'charge') && field('vrchat.vfx', {}, 'laser') && !field('vrchat.vfx', { kind: 'Only a laser' }, 'charge')); assert.ok(field('vrchat.screen', { effects: ['Shake'] }, 'sick')); assert.match(buildTaskRequest('vrchat.screen', { effects: ['Shake'] }), /PC only/);
  assert.match(getStudioRules('vrchat.publish'), /Never help hide it/);
});
test('VRChat: warning always there, worlds use what is installed', async () => {
  const { missingAddons } = await import('../src/world-task.js'); for (const id of ['vrchat', 'udon']) { assert.match(STUDIOS[id].warn, /by hand and by yourself/); assert.match(getStudioRules(`${id}.${Object.keys(STUDIOS[id].tasks)[0]}`), /make the real one by hand/); }
  assert.deepEqual(missingAddons(['Mirror', 'Lights follow the music'], []), ['Lights follow the music needs AudioLink']); assert.deepEqual(missingAddons(['Lights follow the music', 'Screen lights up the room'], ['AudioLink', 'LTCGI']), []);
  assert.ok(field('vrchat.build', { look: 'I will tick them', features: ['Moving stage lights'] }, 'missing')); assert.ok(!field('vrchat.build', { features: ['Moving stage lights'] }, 'missing')); assert.match(getStudioRules('vrchat.build'), /Only use what is installed/);
});
test('VRChat parts: the scan knows the whole list, unsafe things stay out', async () => {
  const { ASSETS, findAssets, isSafe, searchGitHub } = await import('../src/vrchat-assets.js'), { readFileSync } = await import('node:fs'), cs = readFileSync(new URL('../examples/unity/Editor/ProjectScan.cs', import.meta.url), 'utf8');
  for (const a of ASSETS) { assert.ok(cs.includes(`"${a.kind}|${a.name}|${a.mark}"`), a.name); assert.match(a.url, /^https:\/\//); assert.ok(isSafe({ full_name: a.name, description: a.good }), a.name); }
  assert.ok(findAssets('', 'Video player').length >= 10); assert.equal(findAssets('pool table')[0].kind, 'Game'); assert.ok(findAssets('stage lights').some(a => a.name === 'VR Stage Lighting'));
  for (const bad of ['x/VRCSDK-Patcher', 'x/Avatar-Ripper', 'x/udon-decompiler', 'x/VRC-TokenStealer', 'x/cheat_menu', 'x/VRC-UdonBlocker', 'x/VRChatAutoFishing', 'x/fishing-bot']) assert.ok(!isSafe({ full_name: bad }), bad); assert.ok(!isSafe({ full_name: 'a/b', description: 'disable upload limits' }));
  const row = (full_name, description) => ({ full_name, description, html_url: `https://github.com/${full_name}`, stargazers_count: 5, pushed_at: '2026-01-01T00:00:00Z' }); let asked = '';
  const got = await searchGitHub('fishing game', async url => { asked = url; return Response.json({ items: [row('a/fish', 'Fishing'), row('b/fish-hack', 'Fishing cheat'), row('JLChnToZ/VVMW', '')] }); });
  assert.deepEqual(got.map(r => r.name), ['a/fish']); assert.match(asked, /^https:\/\/api\.github\.com\/search/); assert.equal(await searchGitHub('zither', async () => new Response('', { status: 403 })), undefined);
  assert.equal(getTaskForm('vrchat.parts', {}).ready, false); assert.equal(getTaskForm('vrchat.parts', { other: 'Mahjong' }).ready, true); assert.ok(field('vrchat.audio', { audiolink: 'No' }, 'get')); assert.match(getStudioRules('vrchat.video'), /Scan first/);
});
test('every menu picture exists', async () => {
  const { readFileSync } = await import('node:fs'), ui = readFileSync(new URL('../ui/studio.js', import.meta.url), 'utf8'), icons = ui.slice(ui.indexOf('const ICONS'), ui.indexOf('\n};', ui.indexOf('const ICONS')));
  for (const [id, s] of Object.entries(STUDIOS)) for (const x of [s, ...Object.values(s.tasks || {})]) assert.match(icons, new RegExp(`\\b${x.icon}: '`), `${id}: ${x.title} needs icon ${x.icon}`);
});
