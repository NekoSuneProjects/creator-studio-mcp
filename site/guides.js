// Setup steps for each app, shown on the homepage. {MCP} becomes this server's address.
// A step is text, or { code } for something to copy. "online" means the app needs a public https address.
const json = x => ({ code: JSON.stringify(x, null, 2) });
export const GUIDES = {
  'Chat apps': [
    { name: 'ChatGPT', online: true, cards: true, steps: ['Open chatgpt.com/plugins and press the plus button.', 'Choose Add custom MCP server. Pick no authentication.', 'Paste this address:', { code: '{MCP}' }, 'Start a new chat, type @, pick Creator Studio and say "open the creator studio".'], note: 'Your plan or workspace may limit custom servers.' },
    { name: 'Claude', online: true, cards: true, steps: ['Open Customize, then Connectors.', 'Choose Add custom connector.', 'Paste this address and press Add:', { code: '{MCP}' }, 'Start a new chat and say "open the creator studio".'], note: 'Works on claude.ai and in the desktop app. Free accounts can add one custom connector.' },
    { name: 'Claude Desktop, offline', cards: true, steps: ['Install Creator Studio on your computer.', 'In Claude, open Settings, Developer, Edit Config.', 'Add this, with your own folder path:', json({ mcpServers: { 'creator-studio': { command: 'node', args: ['C:/path/to/creator-studio/src/main.js', '--stdio'] } } }), 'Close Claude fully and open it again.'], note: 'Claude starts the studio itself, so no web address is needed.' },
  ],
  'Code editors and agents': [
    { name: 'Claude Code', steps: ['Run this in a terminal:', { code: 'claude mcp add --transport http creator-studio {MCP}' }] },
    { name: 'Codex', steps: ['Add this to ~/.codex/config.toml:', { code: '[mcp_servers.creator-studio]\nurl = "{MCP}"' }, 'Restart Codex.'] },
    { name: 'Gemini CLI', steps: ['Run this in a terminal:', { code: 'gemini mcp add --scope user --transport http creator-studio {MCP}' }] },
    { name: 'VS Code', cards: true, steps: ['Create .vscode/mcp.json in your project:', json({ servers: { 'creator-studio': { type: 'http', url: '{MCP}' } } }), 'Open Copilot Chat in Agent mode.'] },
    { name: 'Cursor', cards: true, steps: ['Add this to ~/.cursor/mcp.json:', json({ mcpServers: { 'creator-studio': { url: '{MCP}' } } })] },
    { name: 'OpenCode', steps: ['Add this to opencode.json:', json({ mcp: { servers: { 'creator-studio': { type: 'remote', url: '{MCP}' } } } })] },
    { name: 'Goose', cards: true, steps: ['Run goose configure and choose Add Extension.', 'Choose Remote Extension (Streamable HTTP).', 'Paste this address:', { code: '{MCP}' }] },
  ],
  'Self-hosted': [
    { name: 'Open WebUI', docker: true, steps: ['As an admin, open Admin Settings, then External Tools.', 'Press the plus button and set the type to MCP (Streamable HTTP).', 'Paste this address and save:', { code: '{MCP}' }], note: 'Needs version 0.6.31 or newer. Don\'t pick OpenAPI as the type.' },
    { name: 'LibreChat', docker: true, steps: ['Add this to librechat.yaml:', { code: 'mcpServers:\n  creator-studio:\n    type: streamable-http\n    url: {MCP}' }, 'Restart LibreChat.'], note: 'For an address on your own network, you may need to list it in mcpSettings.allowedDomains.' },
    { name: 'LM Studio', steps: ['Open mcp.json in the in-app editor.', 'Add this:', json({ mcpServers: { 'creator-studio': { url: '{MCP}' } } })], note: 'Pick a model that can use tools.' },
    { name: 'OpenClaw', steps: ['Run this in a terminal:', { code: 'openclaw mcp add creator-studio --url {MCP} --transport streamable-http\nopenclaw mcp doctor creator-studio --probe' }] },
    { name: 'Hermes Agent', steps: ['Add this to ~/.hermes/config.yaml:', { code: 'mcp_servers:\n  creator-studio:\n    url: "{MCP}"' }, 'Type /reload-mcp in your chat.'] },
    { name: 'n8n', docker: true, steps: ['Add an MCP Client Tool node to your AI Agent.', 'Set the transport to HTTP Streamable.', 'Paste this address:', { code: '{MCP}' }] },
  ],
  'Something else': [
    { name: 'Any MCP app', steps: ['Look for MCP, Tools, Connectors or Extensions in its settings.', 'Choose Streamable HTTP, and no authentication.', 'Paste this address:', { code: '{MCP}' }], note: 'If it only runs local commands, use: node src/main.js --stdio' },
  ],
};
export const TOOLS = [
  ['open_creator_studio', 'Opens the clickable menu, or one form in it'],
  ['show_song', 'Shows a finished song with copy buttons, and checks it'],
  ['show_result', 'Shows any other finished text, and checks length and style'],
  ['ask_user', 'Asks one short question with answers to tap'],
  ['get_song_rules', 'Writing rules for a genre, music AI and plan'],
  ['get_studio_rules', 'Writing rules for any other task'],
  ['find_vrchat_assets', 'Finds video players, music lights, games and tools for VRChat worlds'],
  ['read_vrchat_docs', 'Finds and reads VRChat\'s official creator pages'],
  ['get_music_options', 'Song choices as text'],
  ['get_studio_options', 'Choices for any other task as text'],
  ['check_for_updates', 'Looks for newer song rules'],
];
