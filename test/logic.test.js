import test from 'node:test';
import assert from 'node:assert/strict';
import { buildRequest, getForm, settle, summary, textMenu, STYLES, OTHER, UNSURE } from '../src/options.js';
import { PROVIDERS } from '../src/providers.js';
import { checkSong } from '../src/check.js';
import { getRules } from '../src/rules.js';

const ids = s => getForm(s).fields.map(f => f.id), field = (s, id) => getForm(s).fields.find(f => f.id === id);

test('every music AI, plan and task gives a complete form, request and rules', () => {
  for (const [music_ai, p] of Object.entries(PROVIDERS)) for (const plan of p.plans || [undefined]) for (const task of ['create', 'improve', 'remix', 'tags']) {
    const s = { music_ai, plan, task, text: 'x' }, all = JSON.stringify([getForm(s).fields, buildRequest(s), textMenu(s), getRules(s)]);
    assert.doesNotMatch(all, /undefined|\[object|NaN/, `${music_ai} ${plan} ${task}`);
  }
});
test('every sub-style has a sensible speed and real rules', () => {
  for (const [style, subs] of Object.entries(STYLES)) for (const x of subs) {
    assert.ok(x.min < x.bpm && x.bpm < x.max, x.name);
    assert.ok(getRules({ style, substyle: x.name }).length > 2000);
  }
});
test('changing music AI changes the plans and drops a plan it lacks', () => {
  assert.deepEqual(field({ music_ai: 'Constants' }, 'plan').options, ['Free', 'Plus', 'Pro', UNSURE]);
  assert.equal(settle({ music_ai: 'Constants', plan: 'Platinum' }).plan, UNSURE);
  assert.ok(!ids({ music_ai: 'ACE-Step' }).includes('plan'));
});
test('Suno Free hides paid options, Pro shows them', () => {
  const paid = ['model', 'weirdness', 'style_influence', 'max_mode'];
  for (const id of paid) { assert.ok(!ids({ plan: 'Free' }).includes(id)); assert.ok(ids({ plan: 'Pro' }).includes(id)); }
  assert.ok(!field({ plan: 'Free' }, 'vocals').options.includes('My own voice'));
  assert.ok(field({ plan: 'Pro' }, 'vocals').options.includes('My own voice'));
  assert.equal(settle({ plan: 'Free', vocals: 'My own voice' }).vocals, undefined);
});
test('changing style brings its speed, but the user\'s speed stays within one style', () => {
  let s = settle({ style: 'Hardcore' }); assert.equal(s.bpm, 200);
  s = settle({ ...s, bpm: 190 }); assert.equal(settle({ ...s, plan: 'Free' }).bpm, 190);
  s = settle({ ...s, style: 'Chill' }); assert.equal(s.substyle, 'Lo-fi'); assert.equal(s.bpm, 80);
  assert.equal(settle({ ...s, bpm: 9999 }).bpm, 95);
});
test('names from the AI are understood', () => {
  assert.equal(settle({ style: 'Frenchcore' }).style, 'Hardcore');
  assert.equal(settle({ music_ai: 'suno ai', plan: 'free' }).plan, 'Free');
  assert.equal(settle({ music_ai: 'tad ai' }).music_ai, 'Tad AI');
  const other = settle({ music_ai: 'https://new.example' }); assert.equal(other.music_ai, OTHER); assert.equal(other.other_ai, 'https://new.example');
});
test('instrumental tools never ask for lyrics', () => {
  const s = { music_ai: 'AIVA', vocals: 'Female', start: 'My own lyrics' };
  assert.equal(settle(s).vocals, 'Instrumental');
  for (const id of ['vocals', 'language', 'clean', 'keep']) assert.ok(!ids(s).includes(id), id);
  assert.ok(!getRules(s).includes('5. Lyric rules'));
});
test('the button waits for what is needed', () => {
  assert.equal(getForm({}).ready, false); assert.equal(getForm({ style: 'Pop' }).ready, true);
  assert.equal(getForm({ task: 'remix', text: 'a' }).ready, false); assert.equal(getForm({ task: 'improve' }).ready, false);
});
test('bad input is cleaned', () => {
  const s = settle({ mood: 'Sad', exclude: ['nope', 'Rap', 'Rap'], bpm: 'fast', text: 5, task: 'x', plan: {} });
  assert.deepEqual([s.mood, s.exclude, s.text, s.task], [[], ['Rap'], '', 'create']);
  assert.ok(summary(s).length);
});
test('song checks', () => {
  const good = '[Verse]\nhello there\n[Outro]\n[End]', has = (song, text) => assert.ok(checkSong(song).some(p => p.includes(text)), text);
  assert.deepEqual(checkSong({ music_ai: 'Suno', plan: 'Free', style: 'pop', lyrics: good, settings: 'v6-mini' }), []);
  assert.deepEqual(checkSong({ music_ai: 'Suno', plan: 'Pro', style: 'pop', exclude: 'rap', lyrics: good, settings: 'v6.1, Weirdness 25%' }), []);
  has({ music_ai: 'Suno', plan: 'Free', style: 'pop', settings: 'Weirdness 20' }, 'Suno Free doesn');
  has({ music_ai: 'Suno', plan: 'Free', style: 'pop', exclude: 'rap' }, 'no exclude box');
  has({ music_ai: 'Udio', style: 'pop', lyrics: good }, 'Remove [End]');
  has({ music_ai: 'Suno', style: 'pop, no rap', lyrics: '[Intro]\nla 4 🎵' }, 'digit');
  has({ music_ai: 'Suno', style: 'pop', lyrics: '[Intro]\nla' }, 'words under [intro]');
  has({ music_ai: 'Constants', style: 'pop', lyrics: 'la '.repeat(2000) }, 'allows 5000');
  has({ music_ai: 'AIVA', style: 'pop', lyrics: 'la' }, "can't sing");
});
