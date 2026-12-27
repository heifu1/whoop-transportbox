// Baut alle Varianten und schreibt Bilder, GLB, STL und daten.json fuer die Webseite
const fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');
const { spawn } = require('child_process');
const S = __dirname, OUT = process.argv[2], src = path.join(S, 'cad-e15f', 'project'), W = path.join(S, 'web-build');
const drohnen = [['air65', 'BETAFPV Air65'], ['air75', 'BETAFPV Air75']];
const lader = [['betafpv', 'BETAFPV-Ladegerät'], ['vifly', 'VIFLY WhoopStor 3']];
const akkus = [['lava2-580', 'LAVA II 580 mAh'], ['lava2-280', 'LAVA II 280 mAh'], ['lava2-320', 'LAVA II 320 mAh'], ['lava2-480', 'LAVA II 480 mAh'], ['lava2-680', 'LAVA II 680 mAh'], ['lava-260', 'LAVA 260 mAh'], ['lava-300', 'LAVA 300 mAh'], ['lava-450', 'LAVA 450 mAh'], ['lava-550', 'LAVA 550 mAh']];
const mk = d => fs.mkdirSync(d, { recursive: true });

// ---------- Netze ----------
const buf = (b64, T) => { const b = Buffer.from(b64, 'base64'); return new T(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
function body(j, name) {
  const b = j.bodies.find(x => x.id.split('#')[1] === name); if (!b) throw new Error('fehlt: ' + name);
  const sh = j.shapes[b.shape], P = buf(sh.positions, Float32Array), N = buf(sh.normals, Float32Array), I = buf(sh.indices, Uint32Array);
  const sum = sh.faces.reduce((a, f) => a + f.count, 0), unit = sum === I.length ? 1 : sum * 3 === I.length ? 3 : 0;
  if (!unit) throw new Error('Flaechenzahl ' + sum + ' / ' + I.length);
  const col = new Array(I.length / 3);
  for (const f of sh.faces) { const c = hex(f.color || b.color || '#888888'); for (let t = f.first * unit / 3; t < (f.first + f.count) * unit / 3; t++) col[t] = c; }
  return { P, N, I, col, M: b.matrix };
}
// Dreiecksliste: [9 Koordinaten, 9 Normalen, Farbe]
function tris(b, world, keep) {
  const M = b.M, r = [], ap = (a, i, w) => { const x = a[i * 3], y = a[i * 3 + 1], z = a[i * 3 + 2]; return world ? [0, 1, 2].map(k => M[k] * x + M[4 + k] * y + M[8 + k] * z + w * M[12 + k]) : [x, y, z]; };
  for (let t = 0; t < b.col.length; t++) { const v = [0, 1, 2].map(k => ap(b.P, b.I[t * 3 + k], 1)); if (keep && !keep(v)) continue; r.push({ v, n: [0, 1, 2].map(k => ap(b.N, b.I[t * 3 + k], 0)), c: b.col[t] }); }
  return r;
}
function box(ts) { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const t of ts) for (const v of t.v) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], v[k]); hi[k] = Math.max(hi[k], v[k]); } return { lo, hi, size: hi.map((h, k) => +(h - lo[k]).toFixed(2)) }; }

