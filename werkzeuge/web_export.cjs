// Baut alle Bausteine der Webseite: jeden Boxkoerper einmal, je Schraube einen Satz Bloecke, dazu Geraete, Bilder und daten.json.
// Die Webseite setzt daraus Vorschau und STL zusammen, STL-Dateien gibt es darum keine
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const { spawn } = require('child_process');
const S = __dirname, OUT = process.argv[2], src = path.join(S, 'cad-e15f', 'project'), W = path.join(S, 'web-build');
const drohnen = [['air65', 'BETAFPV Air65'], ['air75', 'BETAFPV Air75'], ['meteor75pro2', 'BETAFPV Meteor75 Pro II Analog'], ['meteor75pro2-o4', 'BETAFPV Meteor75 Pro II O4'], ['meteor65pro2', 'BETAFPV Meteor65 Pro II Analog'], ['meteor65pro2-o4', 'BETAFPV Meteor65 Pro II O4']];
// Reihenfolge auf der Webseite: klein nach gross, die zwei Versionen eines Meteor nebeneinander
const REIHE = ['air65', 'air75', 'meteor65pro2', 'meteor65pro2-o4', 'meteor75pro2', 'meteor75pro2-o4'];
const lader = [['betafpv', 'BETAFPV Charger'], ['vifly', 'VIFLY WhoopStor 3'], ['e625', 'ISDT E625'], ['w63', 'GEPRC WooPower W63'], ['hexa', 'BETAFPV HexaCharger Pro'], ['none', 'No charger']];
// Ohne Ladegeraet liegt dort ein Akkufach mit Deckel. Der Koerper ladegeraet zeigt dann die sechs Akkus darin
const AKKUFACH = 5, VORRAT = 6;
const akkus = [['lava2-580', 'LAVA II 580 mAh'], ['lava2-280', 'LAVA II 280 mAh'], ['lava2-320', 'LAVA II 320 mAh'], ['lava2-480', 'LAVA II 480 mAh'], ['lava2-680', 'LAVA II 680 mAh'], ['lava-260', 'LAVA 260 mAh'], ['lava-300', 'LAVA 300 mAh'], ['lava-450', 'LAVA 450 mAh'], ['lava-550', 'LAVA 550 mAh']];
// Welche Akkus zu welcher Drohne gehoeren, der erste ist der Standard. Gleiche Liste wie PASST in konfigurator/app.js
// Die kleinen Akkus fuer Air75 und Meteor75 kommen mit den Bauten fuer den Einsatz dazu (siehe unten), im selben Deckel und Halter
const passt = [[2, 1, 5, 6], [0, 3, 4, 7, 8], [0, 3, 4, 7, 8], [0, 3, 4, 7, 8], [3, 0, 7, 8, 2, 1, 5, 6], [3, 0, 7, 8, 2, 1, 5, 6]];
// Die O4-Versionen (3, 5) fahren in der Box der analogen Version (2, 4) mit, nur die Drohne selbst ist eine andere
const GLEICH = { 3: 2, 5: 4 };
const schrauben = [['m3x30', 'M3 × 30'], ['m3x20', 'M3 × 20'], ['m4x20', 'M4 × 20'], ['m4x30', 'M4 × 30'], ['m3x35', 'M3 × 35'], ['m4x35', 'M4 × 35'], ['m3x40', 'M3 × 40'], ['m4x40', 'M4 × 40']];
const mk = d => fs.mkdirSync(d, { recursive: true });

// Klarer Kunststoff an der Drohne: Farbe im Modell und wie dicht er wirkt
const KLAR = { '233,241,245': .42, '233,241,246': .8, '238,243,247': .5, '118,124,130': .8 };
// Der Rahmen der O4-Version ist rauchgrau, im Modell haben alle Rahmen dieselbe Farbe
const O4 = c => c.toLowerCase() === '#7cc0ee' ? '#767c82' : c;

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

