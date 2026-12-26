// node src/main.js          web server for ChatGPT, claude.ai and the test page
// node src/main.js --stdio  for apps that start the server themselves, such as Claude Desktop
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
// Settings from a .env file, for hosts where you can't set them another way. Load it before the rest.
// A panel can pass an empty value, which would hide the one in the file.
if (!process.env.PUBLIC_HOST) delete process.env.PUBLIC_HOST;
try { process.loadEnvFile(fileURLToPath(new URL('../.env', import.meta.url))); } catch (error) { if (error.code !== 'ENOENT') throw error; }
const { createServer } = await import('./server.js');
const { ownStore } = await import('./store.js');

if (process.argv.includes('--stdio')) {
  const { StdioServerTransport } = await import('@modelcontextprotocol/server/stdio');
  await createServer({ store: ownStore() }).connect(new StdioServerTransport());
} else {
  const { createMcpExpressApp } = await import('@modelcontextprotocol/express');
  const { NodeStreamableHTTPServerTransport } = await import('@modelcontextprotocol/node');
  // Pterodactyl gives the port as SERVER_PORT, and the server must listen on every address in its container.
  const panel = process.env.SERVER_PORT, port = Number(panel || process.env.PORT || 3001), host = process.env.HOST || (panel ? '0.0.0.0' : '127.0.0.1');
  // PUBLIC_HOST is your own domain, when you host this online.
  // People often paste the whole address, so keep only the name.
  const domains = (process.env.PUBLIC_HOST || '').split(',').map(x => x.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/[:/].*$/, '')).filter(Boolean);
  const online = host !== '127.0.0.1' && domains.length > 0;
  // Docker calls this computer host.docker.internal.
  const names = ['localhost', '127.0.0.1', 'host.docker.internal', ...domains];
  const app = createMcpExpressApp({ host, allowedHosts: names, ...(!online && { allowedOrigins: [...names, 'chatgpt.com', 'claude.ai'] }), jsonLimit: '1mb' });

  // Public: no account, no key, and nothing is saved here. Web pages on other sites may use it too when it runs online.
  if (online) app.use('/mcp', (req, res, next) => {
    res.set({ 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, Accept, Authorization, Mcp-Protocol-Version, Mcp-Session-Id, Mcp-Method, Mcp-Name, Last-Event-ID', 'Access-Control-Expose-Headers': 'Mcp-Session-Id, Mcp-Protocol-Version' });
    if (req.method === 'OPTIONS') res.sendStatus(204); else next();
  });
  app.all('/mcp', async (req, res) => {
    const server = createServer(), transport = new NodeStreamableHTTPServerTransport({ sessionIdGenerator: undefined });
    res.on('close', () => { transport.close().catch(() => {}); server.close().catch(() => {}); });
    try {
      await server.connect(transport);
      await transport.handleRequest(req, res, req.body);
    } catch (error) {
      console.error('MCP error:', error);
      if (!res.headersSent) res.status(500).json({ jsonrpc: '2.0', error: { code: -32603, message: 'Internal server error' }, id: null });
    }
  });
  for (const [path, page] of [['/', 'home'], ['/try', 'preview']]) app.get(path, async (req, res) => res.type('html').set({ 'Content-Security-Policy': "frame-ancestors 'self'", 'X-Content-Type-Options': 'nosniff' }).send(await readFile(new URL(`../dist/${page}.html`, import.meta.url), 'utf8')));

  app.get('/offline', async (req, res) => res.type('html').set({ 'Content-Disposition': 'attachment; filename="creator-studio-offline.html"', 'X-Content-Type-Options': 'nosniff' }).send(await readFile(new URL('../dist/offline.html', import.meta.url), 'utf8')));

  const web = app.listen(port, host, error => {
    if (error) { console.error(error.code === 'EADDRINUSE' ? `Port ${port} is already in use. Close the other copy, or set PORT to another number.` : error); process.exit(1); }
const site = domains[0] ? `https://${domains[0]}` : `http://localhost:${port}`;
    console.log(`Creator Studio is running on port ${port}.\n  Homepage:  ${site}/\n  MCP address:  ${site}/mcp   (public, no account or key)`);
    if (!panel && domains[0]) console.log(`  On this computer:  http://localhost:${port}/`);
    if (panel && !domains[0]) console.log('  Set PUBLIC_HOST to your domain, or it will refuse visitors.');
  });
  process.on('disconnect', () => process.exit(0)); // start.js is gone, so don't stay behind without it.
  for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => { web.close(() => process.exit(0)); web.closeAllConnections(); });
}
