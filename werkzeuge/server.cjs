// Kleiner Webserver zum Ansehen der Seite: node werkzeuge/server.cjs, dann http://localhost:8123 oeffnen
// Mit dem Zusatz wlan auch fuer andere Geraete im selben Netz, dann nur die Dateien der Webseite
const http = require('http'), fs = require('fs'), path = require('path');
const wurzel = path.resolve(__dirname, '..'), port = +process.env.PORT || 8123, wlan = process.argv.includes('wlan');
const typ = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.glb': 'model/gltf-binary', '.stl': 'model/stl', '.ttf': 'font/ttf', '.txt': 'text/plain; charset=utf-8' };
http.createServer((q, a) => {
  let p; try { p = decodeURIComponent(q.url.split('?')[0]); } catch { a.writeHead(400).end(); return; }
  const f = path.join(wurzel, p.endsWith('/') ? p + 'index.html' : p);
  if (!f.startsWith(wurzel + path.sep) || f.includes(path.sep + '.git')) { a.writeHead(404).end(); return; }
  if (wlan && !/^(index\.html|(konfigurator|webseite)[\\/].+)$/.test(path.relative(wurzel, f))) { a.writeHead(404).end(); return; }
  fs.readFile(f, (e, d) => e ? a.writeHead(404).end('Nicht gefunden') : a.writeHead(200, { 'Content-Type': typ[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }).end(d));
}).listen(port, wlan ? '0.0.0.0' : '127.0.0.1', () => console.log(`http://localhost:${port}`));
