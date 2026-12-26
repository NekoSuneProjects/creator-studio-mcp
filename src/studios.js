import { humanProblems } from './human.js';
import { getForm, settle } from './options.js';
import { BACKS, countEmotes, EDGES, emoteBrief, EMOTES, grid, LINES, MAX_EMOTES, MAX_MOVING, METHODS, PLACES as EMOTE_PLACES, SPEEDS, TYPES, WHO } from './emotes.js';
import { creativity } from './creativity.js';
import { MODEL, MODEL_SETTINGS } from './model-studio.js';
import { VRCHAT_WARNING, WORLD_TASK } from './world-task.js';
import { VFX_TASKS, VRCHAT_MORE } from './vfx-tasks.js';
import { PACE, pace, UDON, UDON_SETTINGS } from './udon-studio.js';
import { RANKS, rankText, STATS } from './vrchat.js';
import { checkSrt, MORE, MORE_SETTINGS } from './more-studios.js';

// The main menu and every studio except the song forms, which are in options.js.
// A task's `form` runs again after each choice, so a choice can add, remove or change the ones after it.

const NOW = 'Make it now', PROMPT = 'Only write the prompt';
const LOOKS = ['Dark anime', 'Bright anime', 'Chibi', 'Cartoon', 'Realistic', '3D', 'Pixel art', 'Minimal'];
const COLOURS = ['Red', 'Orange', 'Gold', 'Green', 'Cyan', 'Blue', 'Purple', 'Pink', 'Black', 'White'];
const HOOKS = ['Clear and simple', 'Curious', 'Exciting', 'Funny', 'Strong clickbait, but true'];
const SHAPES = ['Wide 16:9', 'Tall 9:16', 'Square 1:1'];
const VIDEO_AIS = { 'Video AIs': ['Veo', 'Kling', 'Runway', 'Seedance', 'Hailuo', 'Luma', 'Pika', 'Wan'], 'Something else': ['Not sure yet', 'Another video AI'] };
const LANGUAGES = ['English', 'Spanish', 'Japanese', 'German', 'French', 'Portuguese'];
const VIDEO_KINDS = ['Song or music', 'Gaming', 'VRChat', 'Vlog', 'How-to', 'Funny', 'Something else'];

/** Longest text each place accepts. Kinds are used by show_result to check the finished text. */
export const KINDS = {
  youtube_title: { name: 'YouTube title', max: 100 }, youtube_description: { name: 'YouTube description', max: 5000 }, youtube_tags: { name: 'YouTube tags', max: 500 },
  twitch_title: { name: 'Twitch title', max: 140 }, twitch_tags: { name: 'Twitch tags', max: 10 },
  discord: { name: 'Discord', max: 2000 }, x: { name: 'X', max: 280 }, bluesky: { name: 'Bluesky', max: 300 }, threads: { name: 'Threads', max: 500 },
  instagram: { name: 'Instagram', max: 2200 }, tiktok: { name: 'TikTok', max: 2200 }, facebook: { name: 'Facebook' }, srt: { name: 'SRT captions' }, discord_name: { name: 'Discord name', max: 100 }, discord_topic: { name: 'Discord channel topic', max: 1024 }, discord_event: { name: 'Discord event', max: 1000 }, email: { name: 'Email' },
};
const PLACES = ['discord', 'x', 'bluesky', 'threads', 'instagram', 'tiktok', 'facebook', 'email'].map(k => KINDS[k].name);

// ---- Parts that several forms share ----
function picture(b, { idea = 'What should it show?', example = 'A singer on a rooftop, neon city, rain…' } = {}) {
  b.long('idea', idea, { placeholder: example, need: 'Say what it should show.' });
  b.section('Look');
  b.chips('look', 'Art style', LOOKS, { def: 'Dark anime' });
  b.chips('who', 'Character', ['No character', 'My character', 'Describe one'], { def: 'No character' });
  if (b.v.who === 'My character') b.info('attach', 'Add a picture of your character to the chat, so your AI can match it.');
  if (b.v.who === 'Describe one') b.text('person', 'Describe the character', { placeholder: 'Silver hair, blue eyes, black hoodie…' });
  b.multi('colours', 'Main colours', COLOURS, 3);
}
function finish(b) {
  b.section('Finish');
  b.chips('make', 'What do you want?', [NOW, PROMPT], { def: NOW, hint: b.v.make === PROMPT ? 'For Midjourney, Canva or another image AI.' : 'If your AI can\'t make pictures, you get the prompt instead.' });
}
function shots(b, lengths) {
  b.section('Video');
  b.chips('shape', 'Shape', SHAPES, { def: SHAPES[0], hint: b.v.shape === SHAPES[1] ? 'Best for Shorts, TikTok and Reels.' : '' });
  b.select('tool', 'Which video AI?', VIDEO_AIS, { def: 'Not sure yet' });
  if (b.v.tool === 'Another video AI') b.text('other_tool', 'Its name or link', { placeholder: 'https://…' });
  if (lengths) {
    b.range('minutes', 'Video length', lengths.min, lengths.max, lengths.def, lengths.unit);
    b.chips('clip', 'Seconds per clip', ['5', '8', '10', '15'], { def: '8', hint: 'Check how long a clip your plan allows.' });
    const seconds = b.v.minutes * (lengths.unit === 'min' ? 60 : 1), clips = Math.ceil(seconds / Number(b.v.clip));
    b.info('count', `That is about ${clips} clip${clips === 1 ? '' : 's'}.${clips > 25 ? ' Reuse some clips to save credits.' : ''}`);
  }
}
function about(b, label, placeholder, need = 'Tell it what this is about.') { b.long('idea', label, { placeholder, need }); }
function video(b) {
  b.chips('kind', 'What kind of video?', VIDEO_KINDS, { def: VIDEO_KINDS[0] });
  if (b.v.kind === 'Song or music') { b.text('song', 'Artist and song name'); b.text('genre', 'Genre'); b.long('lyrics', 'Lyrics', { placeholder: 'Optional. They go in the description.' }); }
  if (b.v.kind === 'Gaming') b.text('game', 'Which game?');
  if (b.v.kind === 'VRChat') b.text('game', 'World or avatar');
}
const hook = b => b.chips('hook', 'Title style', HOOKS, { def: 'Curious', hint: b.v.hook === HOOKS[4] ? 'Big hook, but the video must deliver it. YouTube can remove misleading titles.' : '' });
const language = b => b.chips('language', 'Language', LANGUAGES, { def: 'English' });

// Communication Studio
const TO = ['Friend', 'Partner', 'Family', 'Group chat or server', 'Mod or staff', 'Work or business', 'Viewer or fan', 'Someone I don\'t know'];
const TONES = ['Kind', 'Calm', 'Friendly', 'Funny', 'Serious', 'Confident', 'Firm but polite', 'Sorry'];
const TALK_PLACES = ['Discord', 'Text message', 'Email', 'Social media', 'Voice call', 'In person'];
const ASK = ['Ask me small questions first', 'Just write it'];
function person(b) {
  b.section('Who');
  b.chips('to', 'Who is it for?', TO, { optional: true });
  b.chips('place', 'Where?', TALK_PLACES, { optional: true });
  if (b.v.to === 'Group chat or server') b.info('group', 'In a group, jokes about people are easy to take the wrong way.');
}
function careful(b, tones = true) {
  b.section('How');
  if (tones) b.multi('tone', 'How should it sound?', TONES, 2);
  b.chips('ask', 'Take it slow?', ASK, { def: ASK[0], hint: b.v.ask === ASK[1] ? '' : 'One question at a time. You can tap an answer or skip.' });
}
function theirs(b) {
  b.chips('source', 'Their message is', ['Text I can paste', 'A screenshot'], { def: 'Text I can paste' });
  if (b.v.source === 'A screenshot') { b.info('shot', 'Add the screenshot to the chat first. Then press the button.'); b.text('me', 'Which name is you?', { placeholder: 'Your name in the screenshot' }); }
  else b.long('theirs', 'Paste their message', { placeholder: 'What they wrote', need: 'Paste their message first.' });
}

// Notifications
function post(b, label, placeholder) {
  about(b, label, placeholder);
  b.text('link', 'Link', { placeholder: 'https://…' });
  b.section('Where');
  b.multi('places', 'Where will you post it?', PLACES, 8, { need: 'Pick where you will post it.' });
  const picked = Object.values(KINDS).filter(k => k.max && (b.v.places || []).includes(k.name));
  if (picked.length) b.info('room', picked.map(k => `${k.name}: ${k.max} characters`).join('\n'));
  b.section('Style');
  b.chips('hook', 'Style', ['Friendly', 'Hype', 'Short and clear', 'Funny', 'Professional'], { def: 'Friendly' });
  b.chips('emoji', 'Emoji', ['None', 'A few', 'Lots'], { def: 'None' });
  if ((b.v.places || []).includes('Discord')) b.chips('ping', 'Discord ping', ['No ping', '@everyone', '@here', 'A role'], { def: 'No ping' });
}

