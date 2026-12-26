const local = ['localhost', '127.0.0.1'].includes(location.hostname), address = `${location.origin}/mcp`;
// Tools that run in Docker can't use "localhost", because that means their own box.
document.querySelectorAll('code').forEach(c => {
  const url = local && c.closest('[data-docker]') ? address.replace(location.hostname, 'host.docker.internal') : address;
  c.textContent = c.textContent.replace('{MCP}', url);
});
if (local) {
  document.getElementById('local').hidden = false;
  document.querySelectorAll('[data-docker]').forEach(p => { const n = document.createElement('p'); n.className = 'note'; n.textContent = 'This address is for Docker. If the app runs without Docker, use localhost instead.'; p.append(n); });
  document.querySelectorAll('[data-online] ol').forEach(l => { const n = document.createElement('p'); n.className = 'note'; n.textContent = 'This app needs a public https address. The one below only works on this computer.'; l.before(n); });
}
const panels = [...document.querySelectorAll('.panel')], links = [...document.querySelectorAll('.apps a')];
function show() {
  const wanted = panels.find(p => `#${p.id}` === location.hash) || panels.find(p => p.classList.contains('on')) || panels[0];
  panels.forEach(p => p.classList.toggle('on', p === wanted));
  links.forEach(a => a.hash === `#${wanted.id}` ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
}
links.forEach(a => a.addEventListener('click', e => { e.preventDefault(); history.replaceState(null, '', a.hash); show(); if (matchMedia('(max-width:900px)').matches) document.querySelector('.panels').scrollIntoView(); }));
document.documentElement.classList.add('js'); show(); addEventListener('hashchange', show);
document.querySelectorAll('.copy').forEach(b => b.addEventListener('click', async () => {
  const text = b.parentElement.querySelector('code').textContent, status = document.getElementById('status');
  try { await navigator.clipboard.writeText(text); b.textContent = status.textContent = 'Copied'; }
  catch { getSelection().selectAllChildren(b.parentElement.querySelector('code')); b.textContent = 'Selected'; status.textContent = 'Selected. Copy it with your keyboard.'; }
  setTimeout(() => { b.textContent = 'Copy'; status.textContent = ''; }, 1600);
}));
