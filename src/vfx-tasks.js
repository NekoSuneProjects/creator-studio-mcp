// VRChat Studio: shaders, lasers and particles, and screen effects.
import { unityTools } from './udon-studio.js';
const COLOURS = ['Red', 'Orange', 'Gold', 'Green', 'Cyan', 'Blue', 'Purple', 'Pink', 'Black', 'White'], MUSIC = ['No', 'Yes, with AudioLink'], USE = ['World', 'Avatar', 'Animation or video'];
const SHADERS = {
  'Surfaces': ['Metal with neon lines', 'Glass or crystal', 'Water', 'Wet floor', 'Lava', 'Fur or cloth', 'Toon'],
  'Glow and shows': ['Glow that follows music', 'LED screen', 'Hologram', 'Laser beam', 'Stage light beam', 'Neon sign', 'Energy shield'],
  'Effects': ['Dissolve in and out', 'Glitch', 'Portal', 'Fire', 'Smoke or fog', 'Shatter apart'],
  'Sky and places': ['Night sky with stars', 'Space', 'City windows', 'Neon grid floor'],
  'Anything': ['Something else'],
};
const LAYERS = { Charge: ['Growing core', 'Light pulled in', 'Closing rings', 'Turning rings', 'Lightning', 'Smoke', 'Rising sparks', 'Magic circle'], Laser: ['Thick beam', 'Thin bright core', 'Racing rings', 'Spiral', 'Lightning', 'Smoke', 'Sparks', 'Hit explosion'], Burst: ['Flash', 'Shock wave', 'Sparks', 'Debris', 'Smoke', 'Fire'], Around: ['Dust', 'Snow or rain', 'Petals', 'Embers', 'Fireflies', 'Fog', 'Hearts', 'Music notes'] };
const KINDS = ['Charge and laser', 'Only a laser', 'Only a charge', 'Explosion or hit', 'Muzzle flash', 'Stage effect', 'All around me'];
const FX = ['Shake', 'Colour split', 'Waves', 'Pixels', 'Zoom', 'Black and white', 'Dark edges', 'Tint', 'Glitch', 'Blur', 'Old TV', 'Freeze frame'];
const flash = b => b.info('flash', 'Kept under 3 flashes a second, so it is safer for people with epilepsy.');
const music = b => { b.chips('music', 'Follow the music?', MUSIC, { def: MUSIC[0] }); if (b.v.music === MUSIC[1]) b.chips('band', 'Which part?', ['Bass', 'Low mid', 'High mid', 'Treble'], { def: 'Bass' }); };

const SELL = ['VIP area', 'Item or pet', 'Effect or animation', 'Outfit or skin', 'Boost', 'Coins', 'Supporter wall', 'Tip button'], SELL_TIME = ['Forever', 'For some time', 'Used up at once'];
const MADE = ['Pictures, models or music', 'Scripts or shaders', 'Something else', 'No AI at all'];
export const VRCHAT_MORE = {
  docs: { title: 'Ask the VRChat docs', note: 'Answers from the official pages', icon: 'book', send: 'Find my answer', form(b) {
    b.long('question', 'What do you want to know?', { placeholder: 'How do I save a player\'s score?', need: 'Type your question.' }); b.chips('about', 'It is about', ['Worlds and Udon', 'Avatars', 'Selling', 'Quest and phones', 'Not sure'], { def: 'Not sure' }); b.multi('want', 'I need', ['A short answer', 'Steps', 'Example script', 'Limits', 'Page links'], 5); } },
  sell: { title: 'Shop in my world', note: 'Sell with VRChat Credits', icon: 'tag', send: 'Plan my shop', form(b) {
    b.multi('sell', 'What do you want to sell?', SELL, 8, { need: 'Pick what you want to sell.' }); b.long('idea', 'Tell me more', { placeholder: 'A VIP room with a special laser show' }); b.chips('time', 'How long do they keep it?', SELL_TIME, { def: SELL_TIME[0], hint: 'You can\'t change this after you make the listing.' });
    const most = b.v.time === SELL_TIME[0] ? 100000 : 10000; b.range('price', 'Price', 100, most, 500, 'credits'); b.chips('ready', 'Are you a VRChat seller yet?', ['Yes', 'No', 'Not sure'], { def: 'Not sure', hint: b.v.ready === 'Yes' ? '' : 'You must be approved by VRChat\'s payment partner first. That often takes about 5 working days.' });
    b.multi('need', 'What do you need?', ['Udon script', 'Shop design', 'Names and descriptions', 'Test plan', 'Set-up steps'], 5, { need: 'Pick what you need.' }); unityTools(b); } },
  publish: { title: 'Ready to upload?', note: 'Check before you publish', icon: 'check', send: 'Check my upload', form(b) {
    b.chips('kind', 'What is it?', ['World', 'Avatar'], { def: 'World' }); b.text('name', 'Name'); b.multi('platform', 'For', ['PC', 'Quest and Android', 'iPhone'], 3);
    if (b.v.kind === 'World') { b.multi('ai', 'Did AI help you make it?', MADE, 4, { need: 'Say if AI helped.', hint: 'VRChat asks this for worlds. Scripts from this tool count as AI.' }); if (b.v.ai.length > 1 && b.v.ai.includes(MADE[3])) b.miss('Pick "No AI at all" on its own.'); b.chips('public', 'Who is it for?', ['Friends', 'Everyone, in Community Labs'], { def: 'Friends' }); }
    b.multi('has', 'It has', b.v.kind === 'World' ? ['Udon scripts', 'Video player', 'Mirrors', 'Shop', 'Flashing lights', 'Avatar stands'] : ['Menu', 'Particles', 'Sounds', 'Own shaders', 'Bought parts'], 6); b.long('worry', 'Any errors or worries?', { placeholder: 'Optional' }); } },
};