// ---------- Bausteine: GLB in Millimetern, Z oben, ein benanntes Netz je Stueck ----------
// wahl(schwerpunkt) sucht Dreiecke aus, anker wird abgezogen
// dunkel(schwerpunkt) markiert Dreiecke schwarz, die Vorschau dunkelt sie ab
function stueck(b, name, { welt = true, wahl, dunkel, anker = [0, 0, 0] } = {}) {
  const M = welt ? b.M : [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], neu = new Map(), P = [], N = [], g = new Map(), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  const ort = i => [0, 1, 2].map(k => M[k] * b.P[i * 3] + M[4 + k] * b.P[i * 3 + 1] + M[8 + k] * b.P[i * 3 + 2] + M[12 + k]);
  const ecke = i => { if (!neu.has(i)) { const v = ort(i).map((x, k) => Math.fround(x - anker[k])), n = [0, 1, 2].map(k => M[k] * b.N[i * 3] + M[4 + k] * b.N[i * 3 + 1] + M[8 + k] * b.N[i * 3 + 2]), l = Math.hypot(...n) || 1; neu.set(i, P.length / 3); P.push(...v); N.push(...n.map(x => Math.round(x / l * 127)), 0); v.forEach((x, k) => { lo[k] = Math.min(lo[k], x); hi[k] = Math.max(hi[k], x); }); } return neu.get(i); };
  b.col.forEach((c, t) => { const e = [0, 1, 2].map(k => b.I[t * 3 + k]); if (wahl && !wahl(e.map(ort).reduce((a, v) => a.map((x, k) => x + v[k] / 3), [0, 0, 0]))) return; const k = dunkel && dunkel(e.map(ort).reduce((a, v) => a.map((x, k) => x + v[k] / 3), [0, 0, 0])) ? '0,0,0' : c.join(); if (!g.has(k)) g.set(k, []); g.get(k).push(...e.map(ecke)); });
  if (!P.length) throw new Error('leeres Stueck ' + name);
  return { name, P: new Float32Array(P), N: new Int8Array(N), g, lo, hi };
}
function glb(stuecke) {
  const bins = [], views = [], acc = [], mats = [], meshes = []; let off = 0;
  const add = (a, o, target, stride) => { const x = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = Buffer.alloc((4 - x.length % 4) % 4); views.push({ buffer: 0, byteOffset: off, byteLength: x.length, target, ...(stride ? { byteStride: stride } : {}) }); off += x.length + pad.length; bins.push(x, pad); acc.push({ bufferView: views.length - 1, ...o }); return acc.length - 1; };
  const lin = x => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
  for (const s of stuecke) {
    const nv = s.P.length / 3, attributes = { POSITION: add(s.P, { componentType: 5126, count: nv, type: 'VEC3', min: s.lo, max: s.hi }, 34962), NORMAL: add(s.N, { componentType: 5120, normalized: true, count: nv, type: 'VEC3' }, 34962, 4) }, primitives = [];
    for (const [k, l] of s.g) { mats.push({ pbrMetallicRoughness: { baseColorFactor: [...k.split(',').map(x => lin(+x)), KLAR[k] || 1], metallicFactor: 0, roughnessFactor: 0.6 }, ...(KLAR[k] ? { alphaMode: 'BLEND' } : {}) }); primitives.push({ attributes, indices: add(nv < 65536 ? new Uint16Array(l) : new Uint32Array(l), { componentType: nv < 65536 ? 5123 : 5125, count: l.length, type: 'SCALAR' }, 34963), material: mats.length - 1 }); }
    meshes.push({ name: s.name, primitives });
  }
  let js = Buffer.from(JSON.stringify({ asset: { version: '2.0' }, extensionsUsed: ['KHR_mesh_quantization'], extensionsRequired: ['KHR_mesh_quantization'], scene: 0, scenes: [{ nodes: meshes.map((_, i) => i) }], nodes: meshes.map((m, i) => ({ name: m.name, mesh: i })), meshes, materials: mats, accessors: acc, bufferViews: views, buffers: [{ byteLength: off }] })); js = Buffer.concat([js, Buffer.alloc((4 - js.length % 4) % 4, 32)]);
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
  const sc = Math.min(W2 / (x1 - x0), H2 / (y1 - y0)) * 0.92, mx = (x0 + x1) / 2, my = (y0 + y1) / 2, Z = new Float32Array(W2 * H2).fill(-1e9), C = new Float32Array(W2 * H2 * 3), D = new Float32Array(W2 * H2);
  const nm = a => { const l = Math.hypot(...a); return a.map(x => x / l); }, L1 = nm(F.map((f, k) => f * 0.75 + U[k] * 0.9 - R[k] * 0.5)), L2 = nm(F.map((f, k) => f * 0.6 + R[k] * 1));
  // Erst alles Dichte, dann der klare Kunststoff von hinten nach vorn
  const dicht = t => KLAR[t.c.join()] || 1, tief = i => pr[i][0][2] + pr[i][1][2] + pr[i][2][2], vorn = t => dot([0, 1, 2].map(k => t.n[0][k] + t.n[1][k] + t.n[2][k]), F) > 0;
  const folge = [...ts.keys()].filter(i => dicht(ts[i]) === 1).concat([...ts.keys()].filter(i => dicht(ts[i]) < 1 && vorn(ts[i])).sort((a, b) => tief(a) - tief(b)));
  folge.forEach(i => { const t = ts[i], al = dicht(t);
    const q = pr[i].map(p => [(p[0] - mx) * sc + W2 / 2, H2 / 2 - (p[1] - my) * sc, p[2]]), [a, b, c] = q, A = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (Math.abs(A) < 1e-9) return;
    const s = t.n.map(n => { const l = Math.hypot(...n) || 1, m = n.map(x => x / l), sp = Math.max(0, dot(m, nm(L1.map((x, k) => x + F[k])))) ** 40; return [0.5 + 0.46 * Math.max(0, dot(m, L1)) + 0.26 * Math.max(0, dot(m, L2)), sp * 0.16]; });
    for (let y = Math.max(0, Math.ceil(Math.min(a[1], b[1], c[1]) - .5)); y <= Math.min(H2 - 1, Math.max(a[1], b[1], c[1])); y++) for (let x = Math.max(0, Math.ceil(Math.min(a[0], b[0], c[0]) - .5)); x <= Math.min(W2 - 1, Math.max(a[0], b[0], c[0])); x++) {
      const px = x + .5, py = y + .5, u = ((px - a[0]) * (c[1] - a[1]) - (py - a[1]) * (c[0] - a[0])) / A, v = ((b[0] - a[0]) * (py - a[1]) - (b[1] - a[1]) * (px - a[0])) / A, o = 1 - u - v; if (u < -1e-6 || v < -1e-6 || o < -1e-6) continue;
      const z = o * a[2] + u * b[2] + v * c[2], k = y * W2 + x; if (z <= Z[k]) continue; if (al === 1) Z[k] = z; D[k] += al * (1 - D[k]); const d = o * s[0][0] + u * s[1][0] + v * s[2][0], g = o * s[0][1] + u * s[1][1] + v * s[2][1]; for (let e = 0; e < 3; e++) C[k * 3 + e] = C[k * 3 + e] * (1 - al) + al * Math.min(255, t.c[e] * d + 255 * g);
    }
  });
  const px = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let n = 0; const s = [0, 0, 0]; for (let j = 0; j < ss; j++) for (let i = 0; i < ss; i++) { const k = (y * ss + j) * W2 + x * ss + i; if (D[k]) { n += D[k]; for (let e = 0; e < 3; e++) s[e] += C[k * 3 + e]; } } const o = (y * w + x) * 4; if (n) { for (let e = 0; e < 3; e++) px[o + e] = s[e] / n; px[o + 3] = Math.round(255 * n / (ss * ss)); } }
  return png(w, h, px);
}