// Bug Fix Studio
const SYSTEMS = ['Windows', 'Linux', 'Mac', 'Phone', 'Website', 'Docker or Pterodactyl', 'Unity', 'Discord bot', 'A game', 'Something else'];
function place(b) {
  b.section('Where'); b.chips('where', 'Where does it happen?', SYSTEMS, { optional: true }); const w = b.v.where;
  if (w === 'Phone') b.chips('phone', 'Which phone?', ['Android', 'iPhone'], { optional: true });
  if (w === 'Docker or Pterodactyl') b.multi('seen', 'What do you see?', ['Exit code', 'Stuck on starting', 'Port or address error', 'Out of memory', 'Install failed'], 5);
  if (w === 'Website') b.text('browser', 'Which browser?');
  if (w && w !== 'Phone') b.text('app', w === 'Something else' ? 'What is it?' : 'App and version', { placeholder: 'Optional' });
}

// Reverse Engineer Studio
/** Shown once before the studio opens. The same points are in knowledge/studios.md, so the AI follows them too. */
export const AGREEMENT = {
  yes: ['Apps you made, apps you have permission for, and open source apps', 'Making a device you own work on your PC', 'Games that shut down years ago and are not coming back'],
  no: ['Games that are still active, or big company games like Rockstar games', 'Malware, backdoors, spying, or stealing data or accounts', 'Cheats, cracks, or getting paid things for free'],
  terms: ['You are responsible for what you do with this studio.', 'NekoSuneProjects is not responsible for your actions or any illegal use.', 'Agreeing does not make something legal. The law and the app\'s terms still apply.'],
};
// Catches well-known active games early. The rules tell the AI to check every other game online.
const ACTIVE = /\b(gta|grand theft auto|rockstar|red dead|fortnite|roblox|minecraft|call of duty|warzone|valorant|league of legends|counter[- ]?strike|cs ?2|cs:?go|apex legends|overwatch|genshin|pubg|world of warcraft|destiny 2|rainbow six|fifa|ea sports fc|rocket league|dota|the sims|vrchat|rust|escape from tarkov)\b/i;
const TARGETS = ['Windows app', 'Linux app', 'Mac app', 'Linux server', 'Docker web app', 'Website', 'New Android app'];
const RIGHTS = ['I made it', 'I have permission', 'It is open source', 'It runs a device I own', 'None of these'];
const BUILD = ['You choose', 'Python', 'JavaScript', 'C#', 'Rust', 'Go'];
function source(b) {
  b.text('name', 'App name', { need: 'Add the app name.' });
  b.chips('rights', 'Why can you use it?', RIGHTS, { need: 'Pick why you can use this app.', hint: b.v.rights === 'It runs a device I own' ? 'You get a new app for your device. It won\'t copy their code or art.' : '' });
  if (b.v.rights === 'None of these') b.block('Get permission from the owner first.');
  b.chips('where', 'Where are the files?', ['In a folder my AI can open', 'I will upload them', 'I don\'t have them yet'], { def: 'In a folder my AI can open', hint: b.v.where === 'I will upload them' ? 'A big app may not fit in a chat. Claude Code or Codex works better.' : '' });
  if (b.v.where === 'In a folder my AI can open') b.text('folder', 'Folder or APK path', { placeholder: 'D:/apps/my-app.apk' });
}

const TWITCH = {
  'Gaming': ['English', 'FirstPlaythrough', 'Casual', 'Competitive', 'Horror', 'Speedrun', 'Coop', 'Retro', 'NoSpoilers', 'FamilyFriendly', 'Chill', 'VTuber'],
  'VRChat': ['English', 'VRChat', 'VR', 'VTuber', 'Furry', 'Anime', 'FullBodyTracking', 'Social', 'Dance', 'Chill', 'LGBTQIAPlus', 'Roleplay'],
  'Music': ['English', 'Music', 'DJ', 'Singing', 'Hardstyle', 'Hardcore', 'EDM', 'SongRequests', 'Producer', 'Anime', 'Chill', 'VTuber'],
  'Just chatting': ['English', 'Chatty', 'Chill', 'Cozy', 'Community', 'QandA', 'Reactions', 'Funny', 'VTuber', 'SafeSpace', 'LGBTQIAPlus', 'MentalHealth'],
  'Art or making': ['English', 'Art', 'Digital', 'Anime', '3D', 'Programming', 'Unity', 'Blender', 'Educational', 'Cozy', 'Chill', 'VTuber'],
};

