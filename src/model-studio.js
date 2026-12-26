// 3D Studio: almost any 3D object for Unity and VRChat, with parts that move and come off.
import { creativity } from './creativity.js';
const THEMES = ['Gothic', 'Cyber', 'Neon', 'Steampunk', 'Fantasy', 'Sci-fi', 'Horror', 'Cute', 'Anime', 'Realistic', 'Low poly', 'Retro', 'Japanese', 'Medieval', 'Post-apocalyptic', 'Space', 'Nature'], COLOURS = ['Red', 'Orange', 'Gold', 'Green', 'Cyan', 'Blue', 'Purple', 'Pink', 'Black', 'White'];
const WHERE = ['VRChat world', 'VRChat avatar', 'VRChat animation or video', 'Other Unity project'], AGENTS = ['Claude Code', 'Codex', 'ChatGPT only', 'Not sure'], SHADERS = ['You choose', 'Standard with glow', 'Poiyomi', 'lilToon'];
const HAVE = ['Blender', 'Blender MCP', 'Unity', 'Unity MCP', '3D AI like Meshy or Tripo'], OFF = ['By animation', 'By hand in VRChat', 'Both'], start = { optional: true };
// What each kind can have. "size" is thousands of triangles: least, most, start. "pc" means PC only. "eg" is an example to type.
const k = (eg, size, parts, moves, pc) => ({ eg, size, parts, moves, pc });
const KINDS = {
  'Weapons': {
    'Gun or weapon': k('A gothic rifle with a caged barrel and spikes', [5, 70, 20], ['Scope', 'Stock', 'Magazine or drum', 'Barrel', 'Blades', 'Side add-on', 'Under-barrel add-on'], ['Barrel spins', 'Blades open', 'Drum turns', 'Reload', 'Recoil', 'Unfolds', 'Glow pulses'], true),
    'Sword, axe or staff': k('A huge neon sword that splits open', [2, 40, 10], ['Blade', 'Guard', 'Handle', 'Gem', 'Chain', 'Sheath'], ['Blade splits', 'Unfolds', 'Gem floats', 'Glow pulses']),
    'Shield or armour': k('A round shield with moving plates', [2, 40, 10], ['Plates', 'Spikes', 'Centre', 'Straps'], ['Plates open', 'Spins', 'Glow pulses']),
  },
  'Buildings and places': {
    'Castle or building': k('A gothic castle with a glowing lion face', [50, 500, 150], ['Towers', 'Gate', 'Walls', 'Bridge', 'Roof spikes', 'Banners', 'Statues'], ['Gate opens', 'Bridge lowers', 'Towers rise', 'Walls split', 'Banners wave', 'Windows glow', 'Builds itself'], true),
    'House or room': k('A cosy bedroom with a big window', [10, 200, 50], ['Doors', 'Windows', 'Furniture', 'Lamps', 'Curtains', 'Roof'], ['Doors open', 'Lights turn on', 'Curtains move', 'Fan spins']),
    'Club or bar': k('A dark club with a neon ceiling', [30, 400, 120], ['Bar', 'DJ booth', 'Seats', 'Ceiling lights', 'Screens', 'Doors'], ['Lights sweep', 'Screens play video', 'Floor lights up', 'Doors open'], true),
    'City or street': k('A rainy cyber street with shops', [50, 500, 200], ['Buildings', 'Signs', 'Street lamps', 'Cars', 'Bridges'], ['Signs flicker', 'Cars drive', 'Lifts move', 'Rain'], true),
    'Island or landscape': k('A floating island with a waterfall', [20, 300, 80], ['Rocks', 'Trees', 'Bridge', 'Waterfall', 'Crystals'], ['Floats', 'Water flows', 'Trees sway', 'Pieces rise']),
  },
  'Shows and music': {
    'Stage': k('A big festival stage with a mask in the middle', [50, 500, 200], ['Centrepiece', 'Side towers', 'LED screens', 'Speakers', 'Truss', 'DJ booth', 'Stairs'], ['Gears spin', 'Centrepiece opens', 'Lights sweep', 'Lasers', 'Fire', 'Screens play video', 'Builds itself'], true),
    'DJ gear or instrument': k('A DJ deck with glowing wheels', [2, 50, 15], ['Decks', 'Mixer', 'Stand', 'Screen', 'Speakers'], ['Wheels turn', 'Buttons press', 'Faders slide', 'Lights blink']),
    'Lights and lasers': k('Moving head lights on a truss', [1, 50, 10], ['Heads', 'Truss', 'Clamps', 'Beams'], ['Heads turn', 'Beams sweep', 'Colours change', 'Truss lowers']),
  },
  'Vehicles and machines': {
    'Car, bike or truck': k('A cyber motorbike with glowing wheels', [10, 150, 50], ['Wheels', 'Doors', 'Hood', 'Spoiler', 'Lights', 'Seats'], ['Wheels spin', 'Steering turns', 'Doors open', 'Transforms']),
    'Spaceship or plane': k('A small spaceship with folding wings', [10, 200, 60], ['Wings', 'Engines', 'Cockpit', 'Landing legs', 'Turrets'], ['Wings fold', 'Engines glow', 'Legs come out', 'Door opens']),
    'Robot or mech': k('A friendly robot with one big eye', [10, 150, 50], ['Head', 'Arms', 'Legs', 'Back pack', 'Armour plates'], ['Walks', 'Arms move', 'Opens up', 'Eye follows', 'Transforms']),
    'Machine or gadget': k('A steam machine with gears and pipes', [3, 80, 20], ['Gears', 'Pipes', 'Levers', 'Panels', 'Tank'], ['Gears spin', 'Levers pull', 'Steam', 'Panels open']),
  },
  'Characters and outfits': {
    'Creature or pet': k('A tiny dragon that sits on a shoulder', [5, 70, 20], ['Wings', 'Horns', 'Collar', 'Tail'], ['Idle', 'Walks', 'Wings flap', 'Tail sways', 'Blinks']),
    'Hair or ears': k('Long twin tails and cat ears', [2, 40, 12], ['Fringe', 'Tails', 'Ears', 'Clips', 'Ribbons'], ['Hair swings', 'Ears move', 'Glow pulses']),
    'Clothes or shoes': k('A black hoodie with glowing strings', [3, 50, 15], ['Hood', 'Belt', 'Straps', 'Pockets', 'Chains'], ['Hood up and down', 'Straps swing', 'Glow pulses']),
    'Avatar accessory': k('A floating halo with small crosses', [1, 20, 4], ['Main piece', 'Straps', 'Chains', 'Add-on'], ['Swings', 'Opens', 'Spins', 'Glow pulses']),
  },
  'Props and nature': {
    'Small prop': k('A treasure chest', [1, 30, 5], ['Lid', 'Handle', 'Wheels', 'Add-on'], ['Opens', 'Spins', 'Floats', 'Glow pulses']),
    'Furniture': k('A round sofa with neon under it', [1, 40, 8], ['Cushions', 'Legs', 'Drawers', 'Lamp'], ['Drawers open', 'Reclines', 'Lights turn on']),
    'Food or drink': k('A bubble tea with a cute face', [1, 20, 4], ['Lid', 'Straw', 'Topping', 'Plate'], ['Steam', 'Bubbles', 'Gets eaten']),
    'Plants and trees': k('A glowing blue tree', [2, 80, 15], ['Leaves', 'Flowers', 'Fruit', 'Pot'], ['Sways', 'Grows', 'Leaves fall', 'Glow pulses']),
    'Sign, logo or 3D text': k('My name in chrome with neon edges', [1, 40, 8], ['Letters', 'Frame', 'Lights', 'Stand'], ['Letters fly in', 'Spins', 'Flickers', 'Glow pulses']),
    'Statue or trophy': k('A gold trophy with wings', [3, 80, 20], ['Base', 'Wings', 'Plate', 'Figure'], ['Spins', 'Floats', 'Glow pulses']),
    'Portal or magic effect': k('A round portal with runes', [1, 30, 6], ['Frame', 'Runes', 'Crystals', 'Rings'], ['Opens', 'Rings spin', 'Particles', 'Dissolves']),
  },
  'Anything': { 'Something else': k('Say it your way', [1, 500, 20], ['Main add-on', 'Lid or door', 'Handle', 'Wheels', 'Wings', 'Lights'], ['Opens', 'Spins', 'Floats', 'Moves along a path', 'Unfolds', 'Glow pulses', 'Builds itself']) },
};
export const MODELS = Object.assign({}, ...Object.values(KINDS)), KIND_GROUPS = Object.fromEntries(Object.entries(KINDS).map(([group, items]) => [group, Object.keys(items)]));
function what(b) { b.select('kind', 'What is it?', KIND_GROUPS, { def: 'Gun or weapon' }); if (b.v.kind === 'Something else') b.text('other', 'What do you call it?', { placeholder: 'A roller coaster, a chess set…', need: 'Say what it is.' }); return MODELS[b.v.kind]; }
const idea = (b, label, placeholder, need) => b.long('idea', label, { placeholder, need });
const quest = b => b.v.platform === 'PC and Quest';
function platform(b) { if (MODELS[b.v.kind].pc) { b.v.platform = 'PC'; b.info('pc', 'PC only. This is too heavy for Quest and phones.', 'Platform'); } else b.chips('platform', 'Platform', ['PC', 'PC and Quest'], { def: 'PC' }); }
function shader(b) { if (quest(b) && b.v.where === 'VRChat avatar') b.info('mobile', 'Quest avatars can only use VRChat\'s own mobile shaders.', 'Shader'); else b.chips('shader', 'Shader', SHADERS, { def: 'You choose' }); }
function who(b) {
  b.section('Your tools'); b.chips('agent', 'Which AI will build it?', AGENTS, { def: 'Not sure' }); const chat = b.v.agent === 'ChatGPT only';
  if (chat) b.info('chat', 'ChatGPT can make the concept picture and the Blender script. It can\'t work inside your Unity. Claude Code or Codex can.');
  b.multi('have', 'I have', HAVE, 5, { hint: chat ? '' : 'Nothing yet? Open "Connect my tools" first.' });
}
function takeApart(b) {
  const m = MODELS[b.v.kind]; b.section('Parts');
  b.multi('parts', 'Parts that come off', m.parts, 7, { hint: 'Each one is its own object with a place to clip back on.' }); b.text('more_parts', 'Your own add-ons', { placeholder: 'Skull charm, wings, extra blades' });
  if (b.v.parts.length || b.v.more_parts.trim()) b.chips('off', 'How do they come off?', OFF, { def: OFF[0], hint: b.v.off && b.v.off !== OFF[0] ? 'By hand works in worlds. On avatars, use a menu button.' : '' });
  b.multi('moves', 'Parts that move', m.moves, 7);
}
export const MODEL = { title: '3D Studio', note: 'Build almost anything in 3D for Unity.', icon: 'cube', tasks: {
  build: { title: 'Build a model', note: 'FBX, textures, shaders and prefab', icon: 'cube', send: 'Build my model', form(b) {
    const m = what(b);
    idea(b, 'What should it look like?', m.eg, 'Say what it should look like.');
    b.chips('source', 'Do you have a picture?', ['No', 'My drawing', 'A picture'], { def: 'No' }); if (b.v.source !== 'No') b.info('attach', 'Add it to the chat first. Then press the button.');
    creativity(b, 50); b.multi('theme', 'Theme', THEMES, 3); b.multi('colours', 'Colours', COLOURS, 3); b.text('glow', 'What glows?', { placeholder: 'The barrel and the eyes' });
    takeApart(b); b.section('Use'); b.chips('where', 'Where will you use it?', WHERE, { def: WHERE[0] }); platform(b); b.range('triangles', 'Size limit', ...m.size, 'thousand triangles', { hint: b.v.where === 'VRChat avatar' ? 'It adds to your avatar. Over 70 thousand in all is Very Poor.' : '' });
    b.range('count', 'Matching versions', 1, 4, 1, b.v.count > 1 ? 'versions' : 'version'); shader(b); who(b); } },
  parts: { title: 'Add moving parts', note: 'Make parts move and come off', icon: 'wand', send: 'Add the parts', form(b) {
    const m = what(b); idea(b, 'Which model do you have?', `${m.eg}. It is all one piece`, 'Say which model you have.');
    b.chips('own', 'Who made it?', ['I made it', 'I bought it', 'Someone else'], { def: 'I made it', hint: ['I bought it', 'Someone else'].includes(b.v.own) ? 'Check that you are allowed to change it.' : '' }); takeApart(b);
    if (!b.v.parts.length && !b.v.more_parts.trim() && !b.v.moves.length) b.miss('Pick a part that moves or comes off.'); b.section('Use'); b.chips('where', 'Where will you use it?', WHERE, { def: WHERE[0] }); who(b); } },
  animate: { title: 'Animate it', note: 'Clips and scenes for videos', icon: 'film', send: 'Animate it', form(b) {
    idea(b, 'What should happen?', 'The gun breaks into parts, floats, then clicks back together', 'Say what should happen.'); b.multi('moves', 'Use', ['Parts come off', 'Parts go back on', 'Spin', 'Open and close', 'Glow pulse', 'Camera moves', 'Lights', 'Particles'], 8);
    b.range('seconds', 'Length', 1, 120, 10, 'seconds'); b.chips('music', 'To music?', ['No', 'Yes'], { def: 'No' }); if (b.v.music === 'Yes') b.range('bpm', 'Speed of the song', 60, 260, 150, 'BPM'); b.chips('where', 'Where will you use it?', WHERE, { def: WHERE[2] }); who(b); } },
  shader: { title: 'Shaders and glow', note: 'Metal, neon, screens and lights', icon: 'star', send: 'Set up the look', form(b) {
    idea(b, 'What should it look like?', 'Dark metal with pink neon edges', 'Say what it should look like.'); b.multi('effects', 'Effects', ['Metal', 'Glow', 'Glow pulse', 'Moving lines', 'LED screen', 'Glass', 'Hologram', 'Dissolve in and out', 'Outline'], 5);
    b.chips('where', 'Where will you use it?', WHERE, { def: WHERE[0], hint: b.v.where === 'VRChat avatar' ? 'The soft glow around lights comes from the world, not your avatar.' : '' }); b.chips('platform', 'Platform', ['PC', 'PC and Quest'], { def: 'PC' }); shader(b); who(b); } },
  concept: { title: 'Concept picture', note: 'See it first, then build it', icon: 'image', send: 'Make my concept picture', form(b) {
    const m = what(b); idea(b, 'What should it look like?', m.eg, 'Say what it should look like.'); b.chips('source', 'Do you have a picture?', ['No', 'My drawing', 'A picture'], { def: 'No' }); if (b.v.source !== 'No') b.info('attach', 'Add it to the chat first. Then press the button.');
    creativity(b, 50); b.multi('views', 'Show', ['Side', 'Front', 'Back', 'Top', 'In a scene', 'Parts laid out'], 6); b.multi('theme', 'Theme', THEMES, 3); b.multi('colours', 'Colours', COLOURS, 3); } },
  setup: { title: 'Connect my tools', note: 'Blender and Unity with your AI', icon: 'gear', send: 'Help me connect', form(b) {
    b.multi('connect', 'What do you want to connect?', ['Blender', 'Unity', '3D AI like Meshy or Tripo'], 3, { need: 'Pick what to connect.' }); b.chips('system', 'Computer', ['Windows', 'Mac', 'Linux'], { def: 'Windows' }); b.info('trust', 'These tools let your AI run code on your computer. Save and back up your project first.'); who(b); } },
} };
export const MODEL_SETTINGS = { title: '3D', form(b) { b.section('New models'); b.chips('where', 'Where will you use them?', WHERE, start); b.multi('theme', 'Theme', THEMES, 3); b.multi('colours', 'Colours', COLOURS, 3); b.chips('shader', 'Shader', SHADERS, start); b.chips('agent', 'Which AI will build it?', AGENTS, start); b.multi('have', 'I have', HAVE, 5); } };