// ---------- Unterteil und Deckel in Koerper und aufgesetzte Bloecke trennen ----------
// Alles ab "Scharnier:" sind reine Aufsaetze auf die flache Wand, sie schneiden nirgends in den Koerper
function trennen(dir) {
  const lies = f => fs.readFileSync(path.join(dir, f), 'utf8').replace(/\r\n/g, '\n'), W = { unterteil: ['  // Scharnier: zwei Augen', '  // Liegende Bohrungen', '  let zv = m.drehpunkt_z\n'], deckel: ['  // Scharnier: ein Auge', '  // Liegende Bohrung mit', ''] };
  let m = lies('main.asm.txt');
  for (const n in W) {
    const t = lies(n + '.part.txt'), [a, b, dazu] = W[n], auf = t.indexOf(a), ende = t.indexOf('  frame null'), kopf = t.indexOf('  // Grundkörper'), form = t.indexOf(b); if ([auf, ende, kopf, form].some(x => x < 0)) throw new Error('Trennstelle fehlt: ' + n);
    fs.writeFileSync(path.join(dir, n + '.part.txt'), t.slice(0, auf) + dazu + t.slice(ende));
    fs.writeFileSync(path.join(dir, n + '_bloecke.part.txt'), t.slice(0, kopf).replace(/part "(\w+)"/, 'part "$1 Blöcke"') + t.slice(form, ende) + '  frame null = place(origin: [0, 0, 0], z: [0, 0, 1])\n}\n');
    const z = m.match(new RegExp('  use ' + n + ' = .*\n'))[0];
    m = m.replace(z, () => z + z.replace('use ' + n, 'use ' + n + '_bloecke').replace(n + '.part', n + '_bloecke.part')).replace('  joint riegel =', () => '  joint ' + n + '_naht = fixed(' + n + '.null, ' + n + '_bloecke.null, same_way: true)\n  joint riegel =');
  }
  fs.writeFileSync(path.join(dir, 'main.asm.txt'), m);
}