export const STUDIOS = {
  music: { title: 'Music Studio', note: 'Songs, lyrics, genres, remixes and artwork.', icon: 'note', items: ['music.create', 'music.improve', 'music.remix', 'music.tags', 'image.cover', 'video.music', 'youtube.upload'] },
  image: { title: 'Image Studio', note: 'Anime, characters, thumbnails and covers.', icon: 'image', tasks: {
    thumb: { title: 'Thumbnail', note: 'YouTube picture people click', icon: 'image', send: 'Make my thumbnail', form(b) {
      b.chips('format', 'For', ['Normal video', 'Short'], { def: 'Normal video' });
      b.info('size', b.v.format === 'Short' ? 'Tall 9:16, 1080x1920.' : 'Wide 16:9, 1280x720 or bigger. The bottom-right corner stays clear for the video length.');
      b.text('words', 'Words on the picture', { placeholder: '2 to 4 words work best' });
      picture(b, { idea: 'What is the video about?' }); finish(b); } },
    cover: { title: 'Album cover', note: 'Square art for your song', icon: 'disc', send: 'Make my cover', form(b) {
      b.text('song', 'Song title', { need: 'Add the song title.' }); b.text('artist', 'Artist name on the cover');
      b.info('size', 'Square 1:1. Stores want 3000x3000.');
      picture(b, { idea: 'What is the song about?', example: 'The story, or paste the lyrics' });
      b.multi('more', 'Make a matching set?', ['YouTube thumbnail', 'Video background'], 2); finish(b); } },
    art: { title: 'Character art', note: 'Anime, VTuber and game characters', icon: 'star', send: 'Make my picture', form(b) {
      b.chips('kind', 'What kind?', ['One picture', 'Character sheet', 'Wallpaper'], { def: 'One picture' });
      if (b.v.kind === 'One picture') b.chips('shape', 'Shape', SHAPES, { def: SHAPES[2] });
      if (b.v.kind === 'Wallpaper') b.chips('screen', 'For', ['Computer', 'Phone'], { def: 'Computer' });
      picture(b, { example: 'My character singing on stage…' }); finish(b); } },
    emotes: { title: 'Emote maker', note: 'Twitch and Discord, still or GIF', icon: 'smile', send: 'Make my emotes', brief: emoteBrief, form(b) {
      b.chips('place', 'For', Object.keys(EMOTE_PLACES), { def: 'Twitch' }); b.chips('type', 'What kind?', TYPES, { def: TYPES[0] }); const moving = b.v.type === TYPES[1], most = moving ? MAX_MOVING : MAX_EMOTES;
      b.info('size', EMOTE_PLACES[b.v.place][moving ? 'moving' : 'info']);
      b.section('Character'); b.chips('who', 'Copy the look from', WHO, { def: WHO[0] }); const mine = b.v.who === WHO[0];
      if (mine) b.info('attach', 'Add your own picture to the chat first. It copies the face, hair and outfit. You can add more than one.');
      b.text('person', mine ? 'Anything it must get right?' : 'Describe the character', mine ? { placeholder: 'One blue eye, one green' } : { placeholder: 'Silver hair, cat ears, black hoodie…', need: 'Describe the character.' });
      b.text('outfit', 'Outfit', { placeholder: mine ? 'Empty keeps the outfit in your picture' : 'Black hoodie' }); b.text('extras', 'Extras', { placeholder: 'Headset, chain, glasses' });
      b.section('Emotes'); if (moving) b.long('own', 'What should your GIF do?', { placeholder: 'My character spins, winks, then throws a heart', hint: 'Say it your way. Each new line makes one more GIF.' });
      b.multi('emotes', moving ? 'Or pick ready ones' : 'Pick your emotes', Object.keys(EMOTES), most);
      if (!moving) b.long('own', 'Your own emotes', { placeholder: 'One per line. Name: face and action\nRage quit: angry, throwing a controller' });
      const n = countEmotes(b.v), g = grid(n);
      if (!n) b.miss(moving ? 'Say what your GIF should do, or pick one.' : 'Pick or write at least one emote.'); else if (n > most) b.miss(`Use ${most} emotes at most. You have ${n}.`);
      b.info('count', n && moving ? `${n} moving emote${n === 1 ? '' : 's'}.` : n ? `${n} emote${n === 1 ? '' : 's'}, ${g.columns} across and ${g.rows} down.${n > 9 ? ' Fewer on one sheet come out cleaner.' : ''}` : `Nothing picked yet. ${moving ? '1 or 2' : '4 to 9'} works best.`, 'Sheet');
      b.chips('words', 'Words', LINES, { def: LINES[0] });
      if (moving) {
        b.section('Movement'); b.chips('method', 'How to make it move', METHODS, { def: METHODS[0], hint: b.v.method === METHODS[1] ? 'Best for acting, like a spin or a throw. The face can change a little.' : 'Best for a bounce, shake or sway. For acting, pick Draw each frame.' });
        if (b.v.method === METHODS[1]) b.range('frames', 'Frames', 4, 9, 6, 'frames'); else b.range('frames', 'Frames', 8, 30, 12, 'frames');
        b.chips('speed', 'Speed', Object.keys(SPEEDS), { def: 'Normal' }); b.info('loop', `Repeats every ${Number((b.v.frames / SPEEDS[b.v.speed]).toFixed(1))} seconds. Your AI must be able to run code to save the ${b.v.place === 'Discord stickers' ? 'APNG' : 'GIF'}. ChatGPT and Codex can.`);
      }
      b.section('Look'); b.chips('look', 'Art style', LOOKS, { def: 'Chibi' }); b.chips('edge', 'Outline', Object.keys(EDGES), { def: 'Thick dark line' });
      b.chips('back', 'Background', Object.keys(BACKS), { def: 'See-through', hint: ['White', 'Green'].includes(b.v.back) ? 'Remove it before you upload.' : 'Some AIs can\'t do this. Then pick Green and cut it out.' }); finish(b); } },
    redraw: { title: 'Redraw my drawing', note: 'Your sketch, in a new style', icon: 'pen', send: 'Redraw my drawing', form(b) {
      b.info('attach', 'Add your drawing to the chat first. For paper, take a flat photo in good light.');
      b.chips('from', 'Where did you draw it?', ['On paper', 'In a drawing app', 'As a 3D model'], { def: 'On paper', hint: b.v.from === 'As a 3D model' ? 'Add a screenshot. If it is from Sketchfab and not yours, check its licence.' : '' });
      b.chips('look', 'New art style', LOOKS, { def: 'Bright anime' }); creativity(b, 30);
      b.section('Changes'); b.multi('changes', 'What should change?', ['Background', 'How I look', 'Outfit', 'Colours', 'Light and mood', 'More details', 'Fix hands and faces'], 7, { hint: 'The layout and pose stay the same.' }); const has = x => b.v.changes.includes(x);
      if (has('Background')) b.text('background', 'New background', { placeholder: 'Neon city at night' });
      if (has('How I look')) b.text('me', 'How should you look?', { placeholder: 'Cat ears, silver hair. Or add a second picture' });
      if (has('Outfit')) b.text('outfit', 'New outfit', { placeholder: 'Black hoodie' }); if (has('Colours')) b.multi('colours', 'New colours', COLOURS, 3);
      b.text('keep', 'What must stay the same?', { placeholder: 'The words, the dog on the left' }); b.chips('versions', 'Show me', ['One picture', 'Three, from small to big changes'], { def: 'One picture' }); finish(b); } },
    change: { title: 'Change a picture', note: 'New style, background or colours', icon: 'wand', send: 'Change my picture', form(b) {
      b.info('attach', 'Add your picture to the chat first. Then press the button.');
      b.multi('changes', 'What should change?', ['Art style', 'Background', 'Colours', 'Clean up mistakes', 'Remove text', 'Add text', 'New shape'], 4, { need: 'Pick what should change.' });
      const has = x => (b.v.changes || []).includes(x);
      if (has('Art style')) b.chips('look', 'New art style', LOOKS, { def: 'Dark anime' });
      if (has('Background')) b.text('background', 'New background');
      if (has('Colours')) b.multi('colours', 'New colours', COLOURS, 3);
      if (has('Add text')) b.text('words', 'Words to add');
      if (has('New shape')) b.chips('shape', 'New shape', SHAPES, { def: SHAPES[0] });
      b.text('keep', 'What must stay the same?', { placeholder: 'Face, hair, outfit…' }); finish(b); } },
    brand: { title: 'Channel art', note: 'Banner, logo or profile picture', icon: 'grid', send: 'Make my channel art', form(b) {
      b.chips('kind', 'What do you need?', ['Profile picture', 'YouTube banner', 'Twitch banner', 'Logo'], { def: 'Profile picture' });
      b.info('size', { 'Profile picture': 'Square, and it is shown in a circle. Keep the face in the middle.', 'YouTube banner': 'Wide, 2560x1440. Keep words in the middle, because phones cut the sides.', 'Twitch banner': 'Very wide, 1200x480.', 'Logo': 'Simple shapes that still read when small.' }[b.v.kind]);
      b.text('words', 'Words on it', { placeholder: 'Channel name, or leave empty' }); picture(b); finish(b); } },
    stream: { title: 'Stream screens', note: 'Starting soon, break and ending', icon: 'live', send: 'Make my stream screens', form(b) {
      b.multi('screens', 'Which screens?', ['Starting soon', 'Be right back', 'Ending', 'Offline'], 4, { need: 'Pick at least one screen.' });
      b.info('size', 'Wide 16:9, 1920x1080. They will match each other.'); picture(b); finish(b); } },
  } },
  video: { title: 'Video Studio', note: 'AI videos, animations, scenes and storyboards.', icon: 'film', tasks: {
    music: { title: 'Music video', note: 'Scenes that follow your song', icon: 'note', send: 'Plan my music video', form(b) {
      b.text('song', 'Song title'); b.long('lyrics', 'Lyrics or story', { placeholder: 'Paste the lyrics, or say what happens', need: 'Paste the lyrics or a story.' });
      b.chips('look', 'Look', LOOKS, { def: 'Dark anime' }); shots(b, { min: 1, max: 5, def: 2, unit: 'min' }); } },
    clip: { title: 'Short AI clip', note: 'One strong scene', icon: 'film', send: 'Write my clip prompt', form(b) {
      about(b, 'What happens in the clip?', 'A car drifts through neon rain…'); b.chips('look', 'Look', LOOKS, { def: 'Realistic' });
      b.chips('camera', 'Camera', ['You choose', 'Still', 'Slow push in', 'Follow', 'Orbit', 'Drone'], { def: 'You choose' }); shots(b); } },
    animation: { title: 'Animation', note: 'Anime or cartoon story', icon: 'star', send: 'Write my animation', form(b) {
      about(b, 'What is the story?', 'Two friends find a hidden stage…'); b.chips('look', 'Look', LOOKS.filter(x => x !== 'Realistic'), { def: 'Bright anime' });
      b.chips('talk', 'Talking', ['No talking', 'A narrator', 'Characters talk'], { def: 'No talking' }); shots(b, { min: 10, max: 120, def: 30, unit: 'sec' }); } },
    lyric: { title: 'Lyric video', note: 'Words on screen, in time', icon: 'text', send: 'Plan my lyric video', form(b) {
      b.text('song', 'Song title'); b.long('lyrics', 'Lyrics', { need: 'Paste the lyrics first.' });
      b.chips('motion', 'Words', ['Simple fade', 'One word at a time', 'Karaoke', 'Big and shaking on drops'], { def: 'Simple fade' });
      b.chips('editor', 'Your editor', ['CapCut', 'DaVinci Resolve', 'Premiere Pro', 'After Effects', 'Not sure'], { def: 'Not sure' }); b.chips('shape', 'Shape', SHAPES, { def: SHAPES[0] }); } },
    board: { title: 'Storyboard', note: 'Plan every shot first', icon: 'grid', send: 'Make my storyboard', form(b) {
      about(b, 'What is the video about?', 'The story, start to end'); b.range('count', 'How many shots', 4, 20, 8, 'shots'); b.chips('look', 'Look', LOOKS, { def: 'Dark anime' }); b.chips('shape', 'Shape', SHAPES, { def: SHAPES[0] }); } },
    loop: { title: 'Visualiser loop', note: 'Moving background for a song', icon: 'refresh', send: 'Write my loop', form(b) {
      about(b, 'What should it show?', 'A cosy room, rain on the window…'); b.chips('look', 'Look', LOOKS, { def: 'Dark anime' }); shots(b); } },
  } },
  vrchat: { title: 'VRChat Studio', note: 'Avatars, worlds, shaders, lasers and Unity help.', icon: 'headset', warn: VRCHAT_WARNING, items: ['build', 'video', 'audio', 'parts', 'rank', 'avatar', 'world', 'shader', 'vfx', 'screen', 'udon.feature', 'udon.menu', 'sell', 'publish', 'docs', 'help', 'event', 'group'], tasks: {
    ...WORLD_TASK, ...VFX_TASKS, ...VRCHAT_MORE,
    rank: { title: 'Avatar rank check', note: 'Why is it Very Poor?', icon: 'chart', send: 'Help me improve it', form(b) {
      b.chips('platform', 'For', ['PC', 'Quest'], { def: 'PC', hint: b.v.platform === 'Quest' ? 'Quest limits also count for phones.' : '' });
      for (const [id, s] of Object.entries(STATS)) b.text(id, s.name, { placeholder: 'From the VRChat SDK' });
      const typed = Object.keys(STATS).some(id => b.v[id]?.trim());
      b.info('rank', rankText(b.v.platform, b.v), 'Result');
      if (!typed) b.miss('Type at least one number.');
      b.chips('goal', 'I want', RANKS.slice(0, 4), { def: 'Good' }); b.multi('tools', 'I have', ['Blender', 'Unity', 'Only the avatar, no source file'], 3); } },
    avatar: { title: 'Avatar page', note: 'Name, description and tags', icon: 'star', send: 'Write my avatar page', form(b) {
      about(b, 'What is the avatar like?', 'Cat girl, silver hair, glowing hoodie'); b.text('name', 'Avatar name'); b.multi('features', 'It has', ['Toggles', 'Outfits', 'Face tracking', 'Full-body ready', 'Quest version', 'Dances', 'Sounds'], 7);
      b.chips('from', 'Where is it from?', ['I made it', 'I bought it', 'Someone made it for me'], { def: 'I made it', hint: b.v.from === 'I made it' ? '' : 'Check that the seller lets you upload it as public.' });
      if (b.v.from !== 'I made it') b.text('credit', 'Who made it?'); b.multi('need', 'What do you need?', ['Name ideas', 'Description', 'Tags', 'Shop page text'], 4, { need: 'Pick what you need.' }); } },
    world: { title: 'World page', note: 'Description, tags and signs', icon: 'grid', send: 'Write my world page', form(b) {
      about(b, 'What is the world?', 'A rooftop club with live music'); b.text('name', 'World name'); b.chips('kind', 'Kind', ['Hangout', 'Club', 'Game', 'Horror', 'Music video', 'Avatar world', 'Other'], { def: 'Hangout' });
      if (b.v.kind === 'Horror') b.info('warn', 'Say if it has flashing lights or jump scares.'); b.multi('need', 'What do you need?', ['Name ideas', 'Description', 'Tags', 'Rules sign', 'Credits sign', 'How to play'], 6, { need: 'Pick what you need.' }); } },
    event: { title: 'Event plan', note: 'Party, show or meetup', icon: 'bell', send: 'Plan my event', form(b) {
      about(b, 'What is the event?', 'DJ night with two guests'); b.text('when', 'When?', { placeholder: 'Friday 8pm UK time' }); b.chips('kind', 'Kind', ['Music or DJ', 'Dance', 'Meetup', 'Game night', 'Photo shoot', 'Roleplay'], { def: 'Meetup' });
      b.chips('join', 'Who can join?', ['Anyone', 'Group members', 'Friends'], { def: 'Group members' }); b.multi('need', 'What do you need?', ['Event text', 'Discord post', 'Timetable', 'Staff jobs', 'Rules', 'Reminder post'], 6, { need: 'Pick what you need.' }); } },
    help: { title: 'Unity and Blender help', note: 'Fix it one step at a time', icon: 'gear', send: 'Help me fix it', form(b) {
      b.long('problem', 'What is wrong?', { placeholder: 'My hair clips through my body…', need: 'Say what is wrong.' }); b.chips('app', 'In', ['Unity', 'Blender', 'In VRChat', 'Not sure'], { def: 'Unity' });
      b.multi('area', 'It is about', ['Upload error', 'Toggles', 'PhysBones', 'Face or lip sync', 'Textures or shader', 'Weight paint', 'Quest version', 'Pink materials'], 4); b.text('version', 'App and SDK version', { placeholder: 'Optional' });
      b.chips('pace', 'How should it help?', PACE, { def: PACE[0] }); } },
    group: { title: 'Group and bio', note: 'Group page, posts and your bio', icon: 'chat', send: 'Write it', form(b) { about(b, 'What is it about?', 'A chill music group'); b.multi('need', 'What do you need?', ['Group description', 'Group rules', 'Group post', 'My bio', 'Status ideas'], 5, { need: 'Pick what you need.' }); } },
  } },
  youtube: { title: 'YouTube Studio', note: 'Titles, Shorts, thumbnails, descriptions and tags.', icon: 'youtube', items: ['upload', 'shorts', 'live', 'improve', 'image.thumb', 'channel', 'playlist', 'stats', 'post', 'ideas', 'comments'], tasks: {
    upload: { title: 'Upload package', note: 'Title, description, tags', icon: 'upload', send: 'Write my upload package', form(b) {
      about(b, 'What is the video about?', 'What happens, and the best moment'); video(b);
      b.section('Title and extras'); hook(b); b.range('titles', 'Title choices', 1, 10, 5, 'titles');
      b.multi('extras', 'Also write', ['Chapters', 'Pinned comment', 'Hashtags', 'Community post', 'End screen idea'], 5); 
      if ((b.v.extras || []).includes('Chapters')) b.long('times', 'What happens when?', { placeholder: '0:00 intro\n1:20 first drop', need: 'Add the times, so the chapters are right.' });
      b.text('links', 'Links to add', { placeholder: 'Optional' }); language(b); } },
    shorts: { title: 'YouTube Shorts', note: 'Vertical short-form content', icon: 'phone', send: 'Write my Short', form(b) {
      about(b, 'What is the Short about?', 'The one moment people should see');
      b.chips('start', 'What do you have?', ['Only an idea', 'A finished Short', 'A long video to cut'], { def: 'Only an idea' });
      if (b.v.start === 'A long video to cut') b.long('times', 'Best moments and times', { placeholder: '2:14 funny fail\n5:40 big drop' });
      b.range('seconds', 'Length', 10, 180, 30, 'sec', { hint: b.v.seconds > 60 ? 'Over 1 minute: a copyright claim can block the Short.' : '' });
      hook(b); b.multi('extras', 'Also write', b.v.start === 'A finished Short' ? ['Words on screen', 'Hashtags', 'Pinned comment'] : ['Script', 'Words on screen', 'Hashtags', 'Pinned comment'], 4); language(b); } },
    live: { title: 'Live stream', note: 'Live title and notifications', icon: 'live', send: 'Write my live package', form(b) {
      about(b, 'What will you do live?', 'Playing new songs and taking requests'); b.text('when', 'When?', { placeholder: 'Friday 8pm UK time' }); hook(b);
      b.multi('extras', 'Also write', ['Description', 'Tags', 'Go-live post', 'Waiting-room text', 'Chat rules'], 5); language(b); } },
    improve: { title: 'Edit a current video', note: 'Better title, description, tags (SEO)', icon: 'search', send: 'Improve my video', form(b) {
      b.text('title', 'Title now', { need: 'Add the title it has now.' }); about(b, 'What is really in the video?', 'So the new words stay true');
      b.long('old', 'Description and tags now', { placeholder: 'Optional' });
      b.multi('problem', 'What is wrong?', ['Few views', 'Few clicks', 'People leave early', 'Old information', 'Not found in search', 'Bad spelling'], 3);
      if ((b.v.problem || []).includes('People leave early')) b.text('drop', 'When do they leave?', { placeholder: 'Around 0:25' });
      b.multi('change', 'What can change?', ['Title', 'Description', 'Tags', 'Thumbnail idea', 'Chapters'], 5); hook(b); language(b); } },
    channel: { title: 'Channel setup', note: 'Branding and channel details', icon: 'grid', send: 'Set up my channel', form(b) {
      b.text('channel', 'Channel name'); about(b, 'What do you make?', 'Songs, VRChat videos, streams…');
      b.multi('need', 'What do you need?', ['Channel description', 'Name ideas', 'Channel keywords', 'Banner idea', 'Trailer script', 'Home page layout'], 6, { need: 'Pick what you need.' }); language(b); } },
    playlist: { title: 'Playlists', note: 'Names and descriptions', icon: 'list', send: 'Write my playlists', form(b) {
      b.long('idea', 'Your videos', { placeholder: 'One title per line', need: 'Paste your video titles.' }); b.chips('sort', 'Group them by', ['You choose', 'Topic', 'Mood', 'Genre', 'Series'], { def: 'You choose' }); language(b); } },
    stats: { title: 'Analytics help', note: 'Understand video performance', icon: 'chart', send: 'Explain my numbers', form(b) {
      b.chips('source', 'Your numbers are', ['Text I can type', 'A screenshot'], { def: 'Text I can type' });
      if (b.v.source === 'A screenshot') b.info('shot', 'Add the YouTube Studio screenshot to the chat first.'); else b.long('numbers', 'Your numbers', { placeholder: 'Views, impressions, click rate, watch time', need: 'Add your numbers first.' });
      b.chips('want', 'I want more', ['Clicks', 'Watch time', 'Subscribers', 'Just explain it'], { def: 'Just explain it' }); } },
    post: { title: 'Community post', note: 'Posts and polls', icon: 'chat', send: 'Write my post', form(b) {
      about(b, 'What do you want to say?', 'New song this Friday'); b.chips('kind', 'Kind', ['Text', 'Poll', 'With a picture'], { def: 'Text' });
      if (b.v.kind === 'Poll') b.range('answers', 'Answers', 2, 5, 4, 'answers'); language(b); } },
    ideas: { title: 'Video ideas', note: 'What to make next', icon: 'bulb', send: 'Give me ideas', form(b) {
      about(b, 'What is your channel about?', 'Music, VRChat, gaming…'); b.chips('kind', 'For', ['Long videos', 'Shorts', 'Live streams', 'A series'], { def: 'Long videos' }); b.range('count', 'How many', 3, 20, 8, 'ideas'); } },
    comments: { title: 'Answer comments', note: 'Kind, calm replies', icon: 'reply', send: 'Write my replies', form(b) {
      b.long('theirs', 'Paste the comments', { need: 'Paste a comment first.' }); b.chips('tone', 'Sound', ['Friendly', 'Funny', 'Calm', 'Firm but polite'], { def: 'Friendly' }); } },
  } },
  twitch: { title: 'Twitch Studio', note: 'Stream titles, games, tags and go-live alerts.', icon: 'twitch', tasks: {
    title: { title: 'Title and tags', note: 'Get people to click your stream', icon: 'text', send: 'Write my titles and tags', form(b) {
      b.chips('kind', 'What are you streaming?', Object.keys(TWITCH), { def: 'Gaming' });
      if (['Gaming', 'Music', 'Art or making'].includes(b.v.kind)) b.text('game', b.v.kind === 'Gaming' ? 'Which game?' : 'Twitch category', { placeholder: { Gaming: 'Game name', Music: 'Music, DJs…' }[b.v.kind] || 'Art, Software and Game Development…' });
      about(b, 'What will happen on stream?', 'First time playing, chat picks my skin');
      b.section('Title'); b.chips('hook', 'Title style', [...HOOKS, 'Chill', 'Challenge'], { def: 'Curious', hint: b.v.hook === HOOKS[4] ? 'Big hook, but it must really happen on stream.' : 'Up to 140 characters. The first words matter most.' });
      b.range('titles', 'Title choices', 3, 10, 5, 'titles');
      b.section('Tags'); b.multi('tags', 'Tags', TWITCH[b.v.kind], 10, { hint: 'Twitch allows 10. Your AI fills any you leave.' }); b.text('more_tags', 'Your own tags', { placeholder: 'No spaces, 25 letters at most' }); } },
    alert: { title: 'Go-live alert', note: 'The message followers get', icon: 'bell', send: 'Write my alerts', form(b) {
      about(b, 'What are you doing live?', 'New game, first try'); b.text('link', 'Your Twitch name or link'); b.chips('hook', 'Style', ['Friendly', 'Hype', 'Funny', 'Chill'], { def: 'Friendly' });
      b.multi('places', 'Also write it for', PLACES.filter(p => p !== 'Email'), 7); } },
    clips: { title: 'Clip titles', note: 'Names for your best moments', icon: 'film', send: 'Name my clips', form(b) { b.long('idea', 'What happens in each clip?', { placeholder: 'One clip per line', need: 'Say what happens in the clip.' }); hook(b); } },
    about: { title: 'Channel page', note: 'Bio, panels and chat rules', icon: 'grid', send: 'Write my page', form(b) {
      about(b, 'Tell viewers about you', 'What you stream and when'); b.multi('need', 'What do you need?', ['Bio', 'About panel', 'Schedule', 'Chat rules', 'Donation panel', 'Chat commands'], 6, { need: 'Pick what you need.' }); } },
    plan: { title: 'Stream plan', note: 'What to do, hour by hour', icon: 'list', send: 'Plan my stream', form(b) { about(b, 'What do you want to do?', 'Play a game, then sing'); b.range('hours', 'Length', 1, 8, 3, 'hours'); b.multi('add', 'Add', ['Chat games', 'Breaks', 'Raid at the end', 'Clip moments', 'Topics to talk about'], 5); } },
  } },
  discord: { title: 'Discord Studio', note: 'Server setup, rules, welcomes and events.', icon: 'hash', tasks: {
    setup: { title: 'Plan my server', note: 'Channels, roles and permissions', icon: 'grid', send: 'Plan my server', form(b) {
      about(b, 'What is the server for?', 'My music and streams'); b.chips('size', 'How big?', ['Just friends', 'Up to 100', '100 to 1,000', 'More than 1,000'], { def: 'Up to 100' }); b.chips('state', 'It is', ['New', 'Already running'], { def: 'New' });
      if (b.v.state === 'Already running') b.long('now', 'Channels and roles now', { placeholder: 'One per line' });
      b.multi('need', 'What do you need?', ['Channel list', 'Roles', 'Who can do what', 'Safety settings', 'Onboarding questions', 'Bots to look for'], 6, { need: 'Pick what you need.' }); } },
    rules: { title: 'Rules', note: 'Short, clear and fair', icon: 'list', send: 'Write my rules', form(b) {
      b.text('server', 'Server name'); b.range('count', 'How many rules', 3, 12, 7, 'rules'); b.multi('topics', 'Must cover', ['Be kind', 'No spam', 'No adverts', 'Adult content', 'Privacy', 'Voice chat', 'Self-promotion', 'Spoilers', 'Arguments'], 9);
      b.chips('tone', 'Sound', ['Friendly', 'Serious', 'Funny'], { def: 'Friendly' }); b.chips('punish', 'What happens if someone breaks one?', ['Warn, mute, then ban', 'Staff decide', 'Leave it out'], { def: 'Warn, mute, then ban' }); } },
    welcome: { title: 'Welcome message', note: 'First thing people read', icon: 'heart', send: 'Write my welcome', form(b) { b.text('server', 'Server name'); about(b, 'What should new people know?', 'Pick roles, say hi, read the rules'); b.multi('where', 'Where?', ['Welcome channel', 'Private message', 'Server description'], 3); b.chips('tone', 'Sound', ['Friendly', 'Serious', 'Funny'], { def: 'Friendly' }); } },
    event: { title: 'Event or news', note: 'Posts that people read', icon: 'bell', send: 'Write my post', form(b) {
      b.chips('kind', 'What is it?', ['Event', 'News', 'Giveaway', 'Poll'], { def: 'Event' }); about(b, 'What is happening?', 'Movie night in voice chat');
      if (b.v.kind === 'Event') { b.text('when', 'When?', { placeholder: 'Friday 8pm UK time' }); b.text('place', 'Where?', { placeholder: 'Channel or link' }); }
      if (b.v.kind === 'Giveaway') { b.text('prize', 'Prize'); b.text('ends', 'When does it end?'); } if (b.v.kind === 'Poll') b.range('answers', 'Answers', 2, 10, 4, 'answers');
      b.chips('ping', 'Ping', ['No ping', '@everyone', '@here', 'A role'], { def: 'No ping' }); } },
    mod: { title: 'Mod reply', note: 'Calm words for hard moments', icon: 'reply', send: 'Write my mod reply', form(b) {
      b.long('happened', 'What happened?', { placeholder: 'What they did, and what you did', need: 'Say what happened.' }); b.chips('action', 'You want to', ['Warn', 'Mute', 'Kick or ban', 'Calm it down', 'Answer an appeal', 'Say sorry'], { def: 'Warn' });
      b.chips('where', 'Where?', ['Private message', 'In the channel', 'Ticket'], { def: 'Private message', hint: b.v.where === 'In the channel' ? 'Telling someone off in public can make it worse.' : '' }); } },
    bot: { title: 'Bot ideas', note: 'Commands and what they say', icon: 'code', send: 'Plan my bot', form(b) { about(b, 'What should the bot do?', 'Post when I go live, give roles'); b.multi('need', 'What do you need?', ['Command list', 'What the bot says', 'A build prompt for Claude Code or Codex', 'Permissions it needs'], 4, { need: 'Pick what you need.' }); } },
  } },
  talk: { title: 'Communication Studio', note: 'Turn what you are trying to say into the right words.', icon: 'chat', items: ['say', 'check', 'understand', 'reply', 'repair', 'grammar.word'], tasks: {
    say: { title: 'Say what I mean', note: 'Correct my words to what I mean', icon: 'pen', send: 'Find my right words', form(b) {
      b.long('mine', 'Say it your way', { placeholder: 'Wrong words and spelling are fine', need: 'Write it your way first.' });
      b.text('mean', 'What are you trying to say?', { placeholder: 'Optional. A few words, or an example' });
      b.multi('hard', 'What is hard?', ['I can\'t find the word', 'It comes out wrong', 'People take it the wrong way', 'It is too long', 'I don\'t know how to start'], 3); person(b); careful(b); } },
    check: { title: 'Check before I send', note: 'Could it upset someone?', icon: 'check', send: 'Check my message', form(b) { b.long('mine', 'Your message', { need: 'Paste your message first.' }); b.text('mean', 'What do you really mean?', { placeholder: 'Optional. A few words' }); person(b); careful(b, false); } },
    understand: { title: 'What do they mean?', note: 'Their words, made simple', icon: 'search', send: 'Explain it to me', form(b) { theirs(b); b.text('stuck', 'Which part is hard?', { placeholder: 'Optional' }); } },
    reply: { title: 'Help me reply', note: 'Understand it, then answer', icon: 'reply', send: 'Help me reply', form(b) { theirs(b); b.long('mine', 'What do you want to say?', { placeholder: 'Any words are fine. Or leave it empty' }); person(b); careful(b); } },
    repair: { title: 'Fix a mix-up', note: 'It came out wrong', icon: 'heart', send: 'Help me fix it', form(b) { b.long('mine', 'What did you say?', { placeholder: 'As close as you remember', need: 'Write what you said.' }); b.text('mean', 'What did you mean?'); b.text('happened', 'What did they do?', { placeholder: 'Got upset, left, blocked me…' }); person(b); careful(b, false); } },
  } },
  grammar: { title: 'Grammar Studio', note: 'Fix spelling and grammar, find better words.', icon: 'edit', tasks: {
    fix: { title: 'Fix spelling and grammar', note: 'Same words, no mistakes', icon: 'check', send: 'Fix my text', form(b) {
      b.long('mine', 'Your text', { placeholder: 'Type it any way you can', need: 'Paste your text first.' });
      b.chips('kind', 'What is it for?', ['A message', 'An email', 'YouTube or Twitch', 'Song lyrics', 'Work or school'], { def: 'A message', hint: b.v.kind === 'Song lyrics' ? 'Slang, rhymes and line breaks stay.' : '' });
      b.chips('strength', 'How much can change?', ['Only fix mistakes', 'Make it clearer too'], { def: 'Only fix mistakes' });
      b.chips('why', 'Show what changed?', ['Yes, short', 'No'], { def: 'Yes, short' }); } },
    rewrite: { title: 'Say it better', note: 'Clearer or stronger words', icon: 'pen', send: 'Write it better', form(b) {
      b.long('mine', 'Your text', { need: 'Paste your text first.' }); b.multi('want', 'Make it', ['Clearer', 'Stronger', 'Simpler', 'Shorter', 'Kinder', 'More professional', 'More friendly', 'Funnier'], 3, { need: 'Pick how it should change.' });
      b.range('count', 'Versions', 1, 4, 2, 'versions'); } },
    learn: { title: 'Explain my mistakes', note: 'Short tips you can use again', icon: 'bulb', send: 'Explain my mistakes', form(b) {
      b.long('mine', 'Your text', { need: 'Paste your text first.' }); b.range('count', 'How many tips', 1, 5, 3, 'tips'); } },
    word: { title: 'Word help', note: 'Meaning and how to say it', icon: 'sound', send: 'Help with this word', form(b) {
      b.text('word', 'Which word?', { placeholder: 'Guess the spelling, or describe it', need: 'Type a word, or describe it.' }); b.multi('need', 'What do you need?', ['What it means', 'How to say it', 'How to spell it', 'An easier word', 'A stronger word'], 5); } },
    short: { title: 'Make it short', note: 'Long text in a few lines', icon: 'list', send: 'Make it short', form(b) {
      b.long('theirs', 'Paste the long text', { need: 'Paste the text first.' }); b.range('lines', 'How many lines', 1, 6, 3, 'lines'); b.chips('want', 'I need', ['The main point', 'What I must do', 'Both'], { def: 'Both' }); } },
    language: { title: 'Another language', note: 'Natural, not word for word', icon: 'text', send: 'Put it in that language', form(b) {
      b.long('mine', 'Your text', { need: 'Paste your text first.' }); b.chips('to', 'Into', [...LANGUAGES, 'Another one'], { def: 'English' }); if (b.v.to === 'Another one') b.text('other', 'Which language?', { need: 'Type the language.' });
      b.chips('tone', 'Sound', ['Friendly', 'Polite', 'Same as mine'], { def: 'Same as mine' }); } },
  } },
  fix: { title: 'Bug Fix Studio', note: 'What went wrong, and how to fix it step by step.', icon: 'bug', tasks: {
    error: { title: 'I have an error', note: 'Paste it or show a screenshot', icon: 'bug', send: 'Help me fix it', form(b) {
      b.chips('source', 'The error is', ['Text I can paste', 'A screenshot'], { def: 'Text I can paste' });
      if (b.v.source === 'A screenshot') b.info('shot', 'Add the screenshot to the chat first. Then press the button.'); else b.long('error', 'Paste the error', { placeholder: 'All of it, even if it looks messy', need: 'Paste the error first.' });
      b.info('secret', 'Hide passwords, tokens and keys first.'); place(b); b.text('doing', 'What were you doing?', { placeholder: 'I pressed Start' }); b.text('changed', 'What changed before it broke?', { placeholder: 'Optional. An update, a new setting…' }); pace(b); } },
    broken: { title: 'It just does not work', note: 'No error to show', icon: 'search', send: 'Help me find it', form(b) { b.long('problem', 'What is wrong?', { placeholder: 'It opens, then closes', need: 'Say what is wrong.' }); b.text('expect', 'What should happen?'); place(b); b.chips('since', 'Did it work before?', ['Yes', 'No, never', 'Not sure'], { def: 'Yes' }); b.multi('tried', 'I already tried', ['Restart', 'Reinstall', 'Update', 'Another device', 'Nothing yet'], 5); b.chips('ask', 'Take it slow?', ASK, { def: ASK[0] }); pace(b); } },
    log: { title: 'Read my log', note: 'Find the line that matters', icon: 'list', send: 'Read my log', form(b) { b.long('error', 'Paste the log', { need: 'Paste the log first.' }); b.info('secret', 'Hide passwords, tokens and keys first.'); place(b); b.chips('want', 'I want', ['What went wrong', 'What to do', 'Both'], { def: 'Both' }); } },
    report: { title: 'Bug report', note: 'Tell the maker, clearly', icon: 'pen', send: 'Write my bug report', form(b) { b.text('app', 'Which app?', { need: 'Add the app name.' }); b.long('problem', 'What is wrong?', { need: 'Say what is wrong.' }); b.long('steps', 'How do you make it happen?', { placeholder: '1. Open it\n2. Press Play' }); b.chips('to', 'Where will you send it?', ['GitHub', 'Discord', 'Email', 'Support form'], { def: 'GitHub' }); } },
  } },
  reverse: { title: 'Reverse Engineer Studio', note: 'Turn an Android app into a PC app, server or web app.', icon: 'code', tasks: {
    convert: { title: 'Convert an app', note: 'APK to PC, server or Docker', icon: 'box', send: 'Convert my app', form(b) {
      source(b); b.section('Build');
      b.chips('target', 'Turn it into', TARGETS, { need: 'Pick what to turn it into.' });
      const t = b.v.target;
      if (/app$/.test(t || '') && t !== 'Docker web app') b.chips('window', 'How should it open?', ['Normal window', 'Small tray app', 'Terminal'], { def: 'Normal window' });
      if (['Linux server', 'Docker web app'].includes(t)) { b.chips('reach', 'Who can reach it?', ['Only this machine', 'My home network', 'The internet'], { def: 'Only this machine', hint: b.v.reach === 'The internet' ? 'It will need a login and https.' : '' }); }
      b.multi('parts', 'What must work?', ['Everything', 'Main features', 'Bluetooth', 'Wi-Fi control', 'Saved settings', 'Same look, own artwork'], 5);
      b.chips('language', 'Build it with', BUILD, { def: 'You choose' }); b.long('idea', 'Anything else?', { placeholder: 'What to add, change or leave out' });
      b.chips('first', 'Start with', ['Read all files, then show me a plan', 'Read all files, then build it'], { def: 'Read all files, then show me a plan' }); } },
    read: { title: 'Read an app', note: 'Every file, explained simply', icon: 'search', send: 'Read my app', form(b) {
      source(b); b.section('Report'); b.multi('want', 'What do you want to know?', ['How it works', 'Screens and features', 'What it connects to', 'What data it takes', 'Is it safe?', 'Can it be converted?'], 6); } },
    device: { title: 'Control my device', note: 'Lights and gadgets on PC', icon: 'bulb', send: 'Help me control it', form(b) {
      b.text('device', 'Which device?', { placeholder: 'LED strip, lamp, fan…', need: 'Add the device.' }); b.chips('owner', 'Is it yours?', ['Yes', 'No'], { need: 'Say if the device is yours.' }); if (b.v.owner === 'No') b.block('This only works for devices you own.');
      b.text('name', 'Its phone app'); b.chips('link', 'How does it connect?', ['Bluetooth', 'Wi-Fi', 'USB', 'Not sure'], { def: 'Not sure' });
      b.chips('target', 'Control it from', TARGETS.slice(0, 6), { def: 'Windows app' }); b.multi('features', 'What should it do?', ['On and off', 'Colours', 'Brightness', 'Effects', 'Timers', 'React to music', 'React to my stream'], 7); b.chips('language', 'Build it with', BUILD, { def: 'You choose' }); } },
    game: { title: 'Bring back a dead game', note: 'Community server for a closed game', icon: 'pad', send: 'Plan my game server', form(b) {
      b.text('game', 'Game name', { need: 'Add the game name.' });
      if (ACTIVE.test(b.v.game)) b.block('This game or company is still active, so it is not allowed here.');
      b.chips('closed', 'When did it shut down?', ['Still online', 'Less than 3 years ago', '3 years ago or more', 'Not sure'], { need: 'Say when it shut down.', hint: b.v.closed === 'Not sure' ? 'Your AI will look it up first.' : '' });
      if (b.v.closed === 'Still online') b.block('Games that are still online are not allowed here.');
      if (b.v.closed === 'Less than 3 years ago') b.block('It has to be closed for 3 years or more.');
      b.chips('company', 'The company', ['Closed too', 'Still open', 'Still open, and gave permission', 'Not sure'], { need: 'Say if the company is still open.' });
      if (b.v.company === 'Still open') b.block('The company is still open, so you need its permission.');
      b.chips('copy', 'Do you have your own copy?', ['Yes', 'No'], { need: 'Say if you have your own copy.' }); if (b.v.copy === 'No') b.block('You need your own copy. This studio can\'t get you one.');
      b.section('Build'); b.multi('need', 'What do you need?', ['Study how it connects', 'New server', 'Patcher to join my server', 'Accounts and login', 'Lobby and matches', 'Admin tools'], 6, { need: 'Pick what you need.' });
      if ((b.v.need || []).includes('Patcher to join my server')) b.info('patch', 'The patcher changes the player\'s own copy. It won\'t include the game files.');
      b.chips('target', 'Run the server on', ['Linux server', 'Windows app', 'Docker'], { def: 'Docker' }); b.chips('language', 'Build it with', BUILD, { def: 'You choose' }); b.long('idea', 'What do you have so far?', { placeholder: 'Files, notes, what already works' }); } },
  } },
  notify: { title: 'Notifications', note: 'Email and social announcements.', icon: 'mail', tasks: {
    song: { title: 'New song', note: 'Tell people it is out', icon: 'note', send: 'Write my posts', form(b) { b.text('song', 'Artist and song name'); post(b, 'What is the song about?', 'A frenchcore love song about Paris'); } },
    video: { title: 'New video', note: 'Share your upload', icon: 'youtube', send: 'Write my posts', form: b => post(b, 'What is the video about?', 'The best moment in it') },
    live: { title: 'Going live', note: 'Now or later', icon: 'live', send: 'Write my posts', form(b) { b.text('when', 'When?', { placeholder: 'Now, or Friday 8pm UK time' }); post(b, 'What are you doing live?', 'Playing new songs'); } },
    news: { title: 'News or update', note: 'Changes, breaks and events', icon: 'bell', send: 'Write my posts', form: b => post(b, 'What is the news?', 'No stream this week, back on Monday') },
    email: { title: 'Email', note: 'Subject and message', icon: 'mail', send: 'Write my email', form(b) { about(b, 'What is the email about?', 'Ask a label to listen to my song'); b.text('to', 'Who is it for?'); b.chips('hook', 'Style', ['Friendly', 'Professional', 'Short and clear'], { def: 'Professional' }); } },
  } },
  ...MORE,
  model: MODEL,
  udon: { ...UDON, warn: VRCHAT_WARNING },
  settings: { title: 'Settings', note: 'Your names, reading size, and each studio.', icon: 'gear' },
};

