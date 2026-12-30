// Bausteine der Box: Netze aus GLB lesen, zusammensetzen und als STL schreiben.
// Jeder Boxkoerper liegt nur einmal vor. Scharnier und Verschluss kommen je Schraube aus einem eigenen Satz und stecken 1 mm tief in der Wand, bei 40-mm-Schrauben 1,6 mm.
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
  // Der erste Akku aus dem Netz mit fuenf oder sechs Akkus, sie stehen im Raster von 12,5 mm
  function einAkku(netz) {
    const neu = new Map(), P = [], N = [], max = [...netz.max]; max[0] = 0;
    const teile = netz.teile.map(t => { const I = []; for (let i = 0; i < t.I.length; i += 3) if (netz.P[t.I[i] * 3] < 10) for (let k = 0; k < 3; k++) { const v = t.I[i + k]; if (!neu.has(v)) { neu.set(v, P.length / 3); for (let a = 0; a < 3; a++) { P.push(netz.P[v * 3 + a]); N.push(netz.N[v * 3 + a]); } max[0] = Math.max(max[0], netz.P[v * 3]); } I.push(neu.get(v)); } return { ...t, I }; });
    return { P, N, teile, min: netz.min, max };
  }
  // Die Akkus im Akkufach stehen dicht nebeneinander, mit 0,2 mm Luft
  function vorrat(netz, { anzahl, ort }) {
    const a = einAkku(netz), d = a.max[0] + .2, l = a.max[1];
    return setze(Array.from({ length: anzahl }, (_, i) => [a, [ort[0] + (i - anzahl / 2) * d + .1, ort[1] - l / 2, ort[2]]]));
  }
  // Zwei Etagen im Akkuhalter: hinten im tieferen Deckel sind alle Faecher belegt, vorn bleibt eins frei. etagen: { mehr, etage }, siehe PARAMETER.md
  function zweiReihen(netz, [x, y, z], { mehr, etage }, plaetze) {
    return { akkus: setze([[netz, [x, y, z + mehr - etage]]]), akkus_hinten: setze([[netz, [x, y, z + mehr]], [einAkku(netz), [x + (plaetze - 1) * 12.5, y, z + mehr]]]) };
  }
  // Drucklage: welche Seite auf dem Bett liegt
  const LAGE = { deckel: ([x, y, z]) => [x, -y, -z], fachdeckel: ([x, y, z]) => [x, -y, -z], /* fachdeckel_unten liegt schon richtig */ whoopeinsatz: ([x, y, z]) => [x, -y, -z], akkueinsatz: ([x, y, z]) => [x, -z, y], verschluss: ([x, y, z]) => [y, z, x] };
  // Binaere STL, mittig ueber dem Nullpunkt und mit der Unterseite auf z = 0
  const bett = (netz, lage) => { const a = lage(netz.min), b = lage(netz.max); return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.min(a[2], b[2])]; };
  function stl(netz, art) {
    const lage = !netz.aufrecht && LAGE[art] || (v => v), n = netz.teile.reduce((a, t) => a + t.I.length / 3, 0), dv = new DataView(new ArrayBuffer(84 + n * 50));
    const weg = bett(netz, lage); dv.setUint32(80, n, true); let o = 84;
    for (const t of netz.teile) for (let i = 0; i < t.I.length; i += 3) {
      const [p, q, r] = [0, 1, 2].map(k => { const e = t.I[i + k] * 3; return lage([netz.P[e], netz.P[e + 1], netz.P[e + 2]]).map((x, m) => Math.fround(x - weg[m])); });
      const u = q.map((x, k) => x - p[k]), v = r.map((x, k) => x - p[k]), f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...f) || 1;
      for (const x of [...f.map(x => x / l), ...p, ...q, ...r]) { dv.setFloat32(o, x, true); o += 4; } o += 2;
    }
    return new Uint8Array(dv.buffer);
  }

  // 3MF mit einem Objekt aus mehreren Teilen, jedes mit eigener Spule. Das erste Teil bestimmt die Lage auf dem Bett.
  // teile: [[Name, Netz, Spule ab 1], ...]. Ergebnis: die Dateien fuer das ZIP, das eine 3MF ist.
  // Die Spulen liest Bambu Studio aus model_settings.config und PrusaSlicer aus Slic3r_PE_model.config
  function dreimf(teile, art, { walls, infill }) {
    const lage = LAGE[art] || (v => v), weg = bett(teile[0][1], lage), kopf = '<?xml version="1.0" encoding="UTF-8"?>\n', id = teile.length + 1, [haupt, , spule1] = teile[0]; let ab = 0;
    const netze = teile.map(([name, netz, spule], nr) => {
      const da = new Map(), V = [], D = [], ecke = e => {
        const k = lage([netz.P[e * 3], netz.P[e * 3 + 1], netz.P[e * 3 + 2]]).map((x, m) => (x - weg[m]).toFixed(5).replace(/^-(0\.0+)$/, '$1')).join();
        if (!da.has(k)) { const [x, y, z] = k.split(','); da.set(k, V.length); V.push(`<vertex x="${x}" y="${y}" z="${z}"/>`); } return da.get(k);
      };
      for (const t of netz.teile) for (let i = 0; i < t.I.length; i += 3) { const p = ecke(t.I[i]), q = ecke(t.I[i + 1]), r = ecke(t.I[i + 2]); if (p !== q && q !== r && r !== p) D.push(`<triangle v1="${p}" v2="${q}" v3="${r}"/>`); }
      const von = ab; ab += D.length;
      return {
        netz: `<object id="${nr + 1}" name="${name}" type="model"><mesh><vertices>${V.join('')}</vertices><triangles>${D.join('')}</triangles></mesh></object>`,
        bambu: `<part id="${nr + 1}" subtype="normal_part"><metadata key="name" value="${name}"/><metadata key="extruder" value="${spule}"/></part>`,
        prusa: `<volume firstid="${von}" lastid="${ab - 1}"><metadata type="volume" key="name" value="${name}"/><metadata type="volume" key="extruder" value="${spule}"/></volume>`,
      };
    }), alle = k => netze.map(n => n[k]).join('');
    const text = {
      '[Content_Types].xml': '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/><Default Extension="config" ContentType="application/xml"/></Types>',
      '_rels/.rels': '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="model" Target="/3D/3dmodel.model" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>',
      'Metadata/model_settings.config': `<config><object id="${id}"><metadata key="name" value="${haupt}"/><metadata key="extruder" value="${spule1}"/><metadata key="wall_loops" value="${walls}"/><metadata key="sparse_infill_density" value="${infill}%"/>${alle('bambu')}</object></config>`,
      'Metadata/Slic3r_PE_model.config': `<config><object id="${id}"><metadata type="object" key="name" value="${haupt}"/><metadata type="object" key="perimeters" value="${walls}"/><metadata type="object" key="fill_density" value="${infill}%"/>${alle('prusa')}</object></config>`,
      '3D/3dmodel.model': `<model unit="millimeter" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><resources>${alle('netz')}<object id="${id}" name="${haupt}" type="model"><components>${teile.map((_, i) => `<component objectid="${i + 1}"/>`).join('')}</components></object></resources><build><item objectid="${id}" transform="1 0 0 0 1 0 0 0 1 128 128 0"/></build></model>`,
    };
    return Object.entries(text).map(([n, t]) => [n, new TextEncoder().encode(kopf + t)]);
  }

  // Alle Netze einer Box in geschlossener Lage: { unterteil, deckel, ..., schraube }
  // mitEinsatz legt den Einsatz in die grosse Mulde und den Air65 hinein. Der fuer den Meteor hat einen Boden und druckt aufrecht
  // praegung(Netz des Deckels) setzt ein eigenes Logo ein und liefert { deckel, einlage }, siehe logo.js
  // Breitere Boxen haben mehr Akkufaecher (plaetze), eins davon bleibt frei. b.etagen: zwei Etagen, dann ist b.hoch schon die Hoehe des tieferen Deckels
  async function box(basis, b, s, akku, halter, mitEinsatz, praegung) {
    const holen = async (datei, name) => { const m = await lade(basis + datei); return name ? m.get(name) : m.values().next().value; };
    const [satz, tray, whoop, lader, zellen, einsatz, ...k] = await Promise.all([lade(basis + s.datei), mitEinsatz && holen(b.einsatz.teil), holen(`drohnen/${mitEinsatz ? 'air65' : b.drohne}.glb`), !b.vorrat && holen(`ladegeraete/${b.ladegeraet}.glb`), holen(`akkus/${akku}${b.plaetze > 6 ? '-' + (b.plaetze - 1) : ''}.glb`), holen(halter), ...['unterteil', 'deckel', 'fachdeckel', 'fachdeckel_unten'].filter(n => b.teile[n]).map(n => holen(b.teile[n]))]);
    const p = praegung && praegung(k[1]), [x, y] = b.anker, hinten = [x, y, 0], vorn = [0, -y, 0], halterort = [b.platz.akkueinsatz[0], b.platz.akkueinsatz[1], b.platz.akkueinsatz[2] + (b.etagen ? b.etagen.mehr : 0) - einsatz.max[2]], paar = n => [[satz.get(n), hinten], [satz.get(n), hinten, true]];
    return {
      unterteil: setze([[k[0]], ...paar('unterteil-hinten-' + b.tief), [satz.get('unterteil-vorn-' + b.tief), vorn]]),
      // halb: halbe Breite und Tiefe ohne Scharnier- und Verschlussbloecke, fuer die Sticker
      deckel: { halb: k[1].max.slice(0, 2), ...setze([[p ? p.deckel : k[1]], ...paar('deckel-hinten-' + b.hoch), [satz.get('deckel-vorn'), vorn]]) },
      verschluss: setze([[satz.get('verschluss'), vorn]]), akkueinsatz: setze([[einsatz, halterort]]), fachdeckel: k[2], ...(k[3] ? { fachdeckel_unten: k[3] } : {}),
      ...(tray ? { whoopeinsatz: { ...setze([[tray, b.einsatz.platz]]), aufrecht: b.einsatz.aufrecht } } : {}),
      whoop: setze([[whoop, tray ? b.einsatz.drohne : b.platz.whoop]]), ...(b.vorrat ? { vorrat: vorrat(zellen, b.vorrat) } : { ladegeraet: setze([[lader, b.platz.ladegeraet]]) }), ...(b.etagen ? zweiReihen(zellen, b.platz.akkus[akku], b.etagen, b.plaetze) : { akkus: setze([[zellen, b.platz.akkus[akku]]]) }),
      schrauben: setze([...paar('schraube-hinten'), [satz.get('schraube-vorn'), vorn]]), ...(p && p.einlage ? { logo: p.einlage } : {}),
    };
  }
  const achsen = (b, s) => { const [, y] = b.anker, um = ([p, r], f) => [[p[0], p[1] + f, p[2]], r]; return { scharnier: um(s.scharnier, y), riegel: um(s.riegel, -y), ...(b.vorrat ? { fach: [[b.vorrat.wand, 0, 0], [0, -1, 0]] } : {}) }; };
  window.Bausteine = { lade, box, achsen, stl, dreimf };
})();