// ---------- STL, Druckseite nach unten ----------
const lage = { unterteil: v => v, verschluss: v => v, deckel: ([x, y, z]) => [x, -y, -z], fachdeckel: ([x, y, z]) => [x, -y, -z], akkueinsatz: ([x, y, z]) => [x, -z, y] };
function stl(b, name) {
  let ts = tris(b, false).map(t => ({ v: t.v.map(lage[name]) })), bb = box(ts), flat = z0 => ts.reduce((a, t) => { if (t.v.some(v => Math.abs(v[2] - z0) > 0.02)) return a; const [p, q, r] = t.v; return a + Math.abs((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])) / 2; }, 0);
  if (name === 'akkueinsatz' && flat(bb.lo[2]) < 100) throw new Error('Einsatz liegt nicht flach');
  const auflage = flat(bb.lo[2]), cx = (bb.lo[0] + bb.hi[0]) / 2, cy = (bb.lo[1] + bb.hi[1]) / 2;
  const o = Buffer.alloc(84 + ts.length * 50); o.writeUInt32LE(ts.length, 80); let p = 84;
  for (const t of ts) { const q = t.v.map(v => [v[0] - cx, v[1] - cy, v[2] - bb.lo[2]]), a = q[1].map((x, k) => x - q[0][k]), b2 = q[2].map((x, k) => x - q[0][k]); let n = [a[1] * b2[2] - a[2] * b2[1], a[2] * b2[0] - a[0] * b2[2], a[0] * b2[1] - a[1] * b2[0]]; const l = Math.hypot(...n) || 1; for (const x of n) { o.writeFloatLE(x / l, p); p += 4; } for (const v of q) for (const x of v) { o.writeFloatLE(x, p); p += 4; } p += 2; }
  return { o, size: bb.size, auflage: Math.round(auflage) };
}

// ---------- GLB, Meter, Y oben ----------
function glb(ts) {
  const bb = box(ts), c = [(bb.lo[0] + bb.hi[0]) / 2, (bb.lo[1] + bb.hi[1]) / 2, bb.lo[2]], g = new Map();
  for (const t of ts) { const k = t.c.join(); if (!g.has(k)) g.set(k, []); g.get(k).push(t); }
  const bins = [], views = [], acc = [], prims = [], mats = []; let off = 0;
  const add = (f32, mm) => { const b = Buffer.from(f32.buffer); views.push({ buffer: 0, byteOffset: off, byteLength: b.length, target: 34962 }); off += b.length; bins.push(b); acc.push({ bufferView: views.length - 1, componentType: 5126, count: f32.length / 3, type: 'VEC3', ...(mm || {}) }); return acc.length - 1; };
  const lin = x => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
  for (const [k, l] of g) {
    const P = new Float32Array(l.length * 9), N = new Float32Array(l.length * 9); let i = 0; const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (const t of l) for (let q = 0; q < 3; q++) { const v = t.v[q], n = t.n[q], w = [(v[0] - c[0]) / 1000, (v[2] - c[2]) / 1000, -(v[1] - c[1]) / 1000], ln = Math.hypot(...n) || 1; P.set(w, i); N.set([n[0] / ln, n[2] / ln, -n[1] / ln], i); for (let z = 0; z < 3; z++) { lo[z] = Math.min(lo[z], P[i + z]); hi[z] = Math.max(hi[z], P[i + z]); } i += 3; }
    mats.push({ pbrMetallicRoughness: { baseColorFactor: [...k.split(',').map(x => lin(+x)), 1], metallicFactor: 0, roughnessFactor: 0.6 } });
    prims.push({ attributes: { POSITION: add(P, { min: lo, max: hi }), NORMAL: add(N) }, material: mats.length - 1 });
  }
  let js = Buffer.from(JSON.stringify({ asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0 }], meshes: [{ primitives: prims }], materials: mats, accessors: acc, bufferViews: views, buffers: [{ byteLength: off }] }));
  js = Buffer.concat([js, Buffer.alloc((4 - js.length % 4) % 4, 32)]);
  const h = (n, t) => { const b = Buffer.alloc(8); b.writeUInt32LE(n, 0); b.writeUInt32LE(t, 4); return b; }, head = Buffer.alloc(12); head.write('glTF'); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + js.length + off, 8);
  return Buffer.concat([head, h(js.length, 0x4E4F534A), js, h(off, 0x004E4942), ...bins]);
}