/** The main menu in groups, so a long list is easier to read. */
export const GROUPS = { Create: ['music', 'image', 'video', 'model', 'vrchat', 'subtitle'], Post: ['release', 'youtube', 'twitch', 'discord', 'notify', 'shop'], Words: ['talk', 'grammar', 'read'], Build: ['code', 'udon', 'fix', 'reverse'], Everyday: ['planner', 'safety', 'settings'] };

const MUSIC_KEYS = STUDIOS.music.items.filter(k => k.startsWith('music.'));
/** Cards in one studio, as full keys such as "youtube.upload". */
export const itemsOf = id => (STUDIOS[id].items || Object.keys(STUDIOS[id].tasks || {})).map(k => k.includes('.') ? k : `${id}.${k}`);
export const STUDIO_KEYS = Object.keys(STUDIOS).filter(k => STUDIOS[k].tasks).flatMap(id => Object.keys(STUDIOS[id].tasks).map(t => `${id}.${t}`));
export const ALL_KEYS = [...MUSIC_KEYS, ...STUDIO_KEYS];
export const taskOf = key => { const [studio, task] = key.split('.'); return STUDIOS[studio]?.tasks?.[task]; };

// ---- Settings. Each studio has its own page. ----
// A setting with the same id as a form field is that field's starting value. Nothing picked means each form keeps its own.
const start = { optional: true };
export const SETTINGS = {
  general: { title: 'General', form(b) {
    b.section('General'); b.text('name', 'What should your AI call you?', { placeholder: 'Optional' });
    b.chips('size', 'Text size', ['Normal', 'Big', 'Very big'], { def: 'Normal' });
    b.chips('answers', 'Answers', ['Normal', 'Short lines'], { def: 'Normal', hint: 'Short lines: small words, one point per line.' });
    b.chips('spelling', 'Spelling', ['British', 'American', 'No preference'], { def: 'No preference' }); } },
  // The artist name, music AI and plan come from the song form in options.js.
  music: { title: 'Music', form(b) { b.section('New songs'); b.chips('language', 'Lyrics language', LANGUAGES, start); b.chips('clean', 'Lyrics', ['Clean', 'Mild language is fine', 'Explicit is fine'], start); } },
  image: { title: 'Image', form(b) { b.section('New pictures'); b.chips('look', 'Art style', LOOKS, start); b.multi('colours', 'Main colours', COLOURS, 3); b.chips('who', 'Character', ['No character', 'My character', 'Describe one'], start);
    if (b.v.who === 'Describe one') b.text('person', 'Describe the character', { placeholder: 'Silver hair, blue eyes, black hoodie…' }); b.chips('make', 'What do you want?', [NOW, PROMPT], start); } },
  video: { title: 'Video', form(b) { b.section('New videos'); b.chips('look', 'Look', LOOKS, start); b.chips('shape', 'Shape', SHAPES, start); b.select('tool', 'Which video AI?', VIDEO_AIS, { def: 'Not sure yet' });
    if (b.v.tool === 'Another video AI') b.text('other_tool', 'Its name or link'); b.chips('clip', 'Seconds per clip', ['5', '8', '10', '15'], start); } },
  vrchat: { title: 'VRChat', form(b) { b.section('New projects'); b.chips('platform', 'Avatars for', ['PC', 'Quest'], start); b.chips('goal', 'Rank I want', RANKS.slice(0, 4), start); b.chips('pace', 'How should it help?', PACE, start); } },
  youtube: { title: 'YouTube', form(b) { b.section('Your channel'); b.text('channel', 'Channel name'); b.text('links', 'Links to add', { placeholder: 'They go in every description' }); b.section('New uploads'); b.chips('kind', 'What kind of video?', VIDEO_KINDS, start); b.chips('hook', 'Title style', HOOKS, start); b.chips('language', 'Language', LANGUAGES, start); } },
  twitch: { title: 'Twitch', form(b) { b.section('Your channel'); b.text('link', 'Your Twitch name or link'); b.section('New streams'); b.chips('kind', 'What are you streaming?', Object.keys(TWITCH), start);
    if (b.v.kind) b.multi('tags', 'Tags you always use', TWITCH[b.v.kind], 10); b.text('more_tags', 'Your own tags', { placeholder: 'No spaces, 25 letters at most' }); } },
  discord: { title: 'Discord', form(b) { b.section('Your server'); b.text('server', 'Server name'); b.chips('tone', 'Sound', ['Friendly', 'Serious', 'Funny'], start); b.chips('ping', 'Ping', ['No ping', '@everyone', '@here', 'A role'], start); } },
  talk: { title: 'Communication', form(b) { b.section('New messages'); b.multi('tone', 'How should it sound?', TONES, 2); b.chips('ask', 'Take it slow?', ASK, { def: ASK[0] }); b.chips('place', 'Where do you talk most?', TALK_PLACES, start); } },
  grammar: { title: 'Grammar', form(b) { b.section('New text'); b.chips('strength', 'How much can change?', ['Only fix mistakes', 'Make it clearer too'], start); b.chips('why', 'Show what changed?', ['Yes, short', 'No'], start); } },
  fix: { title: 'Bug Fix', form(b) { b.section('New problems'); b.chips('where', 'Where do you need help most?', SYSTEMS, start); b.chips('pace', 'How should it help?', PACE, start); } },
  reverse: { title: 'Reverse', form(b) { b.section('New projects'); b.chips('target', 'Turn it into', TARGETS, start); b.chips('language', 'Build it with', BUILD, start); } },
  notify: { title: 'Notifications', form(b) { b.section('New posts'); b.multi('places', 'Where do you post?', PLACES, 8); b.text('link', 'Your main link', { placeholder: 'https://…' }); b.chips('emoji', 'Emoji', ['None', 'A few', 'Lots'], start); } },
  ...MORE_SETTINGS,
  model: MODEL_SETTINGS,
  udon: UDON_SETTINGS,
};
const MUSIC_IDS = ['artist', 'music_ai', 'other_ai', 'plan'];
/** One settings page as a form. */
export function settingsForm(page, prefs = {}) {
  const own = buildForm(SETTINGS[page], prefs[page]);
  return page === 'music' ? { ...own, fields: [...getForm({ ...prefs.music, task: 'settings' }).fields, ...own.fields] } : own;
}
/** Change one setting and return all settings. */
export function setSetting(prefs, page, id, value) {
  const next = { ...prefs[page], [id]: value };
  if (page === 'music' && MUSIC_IDS.includes(id)) { const s = settle({ ...next, task: 'settings' }); for (const k of MUSIC_IDS) next[k] = s[k]; }
  return { ...prefs, [page]: next };
}
/** Starting values for one form: the studio's settings, plus names from the other studios. */
export function startValues(key, prefs = {}) {
  const [studio] = key.split('.'), base = { ...prefs[studio] };
  if (key === 'image.cover') base.artist = prefs.music?.artist;
  return base;
}