export const VFX_TASKS = {
  shader: { title: 'Build a shader', note: 'Metal, neon, holograms, dissolve', icon: 'palette', send: 'Build my shader', form(b) {
    b.select('kind', 'What kind?', SHADERS, { def: 'Metal with neon lines' }); b.long('idea', 'What should it look like?', { placeholder: 'Dark metal with pink lines that move on the beat', need: 'Say what it should look like.' });
    b.multi('colours', 'Colours', COLOURS, 3); b.chips('use', 'Where?', USE, { def: 'World' }); b.chips('platform', 'Platform', ['PC', 'PC and Quest'], { def: 'PC', hint: b.v.platform === 'PC and Quest' && b.v.use === 'Avatar' ? 'Quest avatars can\'t use your own shaders. You get a close match with VRChat\'s shaders.' : '' });
    music(b); b.multi('need', 'It needs', ['Sliders I can animate', 'Texture and normal map', 'Shadows', 'Easy settings panel', 'Lightmaps'], 5); b.chips('source', 'Do you have a picture?', ['No', 'Yes'], { def: 'No' }); if (b.v.source === 'Yes') b.info('attach', 'Add it to the chat first. Then press the button.'); unityTools(b); } },
  vfx: { title: 'Lasers and particles', note: 'Charges, beams, explosions', icon: 'sparkle', send: 'Build my effect', form(b) {
    b.chips('kind', 'What kind?', KINDS, { def: KINDS[0] }); const k = b.v.kind, charge = [KINDS[0], KINDS[2]].includes(k), laser = [KINDS[0], KINDS[1]].includes(k);
    b.long('idea', 'What should it look like?', { placeholder: 'Purple light is pulled in, then a huge beam with rings', need: 'Say what it should look like.' }); b.multi('colours', 'Colours', COLOURS, 3);
    b.section('Layers'); if (charge) { b.multi('charge', 'Charge', LAYERS.Charge, 8); b.range('charge_seconds', 'Charge time', 1, 10, 3, 'seconds'); } if (laser) { b.multi('laser', 'Laser', LAYERS.Laser, 8); b.range('laser_seconds', 'Laser time', 1, 20, 4, 'seconds'); b.range('length', 'Laser length', 2, 200, 30, 'metres'); }
    if (!charge && !laser) b.multi('layers', 'Layers', k === 'All around me' ? LAYERS.Around : LAYERS.Burst, 8);
    b.section('Use'); b.chips('use', 'Where?', USE, { def: 'Animation or video' }); b.chips('start', 'What starts it?', b.v.use === 'Avatar' ? ['Menu button', 'Hand gesture', 'Animation'] : b.v.use === 'World' ? ['A button', 'Picking up and using a gun', 'Animation', 'Always on'] : ['Animation', 'On the beat'], { optional: true });
    if (b.v.use === 'Avatar') b.info('rank', 'Many particles make the avatar rank worse. PC avatars can have 16 particle systems at most before Very Poor.');
    music(b); b.multi('extras', 'Add', ['Sound', 'Screen shake', 'Light on the ground', 'Smoke after'], 4); flash(b); unityTools(b); } },
  screen: { title: 'Screen effects', note: 'Shake, glitch, colour split', icon: 'monitor', send: 'Build my screen effect', form(b) {
    b.multi('effects', 'Effects', FX, 6, { need: 'Pick at least one effect.' }); b.text('idea', 'When does it happen?', { placeholder: 'When the bass drops' }); b.range('seconds', 'How long', 1, 60, 5, 'seconds'); b.range('range', 'Who sees it', 1, 100, 10, 'metres around it');
    b.chips('use', 'Where?', USE, { def: 'Animation or video' }); b.info('pc', 'PC only. It will be off in mirrors, and it fades out with distance.', 'Platform'); if (b.v.use === 'Avatar') b.info('polite', 'Others can block it in their safety settings. Add an off switch, and use it only with people who are fine with it.');
    if (b.v.effects.some(x => ['Shake', 'Waves', 'Zoom'].includes(x))) b.info('sick', 'Shake, waves and zoom can make people feel sick in VR. Keep them small and short.'); music(b); flash(b); unityTools(b); } },
};
