// Code, Release, Read, Planner, Shop, Safety and Subtitle studios. studios.js adds them to the menu.
const LANGS = ['English', 'Spanish', 'Japanese', 'German', 'French', 'Portuguese'];
const BUILD = ['You choose', 'Python', 'JavaScript', 'C#', 'Rust', 'Go'], KINDS = ['Windows app', 'Phone app', 'Website', 'Web app', 'Discord bot', 'Server or API', 'Game', 'Script'];
const AGENTS = ['Claude Code', 'Codex', 'Another AI'], POSTS = ['Discord', 'X', 'Bluesky', 'Threads', 'Instagram', 'TikTok', 'Facebook'];
const SHOPS = ['Booth', 'Gumroad', 'Ko-fi', 'Etsy', 'My own shop', 'Somewhere else'], MONEY = { 'Pounds': '£', 'Dollars': '$', 'Euros': '€', 'Yen': '¥' }, SIZES = ['Tiny', 'Small', 'Normal'];
const start = { optional: true }, SECRET = 'Hide passwords, codes, card numbers and addresses first.';
const idea = (b, label, placeholder, need = 'Tell it what this is about.') => b.long('idea', label, { placeholder, need });
function given(b, label, placeholder, files = 'A photo or file') {
  b.chips('source', 'You have', ['Text I can paste', files], { def: 'Text I can paste' });
  if (b.v.source === files) b.info('shot', 'Add it to the chat first. Then press the button.'); else b.long('body', label, { placeholder, need: 'Paste the text first.' });
}