/** Build a form from a task and the user's choices. Wrong or old choices are cleaned on the way. */
export function buildForm(task, input = {}) {
  const v = {}, fields = [];
  for (const [k, x] of Object.entries(input && typeof input === 'object' ? input : {})) if (['string', 'number'].includes(typeof x) || Array.isArray(x)) v[k] = x;
  let section = 'Details', missing = '', blocked = '';
  const add = (id, type, label, value, extra = {}) => {
    v[id] = value;
    if (extra.need && !missing && !(Array.isArray(value) ? value.length : value?.trim())) missing = extra.need;
    fields.push({ section, id, type, label, value, ...extra });
  };
  const words = max => (id, label, extra) => add(id, max > 1000 ? 'textarea' : 'text', label, typeof v[id] === 'string' ? v[id].slice(0, max) : '', extra);
  const number = (x, min, max, def) => typeof x === 'number' && Number.isFinite(x) ? Math.min(max, Math.max(min, Math.round(x))) : def;
  // Hints can depend on the field's own choice, so the form is read through a cleaned copy of it.
  const b = {
    v, section: name => { section = name; },
    text: words(300), long: words(20000),
    chips: (id, label, options, extra = {}) => add(id, 'chips', label, options.includes(v[id]) ? v[id] : extra.def, { options, ...extra }),
    multi: (id, label, options, max, extra) => add(id, 'multi', label, [...new Set(Array.isArray(v[id]) ? v[id] : [])].filter(x => options.includes(x)).slice(0, max), { options, max, ...extra }),
    select: (id, label, groups, extra) => add(id, 'select', label, Object.values(groups).flat().includes(v[id]) ? v[id] : extra.def, { groups, ...extra }),
    range: (id, label, min, max, def, unit, extra) => add(id, 'range', label, number(v[id], min, max, def), { min, max, unit, ...extra }),
    // Stops the form, and says why, when a choice is not allowed.
    block: why => { blocked ||= why; fields.push({ section, id: `stop${fields.length}`, type: 'info', label: '', value: why, stop: true }); },
    miss: why => { missing ||= why; },
    // With a name, the line also goes into the message.
    info: (id, value, name) => fields.push({ section, id, type: 'info', label: '', value, ...(name && { name }) }),
  };
  task.form(b);
  missing = blocked || missing;
  return { state: v, fields, ready: !missing, missing };
}
export const getTaskForm = (key, input) => buildForm(taskOf(key), input);

