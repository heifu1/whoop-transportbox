// Bausteine der Box: Netze aus GLB lesen, zusammensetzen und als STL schreiben.
// Jeder Boxkoerper liegt nur einmal vor. Scharnier und Verschluss kommen je Schraube aus einem eigenen Satz und stecken 1 mm tief in der Wand.
(function () {
  'use strict';
  // Netz: { P: Orte, N: Normalen -127..127, teile: [{ I: Ecken, farbe }], min, max }
  function lies(ab) {
    const dv = new DataView(ab), jl = dv.getUint32(12, true), j = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 20, jl))), start = 28 + jl;
    const feld = a => { const z = j.accessors[a], v = j.bufferViews[z.bufferView], T = { 5120: Int8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }[z.componentType]; return new T(ab.slice(start + v.byteOffset, start + v.byteOffset + v.byteLength)); };
    return new Map(j.meshes.map(m => {
      const a = m.primitives[0].attributes, pos = j.accessors[a.POSITION], n4 = feld(a.NORMAL), P = feld(a.POSITION), N = new Int8Array(P.length);
      for (let i = 0; i < P.length; i++) N[i] = n4[(i / 3 | 0) * 4 + i % 3];
      return [m.name, { P, N, min: pos.min, max: pos.max, teile: m.primitives.map(p => ({ I: feld(p.indices), farbe: j.materials[p.material].pbrMetallicRoughness.baseColorFactor.slice(0, 3), deckung: j.materials[p.material].pbrMetallicRoughness.baseColorFactor[3] })) }];
    }));
  }
  const akten = new Map();
  function lade(datei) {
    if (!akten.has(datei)) { const p = fetch(datei).then(r => { if (!r.ok) throw new Error(datei + ' ' + r.status); return r.arrayBuffer(); }).then(lies); p.catch(() => akten.delete(datei)); akten.set(datei, p); }
    return akten.get(datei);
  }
  // stuecke: [[Netz, [x, y, z], an x = 0 gespiegelt?], ...]
  function setze(stuecke) {
    const anz = stuecke.reduce((a, [n]) => a + n.P.length, 0), P = new Float32Array(anz), N = new Int8Array(anz), teile = [], min = [1e9, 1e9, 1e9], max = [-1e9, -1e9, -1e9]; let ab = 0;
    for (const [netz, ort = [0, 0, 0], spiegel] of stuecke) {
      for (let i = 0; i < netz.P.length; i++) { const k = i % 3, f = spiegel && !k ? -1 : 1, x = P[ab + i] = f * (netz.P[i] + ort[k]); N[ab + i] = f * netz.N[i]; if (P[ab + i] < min[k]) min[k] = P[ab + i]; if (P[ab + i] > max[k]) max[k] = P[ab + i]; }
      for (const t of netz.teile) { const I = Uint32Array.from(t.I, i => i + ab / 3); if (spiegel) for (let i = 0; i < I.length; i += 3) { const x = I[i]; I[i] = I[i + 1]; I[i + 1] = x; } teile.push({ I, farbe: t.farbe, deckung: t.deckung }); }
      ab += netz.P.length;
    }
    return { P, N, teile, min, max };
  }
  // Drucklage: welche Seite auf dem Bett liegt
  const LAGE = { deckel: ([x, y, z]) => [x, -y, -z], fachdeckel: ([x, y, z]) => [x, -y, -z], /* fachdeckel_unten liegt schon richtig */ akkueinsatz: ([x, y, z]) => [x, -z, y], verschluss: ([x, y, z]) => [y, z, x] };
  // Binaere STL, mittig ueber dem Nullpunkt und mit der Unterseite auf z = 0
  function stl(netz, art) {
    const lage = LAGE[art] || (v => v), n = netz.teile.reduce((a, t) => a + t.I.length / 3, 0), dv = new DataView(new ArrayBuffer(84 + n * 50));
    const a = lage(netz.min), b = lage(netz.max), weg = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.min(a[2], b[2])]; dv.setUint32(80, n, true); let o = 84;
    for (const t of netz.teile) for (let i = 0; i < t.I.length; i += 3) {
      const [p, q, r] = [0, 1, 2].map(k => { const e = t.I[i + k] * 3; return lage([netz.P[e], netz.P[e + 1], netz.P[e + 2]]).map((x, m) => Math.fround(x - weg[m])); });
      const u = q.map((x, k) => x - p[k]), v = r.map((x, k) => x - p[k]), f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...f) || 1;
      for (const x of [...f.map(x => x / l), ...p, ...q, ...r]) { dv.setFloat32(o, x, true); o += 4; } o += 2;
    }
    return new Uint8Array(dv.buffer);
  }

  // Alle Netze einer Box in geschlossener Lage: { unterteil, deckel, ..., schraube }
  async function box(basis, b, s, akku, halter) {
    const holen = async (datei, name) => { const m = await lade(basis + datei); return name ? m.get(name) : m.values().next().value; };
    const [satz, whoop, lader, zellen, einsatz, ...k] = await Promise.all([lade(basis + s.datei), holen(`drohnen/${b.drohne}.glb`), holen(`ladegeraete/${b.ladegeraet}.glb`), holen(`akkus/${akku}.glb`), holen(halter), ...['unterteil', 'deckel', 'fachdeckel', 'fachdeckel_unten'].filter(n => b.teile[n]).map(n => holen(b.teile[n]))]);
    const [x, y] = b.anker, hinten = [x, y, 0], vorn = [0, -y, 0], paar = n => [[satz.get(n), hinten], [satz.get(n), hinten, true]];
    return {
      unterteil: setze([[k[0]], ...paar('unterteil-hinten-' + b.tief), [satz.get('unterteil-vorn-' + b.tief), vorn]]),
      deckel: setze([[k[1]], ...paar('deckel-hinten-' + b.hoch), [satz.get('deckel-vorn'), vorn]]),
      verschluss: setze([[satz.get('verschluss'), vorn]]), akkueinsatz: setze([[einsatz, b.platz.akkueinsatz]]), fachdeckel: k[2], ...(k[3] ? { fachdeckel_unten: k[3] } : {}),
      whoop: setze([[whoop, b.platz.whoop]]), ladegeraet: setze([[lader, b.platz.ladegeraet]]), akkus: setze([[zellen, b.platz.akkus[akku]]]),
      schrauben: setze([...paar('schraube-hinten'), [satz.get('schraube-vorn'), vorn]]),
    };
  }
  const achsen = (b, s) => { const [, y] = b.anker, um = ([p, r], f) => [[p[0], p[1] + f, p[2]], r]; return { scharnier: um(s.scharnier, y), riegel: um(s.riegel, -y) }; };
  window.Bausteine = { lade, box, achsen, stl };
})();
