// The emote maker: ready-made emotes, and the brief that tells an image AI how to draw the sheet.
// Sizes are from help.twitch.tv (emote guidelines) and support.discord.com (emoji and sticker pages), checked December 2026.
export const MAX_EMOTES = 12, MAX_MOVING = 4;
export const TYPES = ['Still pictures', 'Moving GIFs'], WHO = ['My picture', 'I have no picture'];
export const METHODS = ['Move one picture', 'Draw each frame'], SPEEDS = { Slow: 6, Normal: 10, Fast: 15 };
// Name: face, pose, short words, effects, and how it moves as a GIF.
export const EMOTES = {
  Hype: ['Huge open grin, star-shaped eyes', 'Both fists in the air', 'HYPE', 'Yellow sparkles around the head', 'Bounces up and down fast'],
  Love: ['Soft smile, closed happy eyes', 'Both hands making a heart', '', 'Small pink hearts', 'The hands and hearts pulse like a heartbeat'],
  Laugh: ['Laughing hard, eyes squeezed shut, tears of joy', 'Holding the belly', 'LOL', 'Two small laugh lines', 'Shakes with laughter'],
  Hi: ['Bright friendly smile', 'Waving one open hand', 'HI', '', 'The hand waves side to side'],
  Bye: ['Gentle smile, one eye closed', 'Small wave with one hand', 'BYE', '', 'The hand waves slowly'],
  GG: ['Proud smile', 'Thumbs up towards the viewer', 'GG', 'Small gold sparkles', 'The thumb pops up with a small bounce'],
  Raid: ['Fierce excited grin', 'Pointing forward and leading a charge', 'RAID', 'Speed lines behind', 'Charges forward and back'],
  Lurk: ['Curious eyes, mouth hidden', 'Peeking over the bottom edge', 'LURK', '', 'Slides up from the bottom edge, then back down'],
  Sad: ['Big watery eyes, small frown', 'Shoulders down, hands together', '', 'One big tear', 'Sinks down slowly, one tear falls'],
  Cry: ['Mouth wide open, crying loudly', 'Fists by the cheeks', '', 'Two streams of tears', 'Trembles while the tears run'],
  Angry: ['Puffed cheeks, sharp eyebrows', 'Arms crossed', '', 'Red anger mark by the head', 'Shakes side to side'],
  Shock: ['Tiny pupils, mouth wide open', 'Hands on the cheeks', '', 'Short shock lines', 'Jumps once, then trembles'],
  Think: ['One eyebrow up, looking to the side', 'Hand on the chin', '', 'One question mark', 'Tilts the head side to side'],
  Facepalm: ['Tired frown, eyes closed', 'One hand over the face', '', 'One sweat drop', 'Shakes the head slowly'],
  Sleepy: ['Half-closed eyes, small yawn', 'Head resting on a pillow', '', 'Three floating Z letters', 'Breathes slowly, the Z letters float up'],
  Cozy: ['Relaxed smile, closed eyes', 'Wrapped in a blanket with a warm mug', '', 'A little steam', 'Sways gently, the steam rises'],
  Smug: ['Sly grin, half-closed eyes', 'Chin up, leaning to one side', '', '', 'The eyebrows lift, with a small nod'],
  Dance: ['Happy open smile', 'Mid dance move, arms out', '', 'Two music notes', 'Sways left and right to a beat'],
};
export const PLACES = {
  'Twitch': { name: 'Twitch', sizes: '28x28, 56x56 and 112x112 pixels', info: 'Twitch: one square, see-through PNG for each emote. 112 to 4096 pixels, 1 MB at most. Twitch makes the small sizes.', moving: 'Twitch: square GIF, 60 frames and 1 MB at most. No more than 3 flashes a second.', file: 'GIF, square, 112x112 pixels or bigger, 60 frames and 1 MB at most' },
  'Discord emoji': { name: 'Discord', sizes: '128x128 pixels, shown at 32x32', info: 'Discord emoji: 128x128 pixels, under 256 KB each.', moving: 'Discord emoji: 128x128 GIF, under 256 KB each.', file: 'GIF, 128x128 pixels, under 256 KB' },
  'Twitch and Discord': { name: 'Twitch and Discord', sizes: '28x28 to 128x128 pixels', info: 'Twitch: square, see-through PNG, 112 to 4096 pixels, 1 MB at most.\nDiscord emoji: 128x128 pixels, under 256 KB.', moving: 'One 128x128 GIF under 256 KB fits both. No more than 3 flashes a second.', file: 'GIF, 128x128 pixels, under 256 KB, 60 frames at most' },
  'Discord stickers': { name: 'Discord sticker', sizes: '320x320 pixels, shown at 160x160', info: 'Discord stickers: PNG, exactly 320x320 pixels, 512 KB at most. The server needs boosts.', moving: 'Moving stickers: APNG, not GIF. Exactly 320x320 pixels, 512 KB at most. The server needs boosts.', file: 'APNG, exactly 320x320 pixels, 512 KB at most' },
};
export const BACKS = { 'See-through': 'Transparent. If that is not possible, use one flat colour that is not used in the character, with no shadow, so it can be cut out', 'White': 'Solid white, no shadow', 'Green': 'Solid pure green (#00FF00), no shadow, and no green in the emotes' };
export const EDGES = { 'Thick dark line': 'Bold thick dark outline', 'White sticker edge': 'Bold dark outline with an even white sticker border around it', 'Soft line': 'Soft medium outline in a darker shade of each colour' };
export const LINES = ['Words where they fit', 'No words'];