/** Short label and value pairs. Long text is kept out, because it has its own block in the message. */
export const formSummary = ({ fields }) => fields.filter(f => (f.name || !['info', 'textarea'].includes(f.type)) && (Array.isArray(f.value) ? f.value.length : f.value || f.value === 0))
  .map(f => [(f.name || f.label).replace(/\?$/, ''), Array.isArray(f.value) ? f.value.join(', ') : f.type === 'range' ? `${f.value} ${f.unit}` : String(f.value).trim()]);

/** One line about the user that is added to every message. */
export function aboutMe(prefs = {}, studio) {
  const p = settingsForm('general', prefs).state, line = (label, value) => typeof value === 'string' && value.trim() && `${label}: ${value.trim().slice(0, 300)}.`;
  return [line('My name', p.name), (!studio || ['music', 'image', 'video', 'youtube', 'twitch', 'notify', 'release', 'shop', 'subtitle'].includes(studio)) && line('Artist name', prefs.music?.artist), studio === 'youtube' && line('YouTube channel', prefs.youtube?.channel), studio === 'twitch' && line('Twitch', prefs.twitch?.link), studio === 'discord' && line('Discord server', prefs.discord?.server),
    p.spelling !== 'No preference' && `Use ${p.spelling} spelling.`, p.answers === 'Short lines' && 'I find long text hard to read. Use small words and short lines, one point per line.'].filter(Boolean).join(' ');
}

