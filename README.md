# Creator Studio: MCP server

Clickable menus for creators, inside ChatGPT, Claude and other apps that support MCP. Tap your choices, press the button, and your AI writes it. The choices change as you tap.

| Studio | What it helps with |
|---|---|
| Music | New songs, fixes, remixes and style tags for Suno, Udio, Constants and others |
| Image | Thumbnails, album covers, character art, Twitch and Discord emotes, your drawings in a new style, banners, stream screens |
| Video | Music videos, AI clips, animations, lyric videos, storyboards |
| 3D | Weapons, buildings, stages, vehicles, creatures, clothes, props and more as FBX for Unity, with parts that move and come off. Building needs Claude Code or Codex with Blender. Example: `examples/gothic_gun.py` |
| VRChat | Build a world, add a video player, music lights, find ready-made parts, avatar rank check, avatar and world pages, shaders, lasers and particles, screen effects, events, Unity help. Examples: `examples/unity` |
| YouTube | Uploads, Shorts, live streams, current videos, playlists, analytics |
| Twitch | Titles, tags, go-live alerts, clip names, channel page |
| Discord | Server setup, rules, welcomes, events, mod replies, bots |
| Communication | Correcting your words to what you mean, checking a message, understanding and replying |
| Grammar | Spelling, grammar, better words, meanings and how to say them |
| Release | One song or video in: cover, YouTube text, posts, email and a daily plan |
| Shop | Product pages, names, prices and customer replies |
| Subtitles | Captions, translations and words on screen |
| Read For Me | Long emails, letters, contracts and forms made short |
| Planner | Big jobs in small steps, and what to do next |
| Safety | Scam and sponsor checks, and what to do if you clicked |
| Code | App plans, build prompts and code explained |
| Udon | VRChat world scripts: fixes, features, menus, avatar menus and Unity editor tools |
| Bug Fix | Errors, logs and bug reports, one step at a time |
| Reverse Engineer | Turning an Android app into a PC app, server or Docker web app, and bringing back dead games |
| Notifications | Posts and emails for new songs, videos and streams |
| Settings | Artist name, text size, short answers, and starting choices for each studio |

> **VRChat and AI:** please don't abuse AI for VRChat. Make your work by hand and by yourself. The VRChat and Udon studios are for learning and first steps only. Many people in VRChat hate AI-made content, so we recommend you don't use it for anything you publish.

It writes words and prompts for you to copy. It doesn't make songs or videos, post, send or upload. Pictures are made by your AI, if it can.

**Easier reading:** in Settings, pick bigger text and short lines. Finished text has a Read aloud button, if your app allows it.

