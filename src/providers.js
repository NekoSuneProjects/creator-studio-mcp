// Each music AI's plans and limits, checked 25 December 2026. Sources are in knowledge/music-platforms.md.
// ownVoice: plans that can sing in the user's own voice. exclude: plans with a box for unwanted styles.
export const PROVIDERS = {
  'Suno':{ownVoice:['Pro','Premier','Platinum'], exclude:['Pro','Premier','Platinum'], plans:['Free','Pro','Premier','Platinum'], free:'50 credits a day. No downloads, Exclude box, Max Mode, Weirdness, Style Influence, Personalize or custom voice. Suno owns the songs, with no commercial use', paid:'20 to 120 downloads a month, and you own the songs'},
  'Udio':{plans:['Free','Standard','Pro'], free:'10 credits a day and three 2-minute songs a day. No downloads, so no YouTube or Spotify', paid:'2,400 or 6,000 credits a month, but still no downloads'},
  'ElevenMusic':{plans:['Free','Pro'], free:'25 songs and 5 downloads a day. Commercial use with a "Made with ElevenMusic" credit, but no release on streaming platforms', paid:'1,000 songs a month, unlimited downloads, and you can release songs on streaming platforms'},
  'Google Flow Music':{plans:['Free','Starter','Plus','Member'], free:'daily credits and unlimited downloads. Google claims no ownership, but check its terms before selling', paid:'3,000 to 30,000 credits a month. Check Google\'s terms before selling'},
  'Mureka':{ownVoice:['Premier'], plans:['Free','Pro','Premier'], free:'4 songs a day on an older model, with no downloads. Mureka owns the songs, with no commercial use', paid:'5,000 or 20,000 Gold a month, downloads, and you own the songs'},
  'LumiMusic':{ownVoice:['Starter','Pro','Unlimited','Credit pack'], plans:['Free','Starter','Pro','Unlimited','Credit pack'], free:'4 songs in total, with no downloads or commercial use', paid:'unlimited downloads and a commercial licence. WAV needs Pro, Unlimited or a credit pack'},
  'Treblo':{ownVoice:['Pro'], exclude:['Pro'], plans:['Free','Pro'], free:'unlimited songs and downloads, and the songs are yours. No own voice or avoid-styles box', paid:'adds your own voice, covers, stems and an avoid-styles box'},
  'Soundverse':{plans:['Free','Creator','Pro','Max'], free:'about 3 songs in total, MP3 downloads, personal use only', paid:'monthly tokens, WAV and stems. Releasing on streaming platforms needs Max'},
  'Tad AI':{plans:['Free','Standard','Pro'], free:'up to 2 songs, with no commercial use', paid:'from 50 or 200 songs a month, with a commercial licence'},
  'MusicAI':{plans:['Free','Starter','Pro'], free:'2 songs a month, with no downloads or commercial use', paid:'downloads and a commercial licence, which also covers your older Free songs'},
  'Constants':{plans:['Free','Plus','Pro'], free:'40 credits a month, about 3 songs. Selling rights are not stated, so ask Constants first', paid:'Plus is $15 for 700 credits a month (about 55 songs). Pro is $59 for 3,000 (about 250). Images and videos use the same credits. Selling rights are not stated, so ask Constants first'},
  'MusicGPT':{plans:['Free','Paid'], free:'10 or more songs a month, personal use only', paid:'unlimited downloads, commercial use, and you own your songs'},
  'Musicful':{plans:['Free','Basic','Standard','Pro','Perpetual'], free:'no commercial use', paid:'commercial use on Standard, Pro and Perpetual, but not on Basic'},
  'Gemini / Lyria':{note:'The Lyria 4 API costs $0.10 a song and has no free tier. Check Google\'s terms before selling.'},
  'MiniMax':{note:'Its music API closed to new users in August 2026. Lyrics can be up to 3,500 characters.'},
  'Stable Audio':{group:'Instrumental only', plans:['Free','Paid'], free:'about 10 tracks a month, no commercial use', paid:'commercial use'},
  'AIVA':{group:'Instrumental only', plans:['Free','Standard','Pro'], free:'3 downloads a month. AIVA owns the music, with credit required and no monetising', paid:'Standard has 15 downloads a month and can only earn on YouTube, Twitch, TikTok and Instagram. Pro has 300, and you own the music'},
  'SOUNDRAW':{group:'Instrumental only', plans:['Free','Creator','Artist Starter','Artist Pro','Artist Unlimited'], free:'for trying it out, no commercial use', paid:'Creator is for background music only. Artist plans can add vocals and release on Spotify. SOUNDRAW still owns the beat'},
  'Freebeat':{group:'Video and design tools', plans:['Free','Paid'], free:'500 credits once, with a watermark and no commercial use', paid:'more credits and no watermark. Check its terms before selling'},
  'Canva':{group:'Video and design tools', plans:['Free','Paid'], free:'900 tokens a month, up to 10 tracks a day and 3 minutes each. Personal projects, inside a Canva design only', paid:'longer tracks and commercial use, but still only inside a Canva design. You never own the track or get its audio file'},
  'FlexClip':{group:'Video and design tools', plans:['Free','Paid'], free:'a few AI credits and a watermark', paid:'more AI credits and commercial use'},
  'ACE-Step':{group:'Run on your own PC', note:'Free, with no song limit. Works with 6 GB of video memory or less, and 8 to 16 GB is better. MIT licence.'},
  'HeartMuLa':{group:'Run on your own PC', note:'Free, with no song limit. Needs an NVIDIA card. Apache 2.0 licence.'},
  'YuE2':{group:'Run on your own PC', note:'Free, with no song limit. Needs Linux and an NVIDIA card with 24 GB. Creators can sell their songs, but companies need permission.'},
  'DiffRhythm 2':{group:'Run on your own PC', note:'Free, with no song limit. Apache 2.0 licence.'},
};

export const NEW_SITE = {plans:['Free','Paid'], free:'look up its free limits, downloads and rights first', paid:'look up what my plan includes first'};