/** The chat message sent when the user presses the button. */
export function buildTaskRequest(key, input, offline) {
  const form = getTaskForm(key, input), task = taskOf(key), [studio] = key.split('.');
  const blocks = form.fields.filter(f => f.type === 'textarea' && f.value.trim()).map(f => `\n${f.label.replace(/\?$/, '')}:\n"""\n${f.value.trim()}\n"""`);
  const pictures = form.fields.filter(f => ['shot', 'attach'].includes(f.id)).length ? '\nThe picture is in this chat. If you can\'t see one, ask me for it first.' : '';
  const slow = form.state.ask === ASK[0] ? ' First ask me what you need with ask_user, one small question at a time, at most five.' : '';
  const agreed = studio === 'reverse' ? '\nI accepted the Reverse Engineer Studio agreement.' : '';
  if (task.brief) blocks.push(`\nBrief for the image AI:\n${task.brief(form.state)}`);
  return [`${STUDIOS[studio].title}, ${task.title}:`, formSummary(form).filter(([k]) => k !== 'Take it slow').map(([k, v]) => `- ${k}: ${v}`).join('\n'), ...blocks, pictures, agreed,
    offline || `\nUse Creator Studio: call get_studio_rules with ${JSON.stringify({ task: key })} and follow those rules.${slow} Then show the result with show_result.`].filter(Boolean).join('\n');
}