// ---------- Varianten bauen ----------
const jobs = [];
for (let d = 0; d < drohnen.length; d++) for (let l = 0; l < lader.length; l++) { const a0 = passt[d][0]; if (d in GLEICH) { jobs.push({ d, l, a: a0, s: 0 }, { d, l, a: a0, s: 0, pose: 'scharnier=105deg,riegel=90deg' }); continue; } for (let s = 0; s < schrauben.length; s++) jobs.push({ d, l, a: a0, s }); for (const a of passt[d].slice(1)) jobs.push({ d, l, a, s: 0 }); jobs.push({ d, l, a: a0, s: 0, pose: 'scharnier=105deg,riegel=90deg' }); }
// Air65 im Einsatz der Boxen von Air75 und Meteor75, dazu alle Akkus des Air65 in deren Deckel. Jede Box hat ihren Einsatz: Koerper im Modell, Datei, aufrecht gedruckt
const einsaetze = { 1: ['whoopeinsatz', 'einsatz/air65.glb', false], 2: ['meteoreinsatz', 'einsatz/air65-meteor75pro2.glb', true] };
for (let l = 0; l < lader.length; l++) for (const a of passt[0]) for (const d in einsaetze) jobs.push({ d: +d, l, a, s: 0, einsatz: 1 });
// Zwei Etagen im Akkuhalter: jede Box bekommt einen zweiten, tieferen Deckel. Schrauben und Halter braucht es nur je Deckelhoehe, Akku und Fachzahl einmal, der Rest wird nachgerechnet
for (let d = 0; d < drohnen.length; d++) if (!(d in GLEICH)) for (let l = 0; l < lader.length; l++) jobs.push({ d, l, a: passt[d][0], s: 0, e: 2 });
for (const d of [0, 1]) for (let s = 1; s < schrauben.length; s++) jobs.push({ d, l: 0, a: passt[d][0], s, e: 2 });
for (const l of [0, 2]) for (const a of [2, 3, 8]) jobs.push({ d: 1, l, a, s: 0, e: 2 });
for (const j of jobs) j.id = '' + j.d + j.l + j.a + j.s + (j.pose ? 'offen' : '') + (j.einsatz ? 'einsatz' : '') + (j.e ? 'etagen' : '');
// --ohne-bau nimmt alle vorhandenen Bauten, --nur-neue baut nur, was noch fehlt. Beides nur, wenn sich am Modell nichts daran geaendert hat
const fertig = process.argv.includes('--ohne-bau'), nurNeue = process.argv.includes('--nur-neue');
const build = j => new Promise((ok, no) => {
  if (fertig || nurNeue && fs.existsSync(path.join(W, j.id + '.json'))) return ok(path.join(W, j.id + '.json'));
  const dir = path.join(W, j.id, 'project'), f = path.join(W, j.id + '.json'); mk(dir);
  for (const x of fs.readdirSync(src)) if (/\.(part|asm)\.txt$|^design\.json$|^manifest\.txt$/.test(x)) fs.copyFileSync(path.join(src, x), path.join(dir, x));
  const m = path.join(dir, 'main.asm.txt'); let t = fs.readFileSync(m, 'utf8');
  for (const [n, v] of [['whoop_typ', j.d], ['lader_typ', j.l], ['akku_typ', j.a], ['schraube_typ', j.s], ['mit_einsatz', j.einsatz || 0], ['etagen', j.e || 1]]) { const re = new RegExp('(param ' + n + ': count = )\\d+'); if (!re.test(t)) throw new Error(n); t = t.replace(re, '$1' + v); }
  fs.writeFileSync(m, t); trennen(dir); if (fs.existsSync(f)) fs.unlinkSync(f);
  const c = spawn(process.execPath, [path.join(S, 'cad.cjs'), path.join(S, 'cad-e15f'), dir, '--built', f, ...(j.pose ? ['--pose', j.pose] : [])]); let o = ''; c.stdout.on('data', x => o += x); c.stderr.on('data', x => o += x);
  c.on('close', () => { const e = o.split(/\r?\n/).filter(l => /^ERROR|Fault found/.test(l)); if (!fs.existsSync(f) || e.length) return no(new Error(j.id + ' ' + (e[0] || o.slice(-400)))); ok(f); });
});
// Das untere Fach mit eigenem Fachdeckel gibt es nur, wo Platz ist, sonst liegt dieser Deckel als Ersatz neben der Box. Gleiche Tabelle wie fach2 in masse.part.txt
const fach2 = j => j.d === 0 && j.l > 0 || (j.d === 1 || j.d >= 4) && j.l === 3 || j.l === AKKUFACH;
const teile = ['unterteil', 'unterteil_bloecke', 'deckel', 'deckel_bloecke', 'verschluss', 'akkueinsatz', 'fachdeckel'], schr = ['schraube_links', 'schraube_rechts', 'schraube_vorn'], geraete = ['whoop', 'ladegeraet', 'akkus'];
const daten = { hinweis: 'Alle Maße in mm. GLB in Millimetern, Z oben, Lage der geschlossenen Box. Aufbau siehe PARAMETER.md', drohnen: [], ladegeraete: [], akkus: [], schrauben: [], boxen: [], druck: {} }, fehler = [], bekannt = new Map(), saetze = schrauben.map(() => new Map());
const put = (rel, b) => { const f = path.join(OUT, rel); mk(path.dirname(f)); fs.writeFileSync(f, b); return rel; }, r3 = v => v.map(x => +x.toFixed(4));
const groesse = s => s.hi.map((h, k) => h - s.lo[k]);
// Gleiches Stueck aus einer anderen Box: Groesse muss stimmen, sonst passt es dort nicht. Bis 0,1 mm Unterschied kommt von der Aufteilung der Rundungen in Dreiecke
function einmal(m, s) { const a = m.get(s.name); if (!a) { m.set(s.name, s); return true; } const g = groesse(s), h = groesse(a); if (g.some((x, k) => Math.abs(x - h[k]) > .1 || Math.abs(s.lo[k] - a.lo[k]) > .1)) throw new Error('Stueck nicht ueberall gleich: ' + s.name + ' ' + r3(g) + ' / ' + r3(h)); return false; }
// Stueck mit der unteren Ecke im Nullpunkt, dazu sein Platz in dieser Box
function versetzt(rel, b, welt = true) { const roh = stueck(b, 'netz', { welt }), s = stueck(b, 'netz', { welt, anker: roh.lo }); s.name = rel; if (einmal(bekannt, s)) { const name = rel.split('/').pop(); put(rel, glb([{ ...s, name }])); } return r3(roh.lo); }
// Der Halter haengt an seiner Oberseite: die ist bei jedem Akku gleich hoch, die Kuppen reichen je nach Akkudicke verschieden tief
function halterplatz(rel, b) { const g = box(tris(body(b, 'akkueinsatz'), true)), [x, y] = versetzt(rel, body(b, 'akkueinsatz')); return r3([x, y, g.hi[2]]); }
function geraet(ordner, id, name, extra, ts, az, el) { return { id, name, ...extra, masse_modell: box(ts).size, ...(az === undefined ? {} : { bild: put(`${ordner}/${id}.png`, render(ts, az, el)) }) }; }
const dicke = a => a.masse_modell[2].toFixed(1).replace('.', '-');
// Faecher im Halter: mindestens 6, mehr wo die Box breit genug ist (plaetze in masse.part.txt). Zahl aus der Breite des Halters: 12,5 mm je Fach, dazu Rippe und zwei Schwalbenschwaenze. Ein Fach bleibt frei
const faecher = b => { const g = box(tris(body(b, 'akkueinsatz'), true)).size[0], n = Math.round((g - 4) / 12.5); if (Math.abs(g - 4 - n * 12.5) > .1) throw new Error('Halter unerwartet breit: ' + g); return n; };
const halterdatei = (a, n) => `halter/akku-${dicke(a)}mm${n > 6 ? '-' + n : ''}.glb`, akkudatei = (id, n) => `akkus/${id}${n > 6 ? '-' + (n - 1) : ''}.glb`;
// Halter fuer zwei Etagen: haengt auch an der Hoehe des Akkus
const doppelhalter = (a, n) => `halter/doppelt-${[a.masse_modell[2], a.masse_modell[0]].map(x => String(x).replace('.', '-')).join('x')}mm${n > 6 ? '-' + n : ''}.glb`;
// Zweite Etage: tieferer Deckel dieser Box, dazu Scharnierbloecke fuer seine Hoehe. Die Webseite rechnet: Deckel um mehr hoeher, vordere Akkus eine etage tiefer als die hinteren
function auswertenEtagen(j, b) {
  const [D, L, A] = [drohnen[j.d][0], lader[j.l][0], akkus[j.a][0]], e = daten.boxen.find(x => x.id === `${D}-${L}`), AK = daten.akkus[j.a], d = stueck(body(b, 'deckel'), 'deckel'), hoch = +d.hi[2].toFixed(1), mehr = +(hoch - e.hoch).toFixed(1);
  const gleich = (a, b, was) => { if (Math.abs(a - b) > .06) throw new Error(`${was}: ${a} statt ${b}`); };
  if (faecher(b) !== e.plaetze) throw new Error('andere Fachzahl');
  if (!e.etagen) { d.name = `boxen/${e.id}/deckel-doppelt.glb`; e.etagen = { deckel: put(d.name, glb([{ ...d, name: 'deckel-doppelt' }])), hoch, mehr }; for (const z in GLEICH) if (GLEICH[z] === j.d) daten.boxen.find(x => x.id === `${drohnen[z][0]}-${L}`).etagen = e.etagen; }
  gleich(hoch, e.etagen.hoch, 'Deckelhoehe');
  const datei = doppelhalter(AK, e.plaetze), ort = halterplatz(datei, b), k = box(tris(body(b, 'akkus'), true)), alt = e.platz.akkus[A];
  gleich(ort[0], e.platz.akkueinsatz[0], 'Halter x'); gleich(ort[1], e.platz.akkueinsatz[1], 'Halter y'); gleich(ort[2], e.platz.akkueinsatz[2] + mehr, 'Halter oben');
  if (alt) { gleich(k.lo[0], alt[0], 'Akkus x'); gleich(k.lo[1], alt[1], 'Akkus y'); gleich(k.lo[2], alt[2] + mehr - AK.etage, 'Akkus unten'); } gleich(k.size[0], (e.plaetze - 1) * 12.5 + AK.masse_modell[2], 'Akkus breit');
  if (j.a === passt[j.d][0]) {
    gleich(box(['unterteil', 'unterteil_bloecke', 'deckel', 'deckel_bloecke', 'verschluss', 'akkueinsatz', 'fachdeckel', 'schraube_links', 'schraube_rechts', 'schraube_vorn'].flatMap(n => tris(body(b, n), true))).size[2], e.aussen[schrauben[j.s][0]][2] + mehr, 'Aussenhoehe');
    const [sm, y] = e.anker, h = { anker: [sm, y, 0], wahl: c => c[1] > 0 && c[0] < 0 }, vo = { anker: [0, -y, 0], wahl: c => c[1] < 0 }, O = body(b, 'deckel_bloecke');
    for (const s of [stueck(O, 'deckel-hinten-' + hoch, h), stueck(O, 'deckel-vorn', vo), stueck(body(b, 'verschluss'), 'verschluss', vo)]) einmal(saetze[j.s], s);
  }
}
function auswerten(j, f) {
  const b = JSON.parse(fs.readFileSync(f));
  if (j.d in GLEICH) for (const x of [...b.bodies, ...Object.values(b.shapes).flatMap(s => s.faces)]) if (x.color) x.color = O4(x.color);
  const D = drohnen[j.d][0], L = lader[j.l][0], A = akkus[j.a][0], v = `${D}-${L}`, alles = (...l) => l.flat().flatMap(n => tris(body(b, n), true)), a0 = j.a === passt[j.d][0], alleTeile = fach2(j) ? [...teile, 'fachdeckel_unten'] : teile;
  if (j.e) return auswertenEtagen(j, b);
  if (j.einsatz) {
    const e = daten.boxen.find(x => x.id === v), halter = halterplatz(halterdatei(daten.akkus[j.a], faecher(b)), b); if (halter.some((x, k) => Math.abs(x - e.platz.akkueinsatz[k]) > .001)) throw new Error('Halter sitzt anders');
const [teil, datei, aufrecht] = einsaetze[j.d], q = b.bodies.find(x => x.id.split('#')[1] === teil);
    e.einsatz = { teil: datei, platz: versetzt(datei, body(b, teil)), drohne: versetzt(`drohnen/${drohnen[0][0]}.glb`, body(b, 'whoop')), ...(aufrecht ? { aufrecht } : {}) };
    e.platz.akkus[A] = versetzt(akkudatei(A, faecher(b)), body(b, 'akkus')); daten.druck.whoopeinsatz = q.print || {};
    // Boxen, die sich zwei Drohnen teilen, haben denselben Einsatz
    for (const z in GLEICH) if (GLEICH[z] === j.d) { const o = daten.boxen.find(x => x.id === `${drohnen[z][0]}-${L}`); o.einsatz = e.einsatz; o.platz.akkus[A] = e.platz.akkus[A]; }
    return;
  }
  if (j.pose) { put(`boxen/${v}/offen.png`, render(alles(alleTeile, geraete, schr), 28, 38, 1200, 900)); return; }
  if (j.d in GLEICH) {
    const g = daten.boxen.find(x => x.id === `${drohnen[GLEICH[j.d]][0]}-${L}`), e = structuredClone(g); Object.assign(e, { id: v, drohne: D, whoop_typ: j.d, bild_offen: `boxen/${v}/offen.png` });
    if (!j.l) daten.drohnen[j.d] = geraet('drohnen', D, drohnen[j.d][1], { whoop_typ: j.d }, tris(body(b, 'whoop'), false), 150, 38);
    e.platz.whoop = versetzt(`drohnen/${D}.glb`, body(b, 'whoop')); daten.boxen.push(e); return;
  }
  if (a0 && !j.s && !j.l) daten.drohnen[j.d] = geraet('drohnen', D, drohnen[j.d][1], { whoop_typ: j.d }, tris(body(b, 'whoop'), false), 150, 38);
  if (a0 && !j.s && !j.d) daten.ladegeraete[j.l] = geraet('ladegeraete', L, lader[j.l][1], { lader_typ: j.l }, tris(body(b, 'ladegeraet'), false), 35, 42);
  if (!j.l && !j.s && !daten.akkus[j.a]) { const all = tris(body(b, 'akkus'), false), x0 = box(all).lo[0]; const ts = all.filter(t => t.v.every(p => p[0] < x0 + 9)).map(t => ({ c: t.c, v: t.v.map(([x, y, z]) => [z, y, -x]), n: t.n.map(([x, y, z]) => [z, y, -x]) })); daten.akkus[j.a] = geraet('akkus', A, akkus[j.a][1], { akku_typ: j.a, kapazitaet: +akkus[j.a][1].match(/(\d+) mAh/)[1], reihe: akkus[j.a][1].replace(/ \d+ mAh/, ''), herkunft: j.a === 2 ? 'gemessen' : 'hochgerechnet' }, ts); }
  let e = daten.boxen.find(x => x.id === v); const W0 = box(tris(body(b, 'whoop'), true)), px = (W0.lo[0] + W0.hi[0]) / 2, py = W0.lo[1];
  // Der Pfeil liegt vor der Drohne, 0,8 mm tief
  const u = stueck(body(b, 'unterteil'), 'unterteil', { dunkel: ([x, y, z]) => z < -.05 && z > -.95 && Math.abs(x - px) < 6 && y < py + 9 && y > py - 4 }), d = stueck(body(b, 'deckel'), 'deckel');
  if (!e) {
    // Anker: Mitte des linken Scharniers und hintere Wand. Rand steht 1,5 mm vor, das Fenster beginnt 15 mm neben der Ecke und ist 35,3 mm breit
    e = { id: v, drohne: D, ladegeraet: L, whoop_typ: j.d, lader_typ: j.l, anker: r3([-(u.hi[0] - 1.5) + 15 + 17.65, u.hi[1] - 1.5]), tief: +(-u.lo[2]).toFixed(1), hoch: +d.hi[2].toFixed(1), plaetze: faecher(b), aussen: {}, teile: {}, platz: { akkus: {} }, bild_offen: `boxen/${v}/offen.png`, bild_zu: `boxen/${v}/zu.png` }; daten.boxen.push(e);
    put(e.bild_zu, render(alles(teile, schr), 35, 30, 1200, 900));
  }
  // Koerper und Fachdeckel haengen nur an der Box
  for (const s of [u, d, ...['fachdeckel', 'fachdeckel_unten'].filter(n => alleTeile.includes(n)).map(n => stueck(body(b, n), n))]) { const n = s.name; s.name = `boxen/${v}/${n}.glb`; if (einmal(bekannt, s)) e.teile[n] = put(s.name, glb([{ ...s, name: n }])); }
  const AK = daten.akkus[j.a];
  e.platz.whoop = versetzt(`drohnen/${D}.glb`, body(b, 'whoop')); if (j.l !== AKKUFACH) e.platz.ladegeraet = versetzt(`ladegeraete/${L}.glb`, body(b, 'ladegeraet'));
  // Mitte und Boden des Akkufachs, dazu die linke Innenwand. Die Akkus darin setzt die Webseite aus dem Netz des gewaehlten Akkus zusammen
  else if (!e.vorrat) { const g = box(tris(body(b, 'ladegeraet'), true)); e.vorrat = { anzahl: VORRAT, ort: r3([(g.lo[0] + g.hi[0]) / 2, (g.lo[1] + g.hi[1]) / 2, g.lo[2]]), wand: +(u.lo[0] + 6.3).toFixed(2) }; }
  e.platz.akkus[A] = versetzt(akkudatei(A, faecher(b)), body(b, 'akkus')); const hp = halterplatz(halterdatei(AK, e.plaetze), b); if (e.platz.akkueinsatz && hp.some((x, k) => Math.abs(x - e.platz.akkueinsatz[k]) > .001)) throw new Error('Halter sitzt anders ' + hp); e.platz.akkueinsatz = hp;
  // Der Schraubensatz: linkes Scharnier zum Anker, Verschluss zur vorderen Wand. Das rechte Scharnier spiegelt die Webseite
  if (a0) {
    e.aussen[schrauben[j.s][0]] = box(alles(teile, schr)).size;
    const [sm, y] = e.anker, h = { anker: [sm, y, 0], wahl: c => c[1] > 0 && c[0] < 0 }, vo = { anker: [0, -y, 0], wahl: c => c[1] < 0 }, U = body(b, 'unterteil_bloecke'), O = body(b, 'deckel_bloecke');
    for (const s of [stueck(U, 'unterteil-hinten-' + e.tief, h), stueck(U, 'unterteil-vorn-' + e.tief, vo), stueck(O, 'deckel-hinten-' + e.hoch, h), stueck(O, 'deckel-vorn', vo), stueck(body(b, 'verschluss'), 'verschluss', vo), stueck(body(b, 'schraube_links'), 'schraube-hinten', h), stueck(body(b, 'schraube_vorn'), 'schraube-vorn', vo)]) einmal(saetze[j.s], s);
    const achse = n => b.joints.find(x => x.name === n).axis, [sp, sr] = achse('scharnier'), [rp, rr] = achse('riegel');
    daten.schrauben[j.s] = { id: schrauben[j.s][0], name: schrauben[j.s][1], datei: `schrauben/${schrauben[j.s][0]}.glb`, scharnier: [r3([sp[0], sp[1] - y, sp[2]]), sr], riegel: [r3([rp[0], rp[1] + y, rp[2]]), rr] };
  }
  for (const n of ['unterteil', 'deckel', 'verschluss', 'akkueinsatz', 'fachdeckel', 'fachdeckel_unten']) daten.druck[n] = b.bodies.find(x => x.id.split('#')[1] === n).print || {};
}
(async () => {
  mk(OUT); const res = new Map(); let i = 0;
  await Promise.all([0, 1, 2, 3, 4].map(async () => { while (i < jobs.length) { const j = jobs[i++]; try { res.set(j, await build(j)); } catch (e) { fehler.push(e.message); } } }));
  for (const j of jobs) if (res.has(j)) try { auswerten(j, res.get(j)); } catch (e) { fehler.push(j.id + ' ' + e.stack.split('\n').slice(0, 3).join(' | ')); }
  schrauben.forEach(([id], k) => put(`schrauben/${id}.glb`, glb([...saetze[k].values()])));
  // Akkus stehen 0,1 mm auseinander. Halter fuer zwei Etagen gibt es mit sechs und mit sieben Faechern (-7)
  for (const a of daten.akkus) { a.etage = +(a.masse_modell[0] + .1).toFixed(1); a.doppelhalter = doppelhalter(a, 6); for (const n of [6, 7]) if (!fs.existsSync(path.join(OUT, doppelhalter(a, n)))) fehler.push('fehlt: ' + doppelhalter(a, n)); }
  daten.drohnen.sort((a, b) => REIHE.indexOf(a.id) - REIHE.indexOf(b.id));
  fs.writeFileSync(path.join(OUT, 'daten.json'), JSON.stringify(daten, null, 1));
  let gr = 0, nr = 0; const lauf = d => { for (const x of fs.readdirSync(d, { withFileTypes: true })) x.isDirectory() ? lauf(path.join(d, x.name)) : (nr++, gr += fs.statSync(path.join(d, x.name)).size); }; lauf(OUT);
  console.log('gebaut', res.size, 'von', jobs.length, 'Dateien', nr, (gr / 1e6).toFixed(1) + ' MB'); console.log(fehler.join('\n') || 'keine Fehler');
  for (const e of daten.boxen) console.log(e.id, JSON.stringify(e.aussen), 'tief', e.tief, 'hoch', e.hoch, 'Anker', e.anker.join());
})();