// Ein Bauteil in Lage der geschlossenen Box, Millimeter, Z oben, fuer den Betrachter der Webseite
function szene(b) {
  const nv = b.P.length / 3, M = b.M, P = new Float32Array(nv * 3), N = new Int8Array(nv * 4), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (let i = 0; i < nv; i++) { const p = b.P.subarray(i * 3, i * 3 + 3), n = b.N.subarray(i * 3, i * 3 + 3), w = [0, 1, 2].map(k => M[k] * n[0] + M[4 + k] * n[1] + M[8 + k] * n[2]), l = Math.hypot(...w) || 1; for (let k = 0; k < 3; k++) { const v = Math.fround(M[k] * p[0] + M[4 + k] * p[1] + M[8 + k] * p[2] + M[12 + k]); P[i * 3 + k] = v; lo[k] = Math.min(lo[k], v); hi[k] = Math.max(hi[k], v); N[i * 4 + k] = Math.round(w[k] / l * 127); } }
  const g = new Map(); b.col.forEach((c, t) => { const k = c.join(); if (!g.has(k)) g.set(k, []); g.get(k).push(b.I[t * 3], b.I[t * 3 + 1], b.I[t * 3 + 2]); });
  const bins = [], views = [], acc = []; let off = 0; const add = (a, o, target) => { const x = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = Buffer.alloc((4 - x.length % 4) % 4); views.push({ buffer: 0, byteOffset: off, byteLength: x.length, target, ...(o.stride ? { byteStride: o.stride } : {}) }); delete o.stride; off += x.length + pad.length; bins.push(x, pad); acc.push({ bufferView: views.length - 1, ...o }); return acc.length - 1; };
  const a = { POSITION: add(P, { componentType: 5126, count: nv, type: 'VEC3', min: lo, max: hi }, 34962), NORMAL: add(N, { componentType: 5120, normalized: true, count: nv, type: 'VEC3', stride: 4 }, 34962) }, lin = x => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }, mats = [], prims = [];
  for (const [k, l] of g) { mats.push({ pbrMetallicRoughness: { baseColorFactor: [...k.split(',').map(x => lin(+x)), 1], metallicFactor: 0, roughnessFactor: 0.6 } }); prims.push({ attributes: a, indices: add(nv < 65536 ? new Uint16Array(l) : new Uint32Array(l), { componentType: nv < 65536 ? 5123 : 5125, count: l.length, type: 'SCALAR' }, 34963), material: mats.length - 1 }); }
  let js = Buffer.from(JSON.stringify({ asset: { version: '2.0' }, extensionsUsed: ['KHR_mesh_quantization'], extensionsRequired: ['KHR_mesh_quantization'], scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0 }], meshes: [{ primitives: prims }], materials: mats, accessors: acc, bufferViews: views, buffers: [{ byteLength: off }] })); js = Buffer.concat([js, Buffer.alloc((4 - js.length % 4) % 4, 32)]);
  const h = (n, t) => { const x = Buffer.alloc(8); x.writeUInt32LE(n, 0); x.writeUInt32LE(t, 4); return x; }, head = Buffer.alloc(12); head.write('glTF'); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + js.length + off, 8);
  return Buffer.concat([head, h(js.length, 0x4E4F534A), js, h(off, 0x004E4942), ...bins]);
}