/** Lines the user typed, as "Name: what it does". */
export const ownEmotes = text => (text || '').split('\n').map(x => x.trim()).filter(Boolean).map(line => { const [, name, what] = line.match(/^([^:]{1,40}):\s*(.+)$/) || [, line.split(/\s+/).slice(0, 3).join(' ').replace(/[,.;:!?]+$/, '').slice(0, 40), line]; return { name: name.trim(), what }; });
export const countEmotes = v => (v.emotes || []).length + ownEmotes(v.own).length;
export function grid(n) { if (!n) return { columns: 0, rows: 0 }; const columns = n === 2 ? 2 : Math.ceil(Math.sqrt(n)); return { columns, rows: Math.ceil(n / columns) }; }

/** The full brief for the image AI. */
export function emoteBrief(v) {
  const place = PLACES[v.place], mine = v.who === WHO[0], n = countEmotes(v), moving = v.type === TYPES[1], drawn = moving && v.method === METHODS[1], cells = drawn ? v.frames : n, { columns, rows } = grid(cells), or = (x, other) => x?.trim() || other;
  const words = x => v.words === LINES[1] || !x ? 'None' : `The word "${x}" in big bold letters`;
  return JSON.stringify({
    task: `Generate ${moving ? 'animated ' : 'a '}${place.name} ${moving ? 'emotes' : 'emote sheet'}${mine ? ' based on the attached base character image' : ''}.`,
    base_image_reference: mine ? { use_attached_image: true, instructions: 'Keep the exact likeness, hair, ears, facial hair, colours and clothing of the character in the attached base image, translated into the art style below. If there is more than one image, they all show the same character.', notes: or(v.person, 'None'), overrides: { outfit: or(v.outfit, 'Same as the base image'), accessories: or(v.extras, 'Same as the base image') } }
      : { use_attached_image: false, character: or(v.person, 'Not described yet'), outfit: or(v.outfit, 'Fits the character'), accessories: or(v.extras, 'None'), instructions: 'Draw the same character in every emote: same hair, eyes, colours and outfit.' },
    style: { aesthetic: `${v.look} digital illustration`, outline: EDGES[v.edge], background: BACKS[v.back],
      format: drawn ? `One sheet for each emote. Each sheet has exactly ${v.frames} frames, ${columns} across and ${rows} down, in order from left to right and top to bottom.${columns * rows > cells ? ' Leave the spare places empty.' : ''} Same character, size and position in every frame, only the moving parts change. The last frame leads back into the first. Wide empty space between frames, no labels, numbers or grid lines.` : `One sheet with exactly ${n} emote${n === 1 ? '' : 's'}, ${columns} across and ${rows} down, in the order of the list.${columns * rows > n ? ' Leave the spare places empty.' : ''} Same size each, wide empty space between them, nothing touching or cut off. No labels, numbers or grid lines.`,
      visual_traits: `Vibrant colours, exaggerated expressions, head and hands fill the space, few small details. Easy to read at ${place.sizes}.` },
    ...(moving && { animation: { method: drawn ? 'Draw every frame, then join them' : 'Draw one still picture for each emote, then move, turn, squash or shake it with code', frames: v.frames, frames_per_second: SPEEDS[v.speed], loop: 'Forever, with no jump at the end', safety: 'No flashing or fast colour changes', output: place.file } }),
    emotes_list: [...(v.emotes || []).map(name => { const [expression, pose, text, effects, motion] = EMOTES[name]; return { emote_name: name, expression, pose_and_action: pose, props_or_text: words(text), extra_effects: effects || 'None', ...(moving && { motion }) }; }),
      ...ownEmotes(v.own).map(x => ({ emote_name: x.name, description: x.what, ...(v.words === LINES[1] && { props_or_text: 'No words' }), ...(moving && { motion: 'Exactly what the description says, from start to end' }) }))],
  }, null, 2);
}