## Try it first
You need [Node.js](https://nodejs.org) 20 or newer. Then:

```
git clone https://github.com/NekoSuneProjects/creator-studio-mcp.git
cd creator-studio-mcp
npm install
npm start
```

Open <http://localhost:3001>. The homepage has a live demo, the tool list, and setup steps for ChatGPT, Claude, Codex, Gemini CLI, VS Code, Cursor, OpenCode, Goose, Open WebUI, LibreChat, LM Studio, OpenClaw, Hermes Agent and n8n.

| Address | What it is |
|---|---|
| `/` | Homepage |
| `/try` | Test page. Shows the message your AI would get |
| `/mcp` | The MCP server. Public, no account or key |
| `/offline` | Downloads the offline copy |

## Connect Claude Desktop
1. Open Settings, then Developer, then Edit Config.
2. Add this, with your own path to this folder:

```json
{
  "mcpServers": {
    "creator-studio": {
      "command": "node",
      "args": ["C:/path/to/this/folder/src/main.js", "--stdio"]
    }
  }
}
```

3. Close Claude completely, open it again and say "open the creator studio". You don't need `npm start` for this.

**Claude Code:** `claude mcp add creator-studio -- node "C:/path/to/this/folder/src/main.js" --stdio`. It runs in a terminal, so you get the text menu.

## Connect ChatGPT or claude.ai
These run online, so they need an `https` address that reaches your PC.

1. Run `npm start` and leave it open.
2. In a second window run `npm run tunnel`. It prints an address ending in `trycloudflare.com`.
3. Take that address and add `/mcp` on the end. Then add the whole address:
   - **ChatGPT:** [chatgpt.com/plugins](https://chatgpt.com/plugins), the plus button, **Add custom MCP server**, no authentication.
   - **claude.ai:** Settings, Connectors, Add custom connector.
4. Start a new chat and say "open the creator studio". In ChatGPT, type `@` and pick it first.

Your account or workspace may limit custom servers. The tunnel address changes each time you start it, and stops working when you close it. 

**It's public.** There is no account and no API key. Anyone with the address can use the studio. It saves nothing about them, and it can't read your files.

**Apps in Docker** (Open WebUI, LibreChat, n8n): use `http://host.docker.internal:3001/mcp`. On Linux, also start the server with `HOST=0.0.0.0`, and only on a network you trust.

**Hosting it for good:** see [Pterodactyl and your own domain](#pterodactyl-and-your-own-domain). Any other Node host works too: set `HOST=0.0.0.0` and `PUBLIC_HOST=your.domain`, and put HTTPS in front.

## Pterodactyl and your own domain
You need Node.js 22 or 24, and about 1 GB of memory and 2 GB of disk, because it tries new versions on the side.

**1. Make the upload file.** Copy `.env.example` to `.env`, put your domain in it, and run `npm run pack`. You get `creator-studio.tar.gz`.

**2. Make the server.**
- If you are a panel admin: in Nests, import `deploy/pterodactyl-egg.json`. Create a server with it and fill in Domain.
- If you use the standard Node.js egg: set the repo address, branch `main` and Auto Update `1`. Its startup line runs `ts-node` even for `.js` files, which can crash. Change it to `if [[ -d .git ]] && [[ {{AUTO_UPDATE}} == "1" ]]; then git pull; fi; exec node start.js`. Then make a `.env` file with your domain.

**3. Upload.** In Files, upload `creator-studio.tar.gz` and unarchive it. `package.json` must be in the top folder. Press Start.

**4. Point the domain at it.** Pick one:
- **Nginx:** add a DNS A record from your domain to the machine that runs Nginx. Use `deploy/nginx.conf`, with the address and port from the server's Network tab. Certbot adds HTTPS.
- **Cloudflare Tunnel:** add a public hostname for your domain, with the service `http://ADDRESS:PORT` from the Network tab.

**5. Check it.** Open `https://your.domain`. Your MCP address is `https://your.domain/mcp`, and you can share it with anyone.

| Problem | Fix |
|---|---|
| Invalid Host | The domain in `.env` or in the panel doesn't match, or the proxy doesn't pass on the Host |
| Exit code 128 and no other text | The container couldn't start. Most often the port is in use or the allocation's IP is wrong. Look in `/var/log/pterodactyl/wings.log` |
| "The import file must be a file of type" | You saved the GitHub page. Use the Raw button, or the file from this folder |
| 502 Bad Gateway | Wrong address or port in Nginx, or the server is off |
| ChatGPT or Claude can't connect | Use https with no port in the address. On Cloudflare, turn off bot checks for `/mcp` |

**Updates are automatic.** `start.js` follows the GitHub repository in `GIT_REPO`:
- It looks for a new version about once a minute, and when someone opens the menu.
- It installs the new version on the side and tries it. It only goes live if it works.
- If the app crashes or hangs, it starts again. If a new version crashes 3 times in 5 minutes, it goes back to the last good one.
- It keeps checking GitHub the whole time, so you can always push a fix.
- `start.js` never replaces itself. The console tells you if there is a newer one to copy over.

Anyone who can push to that repository can run code on your server. Use two-factor login on GitHub and only give access to people you trust. To turn updates off, set `AUTO_UPDATE=0`.  Block the server's port from the internet if you can, so people only come in through HTTPS.

## Reverse Engineer Studio
It asks you to accept an agreement first.

- **Allowed:** apps you made, have permission for, or that are open source. Devices you own. Games that shut down 3 or more years ago.
- **Not allowed:** active games, big company games such as Rockstar's, malware, backdoors, stealing data, cheats, cracks and piracy.
- **Your responsibility:** you are responsible for what you do with it. NekoSuneProjects is not responsible for your actions or any illegal use. Agreeing doesn't make something legal.

It needs an AI that can open files, such as Claude Code or Codex.

## Tools

| Tool | What it does |
|---|---|
| `open_creator_studio` | Opens the clickable menu |
| `show_result` | Shows finished text with Copy and Read aloud buttons, and checks its length and style |
| `ask_user` | Asks one short question with answers to tap |
| `get_studio_rules` | Gives the AI the rules for one task |
| `find_vrchat_assets` | Finds video players, AudioLink lights, games and tools for VRChat worlds. The list is `knowledge/vrchat-assets.json` |
| `read_vrchat_docs` | Finds a page in VRChat's official creator docs and reads the newest version |
| `get_studio_options` | The choices for one task as text |
| `show_song` | Shows a finished song with copy buttons, and checks it for mistakes |
| `get_song_rules` | Gives the AI the rules for that style, music AI and plan |
| `get_music_options` | The same choices as text, for apps without clickable screens |
| `check_for_updates` | Checks GitHub for newer song rules |

## Updates and offline mode
- When the menu opens, it checks for newer menus and shows **Update now**. After that it lists what's new. The update is saved in that browser, if the app allows it.
- If the server is down, menus already open in a chat still work. They put the writing rules inside the message. An AI app can't open a new menu while the server is down, so use the offline copy from the homepage (`/offline`) then.
- If you add or rename a tool, press **Refresh** on Creator Studio in ChatGPT once.

## Change it

| To change | Edit |
|---|---|
| Music AIs, plans and limits | `src/providers.js` |
| Styles, speeds, menu choices, and what changes what | `src/options.js` |
| All other studios and their choices | `src/studios.js`, `src/more-studios.js`, `src/model-studio.js`, `src/udon-studio.js` |
| Their writing rules | `knowledge/studios.md` |
| Song rules | `knowledge/SKILL.md` |
| The check for AI-sounding text | `src/human.js` |
| Look of the screens | `ui/` |
| Homepage | `site/` |
| Setup steps for each app | `site/guides.js` |

Run `npm test` afterwards. For a new version, raise `version` in `package.json` and add a few lines at the top of `CHANGELOG.md`. People see those lines after they update.

## Privacy
The web server saves nothing about its visitors. In ChatGPT and claude.ai, settings stay in your browser, if the app allows it. In Claude Desktop they are in `.creator-studio/settings.json` in your user folder, on your own computer. Whatever you type or attach goes to that AI, so leave out passwords, addresses and other people's private details. Never put lyrics or characters in this folder if you share it.

MIT licence.
