// VRChat Studio: the AI warning, and the world builder that only uses what is installed in Unity.
import { unityTools } from './udon-studio.js';
/** Always on the screen in the VRChat studios. It has no close button on purpose. */
export const VRCHAT_WARNING = 'Please don\'t abuse AI here. Make your VRChat work by hand and by yourself. This studio is for learning and first steps only. Many people in VRChat hate AI-made content, so we recommend you don\'t use it for anything you publish.';
const PLACES = {
  'Music': ['Club', 'Rave hall', 'Concert stage', 'Animation or video stage'],
  'Calm': ['Cosy room', 'Rooftop at night', 'Beach', 'Forest', 'Cafe', 'Sleep world'],
  'Big places': ['Gothic castle', 'Neon city', 'Space station', 'Underwater', 'Sky island'],
  'Play': ['Game world', 'Obstacle course', 'Horror map', 'Roleplay place', 'Avatar world'],
  'Anything': ['Something else'],
};
// Add-ons people can have in Unity, and features that need one of them.
const ADDONS = ['AudioLink', 'Video player (ProTV or other)', 'LTCGI', 'VRC Light Volumes', 'VRSL', 'Bakery', 'Pool table', 'Pens'];
const NEEDS = { 'Lights follow the music': ['AudioLink'], 'Screen lights up the room': ['LTCGI', 'VRC Light Volumes'], 'Moving stage lights': ['VRSL'], 'Pool table': ['Pool table'] };
const PLAYERS = ['ProTV', 'VizVid', 'VideoTXL', 'YamaPlayer', 'KineLVideoPlayer', 'iwaSync3', 'USharpVideo', 'Another one', 'None yet'];
const LIGHTS = ['Neon lines', 'Moving heads', 'Lasers', 'Dance floor tiles', 'LED wall', 'Music bars', 'Rings', 'Speakers that pump', 'Lights on the ceiling', 'Fog and haze', 'Sky and stars', 'Particles', 'Song name sign'];
const PARTS = { 'Games': ['Pool', 'Chess', 'Cards', 'Shooter', 'Planes and cars', 'Mini games'], 'World things': ['Pens', 'Door code pad', 'Bags and holsters', 'Hand buttons', 'Portals', 'Moving platforms', 'Clock or globe'], 'People': ['Private voice rooms', 'Stage voice', 'Join messages', 'Radios'], 'Look and speed': ['Better light on avatars', 'Screen light', 'Faster mirrors', 'World checker'] };
const scan = b => b.info('scan', 'It looks at what your project already has, and uses that first. It never adds or downloads anything unless you say yes.');
const FEATURES = ['Mirror', 'Video screen', ...Object.keys(NEEDS), 'Lasers', 'Menu', 'Doors', 'Seats', 'Pens', 'Teleports', 'Secret room', 'Mini game', 'Saves your progress', 'Quiet space'];
const CHECK = 'Look for me', TICK = 'I will tick them';
/** What the user picked but does not have yet. */
export const missingAddons = (features = [], have = []) => features.filter(f => NEEDS[f] && !NEEDS[f].some(a => have.includes(a))).map(f => `${f} needs ${NEEDS[f].join(' or ')}`);
export const WORLD_TASK = {
  build: { title: 'Build a world', note: 'Rooms, stages, music lights', icon: 'cube', send: 'Start my world', form(b) {
    b.select('place', 'What kind of world?', PLACES, { def: 'Club' }); b.long('idea', 'What do you want?', { placeholder: 'A dark purple club with a big stage and neon that moves on the beat', need: 'Say what world you want.' });
    b.range('people', 'For how many people', 2, 80, 20, 'people'); b.chips('size', 'Size', ['One room', 'A few rooms', 'Big map'], { def: 'One room' }); b.chips('platform', 'Platform', ['PC', 'PC and Quest'], { def: 'PC', hint: b.v.place === 'Gothic castle' ? 'Castles are best on PC only.' : '' });
    b.section('Inside'); b.multi('features', 'It has', FEATURES, 10);
    b.section('Your Unity'); b.chips('look', 'What is installed?', [CHECK, TICK], { def: CHECK, hint: b.v.look === TICK ? '' : 'With Unity MCP the AI looks in your project first. Without it, it tells you where to look.' });
    if (b.v.look === TICK) { b.multi('have', 'I have', ADDONS, ADDONS.length); const gone = missingAddons(b.v.features, b.v.have); if (gone.length) b.info('missing', `${gone.join('.\n')}.\nThe AI will offer a way without it, or show you how to add it.`, 'Not installed yet'); }
    b.chips('do', 'What should it do?', ['Teach me and make a simple start', 'Only make a plan I build myself'], { def: 'Teach me and make a simple start' }); unityTools(b); } },
  video: { title: 'Add a video player', note: 'ProTV, VizVid and others', icon: 'film', send: 'Set up my video player', form(b) {
    scan(b); b.chips('player', 'Which player do you have?', [CHECK, ...PLAYERS], { def: CHECK }); if (b.v.player === 'Another one') b.text('name', 'Its name', { need: 'Type its name.' });
    b.multi('want', 'What do you want?', ['YouTube links', 'Live streams', 'Playlists', 'Queue', 'More than one screen', 'Music lights (AudioLink)', 'Screen lights up the room', 'Subtitles', 'Karaoke', 'Only staff can control it', 'Volume for each person', 'Remember my volume'], 8); b.chips('use', 'It is for', ['Watching with friends', 'Club or DJ', 'Cinema', 'Music in the background'], { def: 'Watching with friends' });
    b.chips('platform', 'Platform', ['PC', 'PC and Quest'], { def: 'PC and Quest' }); b.long('problem', 'Any problem now?', { placeholder: 'Optional. It is black on Quest' }); unityTools(b); } },
  audio: { title: 'Music lights', note: 'AudioLink stage and club lights', icon: 'music', send: 'Build my music lights', form(b) {
    scan(b); b.multi('lights', 'What should follow the music?', LIGHTS, 8, { need: 'Pick what should follow the music.' }); b.long('idea', 'What should it look like?', { placeholder: 'Purple and cyan, calm at first, wild on the drop' }); b.chips('from', 'Where does the music come from?', ['Video player', 'Live DJ stream', 'Music in the world', 'Not sure'], { def: 'Not sure' });
    b.chips('control', 'Who runs the lights?', ['They run by themselves', 'A panel for staff', 'A real light desk (DMX)'], { def: 'They run by themselves' }); b.chips('audiolink', 'Is AudioLink installed?', ['Look for me', 'Yes', 'No'], { def: 'Look for me' }); if (b.v.audiolink === 'No') b.info('get', 'AudioLink is free. The AI shows you how to add it first.');
    b.chips('platform', 'Platform', ['PC', 'PC and Quest'], { def: 'PC' }); b.info('flash', 'Kept under 3 flashes a second, so it is safer for people with epilepsy.'); unityTools(b); } },
  parts: { title: 'Find ready-made parts', note: 'Games, pens, voice rooms', icon: 'search', send: 'Find parts for me', form(b) {
    scan(b); b.multi('parts', 'What do you need?', Object.values(PARTS).flat(), 6); b.text('other', 'Something else?', { placeholder: 'Mahjong, fishing, karaoke' }); if (!b.v.parts.length && !b.v.other.trim()) b.miss('Pick something, or type it.');
    b.chips('cost', 'Cost', ['Only free', 'Free or paid'], { def: 'Only free' }); b.chips('platform', 'Platform', ['PC', 'PC and Quest'], { def: 'PC and Quest' }); b.info('safe', 'No cracked, ripped or stolen things, no cheats, and nothing that gets around the VRChat SDK.'); unityTools(b); } },
};
