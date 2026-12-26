// Udon Studio: fix and build VRChat world scripts, menus and Unity tools.
// Limits are from creators.vrchat.com (expression menu, animator parameters), checked December 2026.
export const PACE = ['One step at a time', 'All steps at once'];
export const pace = b => b.chips('pace', 'How should it help?', PACE, { def: PACE[0] });
const AGENTS = ['Claude Code', 'Codex', 'ChatGPT only', 'Not sure'], KINDS = ['UdonSharp', 'Udon Graph', 'Not sure'], LEVELS = ['New to it', 'Learning', 'I code'], start = { optional: true };
const SYNC = ['Everyone sees the same', 'Only for me', 'Not sure'], WHO = ['Anyone', 'Instance owner', 'My staff list'];
const FEATURES = {
  'World basics': ['Door or gate', 'Teleport', 'Mirror button', 'Light switch', 'Day and night', 'Lift or moving platform', 'Keypad with a code'],
  'Music and shows': ['DJ light control', 'Stage show buttons', 'Fireworks or lasers', 'Music player buttons', 'Video player controls', 'Lights that follow the music'],
  'Items': ['Item you can pick up', 'Gun prop with effects', 'Parts that clip on and off', 'Item spawner', 'Chair or vehicle'],
  'Games': ['Score board', 'Timer or round', 'Teams', 'Coins and shop', 'Hide and seek', 'Quiz', 'Checkpoints'],
  'People': ['Welcome message', 'Player list', 'Name tags', 'Staff tools', 'Save player progress'],
  'Anything': ['Something else'],
};
const WORLD_ITEMS = ['Mirrors', 'Music volume', 'Video volume', 'Lights and colours', 'Brightness', 'Glow amount', 'Teleports', 'Props on and off', 'Chairs on and off', 'Player list', 'Staff page', 'Rules page'];
const AVATAR_ITEMS = ['Outfits', 'Props', 'Hair', 'Colours', 'Size sliders', 'Dances', 'Faces', 'Effects'];
const MENUS = ['On a wall in my world', 'Pops up in my hand', 'Round menu on my avatar'];
export function unityTools(b) {
  b.section('Your tools'); b.chips('agent', 'Which AI will do it?', AGENTS, { def: 'Not sure' }); const chat = b.v.agent === 'ChatGPT only';
  if (chat) b.info('chat', 'ChatGPT gives you the script and tells you where to put it. It can\'t work inside your Unity.'); else b.chips('mcp', 'Is Unity MCP connected?', ['Yes', 'No', 'What is that?'], { def: 'What is that?', hint: b.v.mcp === 'Yes' ? '' : 'It lets Claude Code or Codex work in Unity. Set it up in 3D Studio, "Connect my tools".' });
  pace(b);
}
const script = (b, need) => b.long('script', need ? 'Paste your script' : 'Your script, if you have it', { placeholder: need ? 'All of it' : 'Optional, but it helps a lot', ...(need && { need: 'Paste your script first.' }) });
/** How much of the 256 bits the synced avatar menu uses, and how many pages it needs. */
export function menuCost({ switches, sliders, outfits }) {
  const bits = switches + sliders * 8 + (outfits ? Math.max(2, Math.ceil(Math.log2(outfits + 1))) : 0), controls = switches + sliders + outfits;
  // A page holds 8 controls. One place on a full page goes to the button for the next page.
  let pages = 1; for (let left = controls; left > 8; left -= 7) pages++;
  return { bits, pages, controls };
}
export const UDON = { title: 'Udon Studio', note: 'Fix and build VRChat scripts, menus and Unity tools.', icon: 'plug', tasks: {
  fix: { title: 'Fix my Udon', note: 'Errors, sync and broken buttons', icon: 'bug', send: 'Help me fix it', form(b) {
    b.multi('happens', 'What is happening?', ['Red error in Unity', 'It stops working in VRChat', 'Works in Unity, not in VRChat', 'Others don\'t see it', 'Wrong for people who join late', 'Button does nothing', 'It lags', 'Can\'t upload'], 5);
    b.long('error', 'Paste the error, or say what is wrong', { placeholder: 'My door opens for me but not for my friends', need: 'Say what is wrong, or paste the error.' }); b.chips('shown', 'Do you have a screenshot?', ['No', 'Yes'], { def: 'No' }); if (b.v.shown === 'Yes') b.info('shot', 'Add the screenshot to the chat first. Then press the button.');
    script(b); b.chips('type', 'What do you use?', KINDS, { def: 'Not sure' }); b.text('changed', 'What changed before it broke?', { placeholder: 'An SDK update, a new object…' }); unityTools(b); } },
  feature: { title: 'Build a feature', note: 'Doors, lights, games and more', icon: 'wand', send: 'Build my feature', form(b) {
    b.select('kind', 'What do you want?', FEATURES, { def: 'Door or gate' }); b.long('idea', 'What should it do?', { placeholder: 'Press a button and the gate slides open for everyone', need: 'Say what it should do.' });
    b.chips('sync', 'Who sees it?', SYNC, { def: SYNC[0] }); b.chips('who', 'Who can use it?', WHO, { def: WHO[0] }); if (b.v.who === WHO[2]) b.info('staff', 'A staff list keeps honest people out. Don\'t use it to hide secrets.');
    b.chips('save', 'Remember it for next time?', ['No', 'Yes'], { def: 'No' }); b.chips('platform', 'Platform', ['PC', 'PC and Quest'], { def: 'PC and Quest' }); b.multi('extras', 'Add', ['Sound', 'Animation', 'Particles', 'Works on desktop and VR', 'Easy settings in Unity', 'Cooldown'], 6); unityTools(b); } },
  menu: { title: 'Build a menu', note: 'World menus and avatar menus', icon: 'list', send: 'Build my menu', form(b) {
    b.chips('place', 'Where is the menu?', MENUS, { def: MENUS[0] });
    if (b.v.place === MENUS[2]) {
      b.multi('has', 'What is in it?', AVATAR_ITEMS, 8, { need: 'Pick what is in the menu.' }); b.range('switches', 'On and off switches', 0, 64, 6, 'switches'); b.range('sliders', 'Sliders', 0, 16, 1, b.v.sliders === 1 ? 'slider' : 'sliders'); b.range('outfits', 'Outfits to pick from', 0, 32, 4, 'outfits');
      const c = menuCost(b.v); b.info('cost', `${c.controls} controls, ${c.pages} page${c.pages === 1 ? '' : 's'}. Uses ${c.bits} of 256 bits, if all are shared.`, 'Menu size'); if (c.bits > 256) b.miss('That is over 256 bits. Use fewer sliders or switches.');
      b.chips('safe', 'How to add it', ['Without changing my avatar files', 'Straight on the avatar'], { def: 'Without changing my avatar files' });
    } else {
      b.multi('has', 'What is in it?', WORLD_ITEMS, 12, { need: 'Pick what is in the menu.' }); b.chips('sync', 'Who sees the changes?', ['Only for me', 'Everyone sees the same', 'Some of each'], { def: 'Only for me' });
      if (b.v.has.includes('Staff page')) b.text('staff', 'Who are the staff?', { placeholder: 'VRChat names, or add them later' });
      if (b.v.place === MENUS[1]) b.chips('open', 'How does it open?', ['Hold a button', 'Look at my wrist', 'You choose'], { def: 'You choose' });
    }
    b.text('style', 'What should it look like?', { placeholder: 'Dark with pink neon edges' }); b.text('more', 'Anything else?', { placeholder: 'A page for my music links' }); unityTools(b); } },
  tool: { title: 'Unity tool', note: 'Buttons that do the boring work', icon: 'gear', send: 'Build my Unity tool', form(b) {
    b.long('idea', 'What should the tool do?', { placeholder: 'Make on and off animations for the objects I pick', need: 'Say what the tool should do.' }); b.chips('open', 'Where does it open?', ['Its own window', 'Top menu', 'Right-click', 'Button on a component'], { def: 'Its own window' });
    b.multi('works', 'It works on', ['Picked objects', 'The whole scene', 'Materials and textures', 'Animations', 'Prefabs', 'Avatar menus', 'Models'], 7); b.multi('must', 'It must', ['Show a preview first', 'Undo with Ctrl+Z', 'Make a copy first', 'Show a progress bar'], 4); unityTools(b); } },
  check: { title: 'Check my script', note: 'Find problems before you upload', icon: 'check', send: 'Check my script', form(b) {
    script(b, true); b.multi('look', 'Look for', ['Bugs', 'Sync problems', 'Lag', 'Late joiners', 'Quest problems', 'Things Udon can\'t do'], 6); b.text('does', 'What should it do?', { placeholder: 'Optional' }); b.chips('level', 'I am', LEVELS, { def: 'New to it' }); } },
  change: { title: 'Change my script', note: 'Add to it, or turn it into Udon', icon: 'pen', send: 'Change my script', form(b) {
    b.chips('job', 'What do you want?', ['Add something', 'Turn Unity C# into UdonSharp', 'Turn a graph into UdonSharp', 'Make it cleaner', 'Explain it'], { def: 'Add something' });
    if (b.v.job === 'Turn a graph into UdonSharp') { b.info('shot', 'Add a clear screenshot of the graph to the chat first.'); script(b); } else script(b, true);
    if (b.v.job === 'Add something') b.text('idea', 'What should it do now?', { need: 'Say what to add.' }); b.text('keep', 'What must stay the same?'); b.chips('level', 'I am', LEVELS, { def: 'New to it' }); unityTools(b); } },
} };
export const UDON_SETTINGS = { title: 'Udon', form(b) { b.section('New scripts'); b.chips('type', 'What do you use?', KINDS, start); b.chips('level', 'I am', LEVELS, start); b.chips('agent', 'Which AI will do it?', AGENTS, start); b.chips('mcp', 'Is Unity MCP connected?', ['Yes', 'No', 'What is that?'], start); b.chips('platform', 'Platform', ['PC', 'PC and Quest'], start); b.chips('pace', 'How should it help?', PACE, start); } };