// ---------- PNG, durchsichtiger Hintergrund ----------
function crc(b) { let c = ~0; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xEDB88320 : c >>> 1; } return ~c >>> 0; }
function png(w, h, px) { const raw = Buffer.alloc(h * (w * 4 + 1)); for (let y = 0; y < h; y++) px.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4); const ch = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), l = Buffer.alloc(4), c = Buffer.alloc(4); l.writeUInt32BE(d.length); c.writeUInt32BE(crc(b)); return Buffer.concat([l, b, c]); }; const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 6; return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), ch('IHDR', ih), ch('IDAT', zlib.deflateSync(raw)), ch('IEND', Buffer.alloc(0))]); }
function render(ts, az, el, w = 900, h = 675) {
  const ss = 3, W2 = w * ss, H2 = h * ss, r = Math.PI / 180, ca = Math.cos(az * r), sa = Math.sin(az * r), ce = Math.cos(el * r), se = Math.sin(el * r);
  const R = [ca, sa, 0], F = [sa * ce, -ca * ce, se], U = [-sa * se, ca * se, ce], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const pr = ts.map(t => t.v.map(v => { const p = [dot(v, R), dot(v, U), dot(v, F)]; x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); return p; }));
  const sc = Math.min(W2 / (x1 - x0), H2 / (y1 - y0)) * 0.92, mx = (x0 + x1) / 2, my = (y0 + y1) / 2, Z = new Float32Array(W2 * H2).fill(-1e9), C = new Float32Array(W2 * H2 * 3);
  const nm = a => { const l = Math.hypot(...a); return a.map(x => x / l); }, L1 = nm(F.map((f, k) => f * 0.75 + U[k] * 0.9 - R[k] * 0.5)), L2 = nm(F.map((f, k) => f * 0.6 + R[k] * 1));
  ts.forEach((t, i) => {
    const q = pr[i].map(p => [(p[0] - mx) * sc + W2 / 2, H2 / 2 - (p[1] - my) * sc, p[2]]), [a, b, c] = q, A = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (Math.abs(A) < 1e-9) return;
    const s = t.n.map(n => { const l = Math.hypot(...n) || 1, m = n.map(x => x / l), sp = Math.max(0, dot(m, nm(L1.map((x, k) => x + F[k])))) ** 40; return [0.5 + 0.46 * Math.max(0, dot(m, L1)) + 0.26 * Math.max(0, dot(m, L2)), sp * 0.16]; });
    for (let y = Math.max(0, Math.ceil(Math.min(a[1], b[1], c[1]) - .5)); y <= Math.min(H2 - 1, Math.max(a[1], b[1], c[1])); y++) for (let x = Math.max(0, Math.ceil(Math.min(a[0], b[0], c[0]) - .5)); x <= Math.min(W2 - 1, Math.max(a[0], b[0], c[0])); x++) {
      const px = x + .5, py = y + .5, u = ((px - a[0]) * (c[1] - a[1]) - (py - a[1]) * (c[0] - a[0])) / A, v = ((b[0] - a[0]) * (py - a[1]) - (b[1] - a[1]) * (px - a[0])) / A, o = 1 - u - v; if (u < -1e-6 || v < -1e-6 || o < -1e-6) continue;
      const z = o * a[2] + u * b[2] + v * c[2], k = y * W2 + x; if (z <= Z[k]) continue; Z[k] = z; const d = o * s[0][0] + u * s[1][0] + v * s[2][0], g = o * s[0][1] + u * s[1][1] + v * s[2][1]; for (let e = 0; e < 3; e++) C[k * 3 + e] = Math.min(255, t.c[e] * d + 255 * g);
    }
  });
  const px = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let n = 0; const s = [0, 0, 0]; for (let j = 0; j < ss; j++) for (let i = 0; i < ss; i++) { const k = (y * ss + j) * W2 + x * ss + i; if (Z[k] > -1e8) { n++; for (let e = 0; e < 3; e++) s[e] += C[k * 3 + e]; } } const o = (y * w + x) * 4; if (n) { for (let e = 0; e < 3; e++) px[o + e] = s[e] / n; px[o + 3] = Math.round(255 * n / (ss * ss)); } }
  return png(w, h, px);
}

