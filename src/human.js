// Catches the habits that make writing look like an AI wrote it.
const STOCK = /\b(delve|dive into|unleash|elevate your|game[- ]changer|in a world where|buckle up|look no further|embark on|tapestry|testament to|in today's fast-paced|let's dive in|it's not just)\b/i;
// Fancy "fonts" are really maths symbols, full-width letters and circled letters. Screen readers can't read them.
const FANCY = /[\u{1D400}-\u{1D7FF}\u{1F110}-\u{1F189}\u24B6-\u24E9\uFF21-\uFF3A\uFF41-\uFF5A]/u;
const EMOJI = /\p{Extended_Pictographic}/u;

/** The end of a message when the server can't be reached: the rules go along with it. */
export const offlineRules = rules => `\nThe Creator Studio tools are offline, so don't call them. Follow the rules below and answer in this chat. Put each part in its own code block. If something is unclear, ask me one short question at a time. Where the rules mention show_song, show_result, ask_user or get_ tools, do that in the chat instead.\n\n${rules}`;

export function humanProblems(text = '', { emoji = false } = {}) {
  const out = [], stock = text.match(STOCK);
  if (/[\u2014\u2015]|\s\u2013\s/.test(text)) out.push('Take out the long dash. Use a full stop, a comma or a plain hyphen.');
  if (FANCY.test(text)) out.push('Use normal letters, not fancy fonts.');
  if (!emoji && EMOJI.test(text)) out.push('Take out the emoji. The user didn\'t ask for them.');
  if (stock) out.push(`"${stock[0]}" sounds like an AI. Say it the way a person would.`);
  return out;
}
export const HUMAN_RULES = `## Sound like a real person
- Never use long dashes (the em dash or a spaced en dash). Use a full stop, a comma or a plain hyphen.
- No emoji unless the user asked for them or picked them. No fancy fonts, decorative symbols or bold letters made from symbols.
- Plain, everyday words. No hype words like "unleash", "elevate", "dive into" or "game changer". No "it's not just X, it's Y".
- Mix short and longer sentences. Don't list three things every time. Don't end with a summary or a slogan.
- This also covers what you say in the chat around the card.`;