export const fieldsAsText = fields => fields.filter(f => f.type !== 'info').map((f, i) => `${i + 1}. ${f.label}${f.max && f.type === 'multi' ? ` (up to ${f.max})` : ''}${f.options || f.groups ? `: ${(f.options || Object.values(f.groups).flat()).join(' / ')}` : ''}`).join('\n');

/** Checks finished text against the limits of the place it is for. */
export function checkResult({ task = '', title = '', parts = [], notes = [], emoji = false }) {
  const out = [];
  for (const { label, text } of [{ label: 'Title', text: title }, ...parts, { label: 'Notes', text: notes.join('\n') }]) out.push(...humanProblems(text, { emoji }).map(p => `${label}: ${p}`));
  for (const { kind, label, text } of parts) {
    const place = KINDS[kind], say = message => out.push(`${label}: ${message}`);
    if (!place) continue;
    if (kind === 'srt') { checkSrt(text).forEach(say); continue; }
    if (kind === 'twitch_tags') {
      const tags = text.split(',').map(x => x.trim()).filter(Boolean);
      if (tags.length > 10) say(`Twitch allows 10 tags, this has ${tags.length}.`);
      for (const tag of tags) if ([...tag].length > 25 || !/^[\p{L}\p{M}\p{N}]+$/u.test(tag)) say(`"${tag}" must be 25 letters or numbers at most, with no spaces.`);
      continue;
    }
    // YouTube counts a description in bytes, so accents and emoji take more room.
    const size = kind === 'youtube_description' ? new TextEncoder().encode(text).length : [...text].length;
    if (place.max && size > place.max) say(`${size} characters. ${place.name} allows ${place.max}.`);
    if (/^youtube_(title|description)$/.test(kind) && /[<>]/.test(text)) say('YouTube does not allow < or >.');
    if (/_title$/.test(kind) && /[a-z]/i.test(text) && text.length > 12 && text === text.toUpperCase()) say('All capitals looks like spam. Use capitals for one word at most.');
    if (kind === 'instagram' && (text.match(/#[\p{L}\p{N}_]+/gu) || []).length > 5) say('Instagram allows 5 hashtags.');
  }
  if (/^(talk|grammar|fix|read|planner|safety|udon)\./.test(task)) notes.forEach(n => { if (n.trim().split(/\s+/).length > 15) out.push(`Make this note shorter, 15 words at most: "${n}"`); });
  return [...new Set(out)];
}