// ---------- Varianten bauen ----------
const jobs = [];
for (let d = 0; d < 2; d++) for (let l = 0; l < 2; l++) { for (const a of [2, 0, 1, 3, 4, 5, 6, 7, 8]) jobs.push({ d, l, a, id: `${d}${l}${a}` }); jobs.push({ d, l, a: 2, id: `${d}${l}offen`, pose: 'scharnier=105deg,riegel=90deg' }); }
const fertig = process.argv.includes('--ohne-bau');
const build = j => new Promise((ok, no) => {
  if (fertig) return ok(path.join(W, j.id + '.json'));
  const dir = path.join(W, j.id, 'project'), f = path.join(W, j.id + '.json'); mk(dir);
  for (const x of fs.readdirSync(src)) if (/\.(part|asm)\.txt$|^design\.json$|^manifest\.txt$/.test(x)) fs.copyFileSync(path.join(src, x), path.join(dir, x));
  const m = path.join(dir, 'main.asm.txt'); let t = fs.readFileSync(m, 'utf8');
  for (const [n, v] of [['whoop_typ', j.d], ['lader_typ', j.l], ['akku_typ', j.a]]) { const re = new RegExp('(param ' + n + ': count = )\\d+'); if (!re.test(t)) throw new Error(n); t = t.replace(re, '$1' + v); }
  fs.writeFileSync(m, t); if (fs.existsSync(f)) fs.unlinkSync(f);
  const c = spawn(process.execPath, [path.join(S, 'cad.cjs'), path.join(S, 'cad-e15f'), dir, '--built', f, ...(j.pose ? ['--pose', j.pose] : [])]); let o = ''; c.stdout.on('data', x => o += x); c.stderr.on('data', x => o += x);
  c.on('close', () => { const e = o.split(/\r?\n/).filter(l => /^ERROR|OVERLAP|Fault found/.test(l)); if (!fs.existsSync(f) || e.length) return no(new Error(j.id + ' ' + (e[0] || o.slice(-400)))); ok(f); });
});
const geraete = ['whoop', 'ladegeraet', 'akkus'], teile = ['unterteil', 'deckel', 'verschluss', 'akkueinsatz', 'fachdeckel'], schr = ['schraube_links', 'schraube_rechts', 'schraube_vorn'];
const daten = { hinweis: 'Alle Maße in mm. STL liegen in Druckrichtung, 6 Akkufächer. GLB in Metern, Y oben.', drohnen: [], ladegeraete: [], akkus: [], boxen: [] }, bekannt = new Map(), fehler = [];
const put = (rel, b) => { const f = path.join(OUT, rel); mk(path.dirname(f)); fs.writeFileSync(f, b); return rel; };
function geraet(ordner, id, name, extra, ts, az, el) { return { id, name, ...extra, masse_modell: box(ts).size, bild: put(`${ordner}/${id}.png`, render(ts, az, el)), modell: put(`${ordner}/${id}.glb`, glb(ts)) }; }
function auswerten(j, f) {
  const b = JSON.parse(fs.readFileSync(f)), D = drohnen[j.d][0], L = lader[j.l][0], A = akkus[j.a][0], v = `${D}-${L}`;
  if (j.pose) { put(`boxen/${v}/offen.png`, render([...teile, ...geraete, ...schr].flatMap(n => tris(body(b, n), true)), 28, 38, 1200, 900)); return; }
  if (j.a === 2 && !j.l) daten.drohnen[j.d] = geraet('drohnen', D, drohnen[j.d][1], { whoop_typ: j.d }, tris(body(b, 'whoop'), false), 150, 38);
  if (j.a === 2 && !j.d) daten.ladegeraete[j.l] = geraet('ladegeraete', L, lader[j.l][1], { lader_typ: j.l }, tris(body(b, 'ladegeraet'), false), 35, 42);
  if (!j.d && !j.l) { const all = tris(body(b, 'akkus'), false), x0 = box(all).lo[0]; const ts = all.filter(t => t.v.every(p => p[0] < x0 + 9)).map(t => ({ c: t.c, v: t.v.map(([x, y, z]) => [z, y, -x]), n: t.n.map(([x, y, z]) => [z, y, -x]) })); daten.akkus[j.a] = geraet('akkus', A, akkus[j.a][1], { akku_typ: j.a, kapazitaet: +akkus[j.a][1].match(/(\d+) mAh/)[1], reihe: akkus[j.a][1].replace(/ \d+ mAh/, ''), herkunft: j.a === 2 ? 'gemessen' : 'hochgerechnet' }, ts, 35, 40); }
  const e = { id: `${v}-${A}`, drohne: D, ladegeraet: L, akku: A, whoop_typ: j.d, lader_typ: j.l, akku_typ: j.a, teile: {} };
  const zu = [...teile, ...schr].flatMap(n => tris(body(b, n), true)); e.aussen = box(zu).size;
  for (const n of teile) { const s = stl(body(b, n), n), h = crypto.createHash('sha1').update(s.o).digest('hex'); if (!bekannt.has(n + h)) bekannt.set(n + h, put(`boxen/${v}/${n}${j.a !== 2 ? '-' + A : ''}.stl`, s.o)); e.teile[n] = { datei: bekannt.get(n + h), groesse: s.size, auflage_mm2: s.auflage }; }
  e.bild_offen = `boxen/${v}/offen.png`; e.bild_zu = `boxen/${v}/zu.png`; e.modell = `boxen/${v}/box.glb`;
  if (j.a === 2) { put(e.bild_zu, render(zu, 35, 30, 1200, 900)); put(e.modell, glb(zu)); }
  e.szene = {};
  for (const n of [...teile, ...geraete, ...schr]) { const g = szene(body(b, n)), h = crypto.createHash('sha1').update(g).digest('hex').slice(0, 8); e.szene[n] = `szene/${n}-${h}.glb`; if (!bekannt.has(e.szene[n])) bekannt.set(e.szene[n], put(e.szene[n], g)); }
  const achse = n => b.joints.find(x => x.name === n).axis; e.achsen = { scharnier: achse('scharnier'), riegel: achse('riegel') };
  for (const n of teile) { const p = b.bodies.find(x => x.id.split('#')[1] === n).print || {}; e.teile[n].druck = p; }
  daten.boxen.push(e);
}
(async () => {
  const only = (process.argv[3] || '').startsWith('--') ? undefined : process.argv[3], list = only ? jobs.filter(j => only.split(',').includes(j.id)) : jobs; mk(OUT);
  // Akku 0 zuerst, dann heissen gemeinsame Teile nach der Version
  const res = new Map(); let i = 0;
  await Promise.all([0, 1, 2, 3].map(async () => { while (i < list.length) { const j = list[i++]; try { res.set(j, await build(j)); } catch (e) { fehler.push(e.message); } } }));
  for (const j of list) if (res.has(j)) try { auswerten(j, res.get(j)); } catch (e) { fehler.push(j.id + ' ' + e.stack.split('\n').slice(0, 3).join(' | ')); }
  daten.boxen.sort((a, b) => a.whoop_typ - b.whoop_typ || a.lader_typ - b.lader_typ || a.akku_typ - b.akku_typ);
  if (!only) fs.writeFileSync(path.join(OUT, 'daten.json'), JSON.stringify(daten, null, 1));
  let gr = 0, nr = 0; const lauf = d => { for (const x of fs.readdirSync(d, { withFileTypes: true })) x.isDirectory() ? lauf(path.join(d, x.name)) : (nr++, gr += fs.statSync(path.join(d, x.name)).size); }; lauf(OUT);
  console.log('gebaut', res.size, 'von', list.length, 'Dateien', nr, (gr / 1e6).toFixed(1) + ' MB'); console.log(fehler.join('\n') || 'keine Fehler');
  for (const e of daten.boxen.filter(e => e.akku_typ === 2 || only)) console.log(e.id, e.aussen.join(' x '), Object.entries(e.teile).map(([n, t]) => `${n} ${t.groesse.join('x')} Auflage ${t.auflage_mm2}`).join('; '));
})();