export const MORE = {
  code: { title: 'Code Studio', note: 'Plan an app, bot or website, then get it built.', icon: 'terminal', tasks: {
    plan: { title: 'Plan an app', note: 'From an idea to a clear plan', icon: 'list', send: 'Plan my app', form(b) {
      idea(b, 'What should it do?', 'A bot that posts when I go live'); b.chips('kind', 'What is it?', KINDS, { def: 'Website' }); b.text('users', 'Who will use it?', { placeholder: 'Me, my viewers, anyone' });
      const web = ['Website', 'Web app', 'Server or API', 'Discord bot'].includes(b.v.kind);
      b.multi('parts', 'It needs', ['Discord bot', 'Script'].includes(b.v.kind) ? ['Commands', 'Saved data', 'Timers', 'Settings file', 'Logs'] : ['Accounts', 'Saved data', 'Payments', 'File uploads', 'Admin page', 'Works offline', 'Dark mode'], 5);
      if ((b.v.parts || []).includes('Payments')) b.info('pay', 'Use a payment service such as Stripe. Never store card numbers yourself.');
      if (web) b.chips('host', 'Where will it run?', ['Not sure', 'Pterodactyl', 'Docker', 'My own server', 'Free hosting'], { def: 'Not sure' }); b.chips('language', 'Build it with', BUILD, { def: 'You choose' }); b.chips('size', 'First version', ['As small as possible', 'Main features', 'Everything'], { def: 'As small as possible' }); } },
    prompt: { title: 'Build prompt', note: 'Text for Claude Code or Codex', icon: 'pen', send: 'Write my prompt', form(b) {
      idea(b, 'What should it build?', 'Paste your plan, or say it your way'); b.chips('agent', 'For', AGENTS, { def: 'Claude Code' }); b.chips('kind', 'What is it?', KINDS, { def: 'Website' }); b.chips('state', 'The project is', ['New', 'Already started'], { def: 'New' });
      if (b.v.state === 'Already started') b.text('folder', 'What is in it now?', { placeholder: 'Main files, language' }); b.chips('language', 'Build it with', BUILD, { def: 'You choose' }); b.multi('must', 'It must', ['Test its work', 'Explain simply', 'Ask before deleting', 'Write a README', 'Not push to GitHub', 'Keep my style'], 6); } },
    feature: { title: 'Add a feature', note: 'Change something you have', icon: 'wand', send: 'Plan my feature', form(b) { b.text('app', 'What is the project?', { need: 'Say what the project is.' }); idea(b, 'What should change?', 'Add a dark mode button'); b.text('keep', 'What must stay the same?'); b.chips('agent', 'Who will build it?', AGENTS, { def: 'Claude Code' }); } },
    explain: { title: 'Explain code', note: 'What it does, in small words', icon: 'search', send: 'Explain this code', form(b) { b.long('code', 'Paste the code', { need: 'Paste the code first.' }); b.info('secret', 'Hide passwords, tokens and keys first.'); b.chips('level', 'I am', ['New to code', 'Learning', 'A coder'], { def: 'New to code' }); b.multi('want', 'Tell me', ['What it does', 'Is it safe?', 'What can go wrong', 'How to change it'], 4); } },
  } },
  release: { title: 'Release Studio', note: 'One song or video in, the whole launch out.', icon: 'rocket', tasks: {
    pack: { title: 'Full release pack', note: 'Everything in one go', icon: 'box', send: 'Make my release pack', form(b) {
      b.chips('kind', 'What are you releasing?', ['Song', 'Album or EP', 'Video', 'App or product'], { def: 'Song' }); b.text('title', 'Title', { need: 'Add the title.' }); if (['Song', 'Album or EP'].includes(b.v.kind)) b.text('genre', 'Genre');
      idea(b, 'What is it about?', 'The story, or paste the lyrics'); b.text('when', 'Release date', { placeholder: 'Friday 9 January' }); b.text('link', 'Link', { placeholder: 'Optional' }); b.section('Make');
      b.multi('need', 'What do you need?', ['Cover prompt', 'YouTube text', 'Thumbnail prompt', 'Social posts', 'Email', 'Day-by-day plan', 'Store description'], 7, { need: 'Pick what you need.' }); const has = x => (b.v.need || []).includes(x);
      if (has('Social posts')) b.multi('places', 'Where do you post?', POSTS, 7, { need: 'Pick where you post.' }); if (has('Day-by-day plan')) b.range('days', 'Days before release', 3, 30, 14, 'days'); } },
    plan: { title: 'Release plan', note: 'What to do each day', icon: 'list', send: 'Plan my release', form(b) { idea(b, 'What are you releasing?', 'A frenchcore single'); b.text('when', 'Release date', { need: 'Add the release date.' }); b.range('days', 'Days before release', 3, 30, 14, 'days'); b.chips('time', 'Time each day', ['10 minutes', '30 minutes', '1 hour', 'More'], { def: '30 minutes' }); b.multi('places', 'Where do you post?', POSTS, 7); } },
    check: { title: 'Ready to release?', note: 'Find what is missing', icon: 'check', send: 'Check my release', form(b) {
      b.chips('kind', 'What is it?', ['Song', 'Video', 'App or product'], { def: 'Song' }); b.multi('done', 'Already done', { Song: ['Final audio', 'Cover', 'Rights checked', 'Store upload', 'Credits', 'Posts ready'], Video: ['Final video', 'Thumbnail', 'Title and tags', 'Captions', 'Music rights', 'Posts ready'], 'App or product': ['Tested', 'Pictures', 'Price', 'Description', 'Support contact', 'Posts ready'] }[b.v.kind], 6); b.text('when', 'Release date'); b.long('notes', 'Anything you worry about?', { placeholder: 'Optional' }); } },
    after: { title: 'After release', note: 'Keep it moving', icon: 'chart', send: 'Plan my next week', form(b) { idea(b, 'What did you release?', 'A song, out last Friday'); b.long('numbers', 'How is it going?', { placeholder: 'Views, plays, comments. Optional' }); b.chips('want', 'I want more', ['Plays or views', 'Followers', 'Comments', 'Sales'], { def: 'Plays or views' }); } },
  } },
  read: { title: 'Read For Me Studio', note: 'Long text made short: the point, what to do, by when.', icon: 'book', tasks: {
    main: { title: 'Read it for me', note: 'The main point and what to do', icon: 'book', send: 'Read it for me', form(b) {
      given(b, 'Paste the text', 'The whole email or letter'); b.info('secret', SECRET); b.chips('kind', 'What is it?', ['Email', 'Letter', 'Contract', 'Rules or terms', 'Article', 'Not sure'], { def: 'Not sure', hint: b.v.kind === 'Contract' ? 'This explains it. It is not legal advice.' : '' });
      b.multi('want', 'I need', ['The main point', 'What I must do', 'By when', 'What it costs', 'Hard words explained', 'Anything risky'], 6); b.range('lines', 'How many lines', 2, 10, 5, 'lines'); } },
    ask: { title: 'Ask about it', note: 'One question, one short answer', icon: 'search', send: 'Find my answer', form(b) { b.text('question', 'Your question', { placeholder: 'Can I cancel it?', need: 'Type your question.' }); given(b, 'Paste the text', 'The text to look in'); b.info('secret', SECRET); } },
    contract: { title: 'Check a contract', note: 'Money, rights and ways out', icon: 'pen', send: 'Check my contract', form(b) {
      given(b, 'Paste the contract', 'All of it, if you can'); b.info('legal', 'This is not legal advice. For big money or your rights, ask a lawyer before you sign.'); b.chips('kind', 'It is for', ['Music', 'Sponsor or brand', 'Job or freelance', 'Renting', 'Something else'], { def: 'Something else' });
      b.multi('worry', 'I worry about', b.v.kind === 'Music' ? ['Who owns my songs', 'How I get paid', 'How long it lasts', 'How I leave'] : ['What I must do', 'Money', 'How long it lasts', 'How I leave', 'Fees or fines'], 5); } },
    form: { title: 'Help with a form', note: 'What each box wants', icon: 'list', send: 'Explain the form', form(b) { given(b, 'Paste the questions', 'The boxes you must fill in'); b.info('secret', 'Don\'t share your private answers. It only needs the questions.'); b.text('stuck', 'Which part is hard?'); } },
  } },
  planner: { title: 'Planner Studio', note: 'Big jobs into small steps.', icon: 'flag', tasks: {
    split: { title: 'Break it down', note: 'One big job, small steps', icon: 'list', send: 'Break it down', form(b) { idea(b, 'What is the big job?', 'Finish my album'); b.text('when', 'Done by', { placeholder: 'Optional' }); b.chips('steps', 'Step size', SIZES, { def: 'Small', hint: b.v.steps === 'Tiny' ? 'Each step takes about 5 minutes.' : '' }); b.chips('show', 'Show me', ['One step at a time', 'The whole list'], { def: 'One step at a time' }); b.long('done', 'What is already done?', { placeholder: 'Optional' }); } },
    next: { title: 'What do I do next?', note: 'Picks one thing for you', icon: 'next', send: 'Pick my next step', form(b) { b.long('idea', 'What is on your list?', { placeholder: 'One per line, any order', need: 'Write at least one thing.' }); b.chips('time', 'Time I have', ['10 minutes', '30 minutes', '1 hour', 'All day'], { def: '30 minutes' }); b.chips('energy', 'Energy', ['Low', 'OK', 'High'], { def: 'OK' }); } },
    day: { title: 'Plan my day', note: 'A calm day with breaks', icon: 'bell', send: 'Plan my day', form(b) { b.long('idea', 'What do you want to do?', { placeholder: 'One per line', need: 'Write at least one thing.' }); b.text('fixed', 'Fixed times', { placeholder: 'Stream at 8pm' }); b.text('begin', 'Start time', { placeholder: '10am' }); b.chips('pace', 'Pace', ['Easy', 'Normal', 'Full'], { def: 'Normal' }); } },
    stuck: { title: 'I am stuck', note: 'A tiny first step', icon: 'heart', send: 'Help me start', form(b) { idea(b, 'What are you stuck on?', 'I can\'t start the video edit'); b.chips('why', 'Why?', ['Too big', 'I don\'t know how', 'I am tired', 'It is boring', 'Afraid it will be bad', 'Not sure'], { def: 'Not sure' }); } },
  } },
  shop: { title: 'Shop Studio', note: 'Names, descriptions and prices for what you sell.', icon: 'tag', tasks: {
    page: { title: 'Product page', note: 'Name, text and tags', icon: 'tag', send: 'Write my product page', form(b) {
      idea(b, 'What are you selling?', 'A hoodie for VRChat avatars'); b.chips('kind', 'What kind?', ['VRChat asset', 'Music or samples', 'Art or stickers', 'Merch', 'Commission', 'Other'], { def: 'Other' }); b.chips('where', 'Where?', SHOPS, { def: 'Gumroad' });
      if (b.v.kind === 'VRChat asset') { b.text('fits', 'Which avatars does it fit?'); b.multi('files', 'It includes', ['Unity package', 'FBX', 'Blend file', 'Textures', 'Quest version', 'Setup guide'], 6); } if (b.v.kind === 'Merch') b.text('sizes', 'Sizes and material'); if (b.v.kind === 'Music or samples') b.text('format', 'Files and length');
      b.chips('rights', 'Buyers can', ['Use it themselves', 'Use it in paid work', 'Change it', 'Not decided'], { def: 'Not decided' }); b.multi('need', 'What do you need?', ['Name ideas', 'Description', 'Tags', 'Rules for buyers', 'Questions and answers', ...(b.v.where === 'Booth' ? ['Japanese version'] : [])], 6, { need: 'Pick what you need.' }); } },
    price: { title: 'Price help', note: 'See what you keep', icon: 'chart', send: 'Help with my price', form(b) {
      b.text('product', 'What is it?', { need: 'Say what you sell.' }); b.chips('money', 'Money', Object.keys(MONEY), { def: 'Pounds' }); const yen = b.v.money === 'Yen', s = MONEY[b.v.money]; b.range('price', 'Price', yen ? 100 : 1, yen ? 20000 : 200, yen ? 1500 : 10, b.v.money.toLowerCase()); b.range('fee', 'Shop and payment fees', 0, 50, 10, '%', { hint: 'Look up your shop\'s real fee and set it here.' }); b.range('sales', 'Sales you hope for', 1, 500, 20, 'sales');
      const keep = b.v.price * (1 - b.v.fee / 100), show = x => s + x.toLocaleString('en-GB', { minimumFractionDigits: yen ? 0 : 2, maximumFractionDigits: yen ? 0 : 2 }); b.info('keep', `You keep about ${show(keep)} each.\n${b.v.sales} sales: about ${show(keep * b.v.sales)}, before tax.`, 'Result'); b.text('hours', 'Hours it took to make', { placeholder: 'Optional' }); } },
    names: { title: 'Product names', note: 'Short and easy to find', icon: 'bulb', send: 'Give me names', form(b) { idea(b, 'What is it?', 'Glowing cat ears'); b.chips('style', 'Style', ['Clear', 'Cute', 'Cool', 'Funny'], { def: 'Clear' }); b.range('count', 'How many', 3, 20, 8, 'names'); } },
    reply: { title: 'Answer a customer', note: 'Kind and clear', icon: 'reply', send: 'Write my answer', form(b) { b.long('theirs', 'What did they write?', { need: 'Paste their message first.' }); b.chips('want', 'You want to', ['Help them', 'Give a refund', 'Say no to a refund', 'Say sorry', 'Ask for details'], { def: 'Help them' }); b.text('facts', 'Facts to include', { placeholder: 'Order date, your refund rule' }); } },
  } },
  safety: { title: 'Safety Studio', note: 'Is it a scam? Check before you click or pay.', icon: 'shield', tasks: {
    scam: { title: 'Is this a scam?', note: 'Messages, links and offers', icon: 'shield', send: 'Check this for me', form(b) {
      b.info('stop', 'Don\'t click, pay or log in until you have checked.'); given(b, 'Paste the message', 'All of it, with the link as text', 'A screenshot'); b.chips('from', 'It came by', ['Email', 'Discord', 'Text message', 'Phone call', 'Social media', 'Website', 'Steam or a game'], start); b.text('sender', 'Who says they sent it?', { placeholder: 'Name and address as shown' }); b.multi('asks', 'It wants', ['Money', 'My password', 'A code', 'A download', 'A log in', 'Gift cards or crypto', 'A quick answer'], 7);
      if ((b.v.asks || []).includes('A code')) b.info('code', 'Never give anyone a login code. Real staff don\'t ask for it.'); } },
    sponsor: { title: 'Check a sponsor', note: 'Real deal or fake?', icon: 'mail', send: 'Check this sponsor', form(b) { given(b, 'Paste the email', 'With the sender\'s address', 'A screenshot'); b.info('file', 'Don\'t open their files yet. Fake sponsors use them to steal channels.'); b.text('brand', 'Which brand?'); b.text('offer', 'What do they offer?', { placeholder: 'Money, product, code' }); } },
    clicked: { title: 'I clicked it', note: 'What to do now, in order', icon: 'bell', send: 'Tell me what to do', form(b) {
      b.multi('did', 'What happened?', ['I opened a link', 'I typed my password', 'I gave a code', 'I ran a file', 'I paid money', 'I gave card details', 'I am locked out'], 7, { need: 'Pick what happened.' }); const did = x => (b.v.did || []).includes(x);
      if (did('I paid money') || did('I gave card details')) b.info('bank', 'Call your bank now. Use the number on your card.'); if (did('I ran a file')) b.info('ran', 'Take that device off the internet. Change passwords from another device.'); if (did('I typed my password') || did('I gave a code')) b.info('pass', 'Change that password now, on the real site. Then log out all other devices.');
      b.text('account', 'Which account?', { placeholder: 'Discord, Google, Steam…' }); b.text('country', 'Your country', { placeholder: 'To find the right place to report it' }); } },
    secure: { title: 'Make me safer', note: 'Lock down your accounts', icon: 'check', send: 'Make me safer', form(b) { b.multi('accounts', 'Which accounts?', ['Email', 'YouTube or Google', 'Discord', 'Twitch', 'GitHub', 'Steam', 'Bank', 'Social media'], 8, { need: 'Pick an account.' }); b.multi('have', 'I already have', ['Two-factor login', 'Different passwords', 'A password manager', 'Backup codes'], 4); } },
  } },
  subtitle: { title: 'Subtitle Studio', note: 'Captions and translations for videos.', icon: 'caption', tasks: {
    make: { title: 'Make captions', note: 'From your words to captions', icon: 'caption', send: 'Make my captions', form(b) {
      b.long('words', 'What is said in the video?', { placeholder: 'Paste the script, lyrics or transcript', need: 'Paste the words first.' }); b.chips('timing', 'Timing', ['I have times', 'No times yet'], { def: 'No times yet', hint: b.v.timing === 'No times yet' ? 'Your AI can\'t hear the video, so it splits the text without times. YouTube can set the times for you.' : '' });
      if (b.v.timing === 'I have times') b.long('times', 'Times', { placeholder: '0:03 Hello everyone\n0:06 Today we…', need: 'Add the times.' }); b.chips('kind', 'For', ['Normal video', 'Short', 'Song lyrics'], { def: 'Normal video' }); b.multi('extras', 'Add', ['Sounds in brackets', 'Speaker names'], 2); } },
    translate: { title: 'Translate captions', note: 'Same times, new language', icon: 'text', send: 'Translate my captions', form(b) { b.long('words', 'Paste the captions', { placeholder: 'SRT or plain text', need: 'Paste the captions first.' }); b.multi('to', 'Into', LANGS, 3, { need: 'Pick a language.' }); b.chips('tone', 'Sound', ['Natural', 'Polite', 'Close to my words'], { def: 'Natural' }); b.text('names', 'Names to keep', { placeholder: 'Artist, channel, song' }); } },
    fix: { title: 'Fix captions', note: 'Spelling, names and line breaks', icon: 'check', send: 'Fix my captions', form(b) { b.long('words', 'Paste the captions', { need: 'Paste the captions first.' }); b.text('names', 'Right spelling of names'); b.multi('wrong', 'What is wrong?', ['Spelling', 'Names', 'Lines too long', 'No full stops', 'Times are off'], 5); if ((b.v.wrong || []).includes('Times are off')) b.text('shift', 'How far off?', { placeholder: '2 seconds late' }); } },
    screen: { title: 'Words on screen', note: 'Big, short text for Shorts', icon: 'phone', send: 'Write my screen text', form(b) { b.long('words', 'What is said or shown?', { need: 'Paste the words first.' }); b.range('count', 'Words at a time', 1, 6, 3, 'words'); b.chips('style', 'Style', ['Clean', 'Punchy', 'Funny'], { def: 'Punchy' }); } },
  } },
};
export const MORE_SETTINGS = {
  code: { title: 'Code', form(b) { b.section('New projects'); b.chips('kind', 'What do you build most?', KINDS, start); b.chips('language', 'Build it with', BUILD, start); b.chips('agent', 'Which AI builds it?', AGENTS, start); b.chips('level', 'I am', ['New to code', 'Learning', 'A coder'], start); } },
  release: { title: 'Release', form(b) { b.section('New releases'); b.multi('places', 'Where do you post?', POSTS, 7); b.chips('time', 'Time each day', ['10 minutes', '30 minutes', '1 hour', 'More'], start); b.text('link', 'Your main link', { placeholder: 'https://…' }); } },
  read: { title: 'Read For Me', form(b) { b.section('Long text'); b.multi('want', 'I need', ['The main point', 'What I must do', 'By when', 'What it costs', 'Hard words explained', 'Anything risky'], 6); b.range('lines', 'How many lines', 2, 10, 5, 'lines'); } },
  planner: { title: 'Planner', form(b) { b.section('New plans'); b.chips('steps', 'Step size', SIZES, start); b.chips('show', 'Show me', ['One step at a time', 'The whole list'], start); b.chips('pace', 'Pace of my day', ['Easy', 'Normal', 'Full'], start); } },
  shop: { title: 'Shop', form(b) { b.section('Your shop'); b.chips('where', 'Where do you sell?', SHOPS, start); b.chips('money', 'Money', Object.keys(MONEY), start); b.range('fee', 'Shop and payment fees', 0, 50, 10, '%'); } },
  safety: { title: 'Safety', form(b) { b.section('You'); b.text('country', 'Your country', { placeholder: 'To find the right place to report it' }); } },
  subtitle: { title: 'Subtitles', form(b) { b.section('New captions'); b.multi('to', 'Translate into', LANGS, 3); b.text('names', 'Names to keep', { placeholder: 'Artist, channel, song' }); } },
};

/** Checks a finished SRT caption file: numbers, times, order and line length. */
export function checkSrt(text) {
  const out = [], time = t => { const m = t.match(/^(\d{2,}):([0-5]\d):([0-5]\d),(\d{3})$/); return m ? ((+m[1] * 60 + +m[2]) * 60 + +m[3]) * 1000 + +m[4] : NaN; };
  let last = 0;
  text.replace(/\r/g, '').trim().split(/\n\s*\n/).forEach((block, i) => {
    const [number, times = '', ...lines] = block.split('\n'), [from, to] = times.split(' --> ').map(x => time(x.trim()));
    const say = problem => out.length < 8 && out.push(`Caption ${i + 1}: ${problem}`);
    if (number.trim() !== String(i + 1)) say(`it should have number ${i + 1}.`);
    if (!(from >= 0 && to >= 0)) { say('the time must look like 00:00:03,000 --> 00:00:05,500.'); return; }
    if (to <= from) say('it ends before it starts.'); if (from < last) say('it starts before the last one ends.'); last = to;
    if (!lines.join('').trim()) say('it has no words.'); if (lines.length > 2) say('use two lines at most.'); if (lines.some(l => [...l].length > 42)) say('a line is longer than 42 letters.');
  });
  return out;
}
