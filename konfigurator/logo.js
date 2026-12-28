// Eigenes Logo auf der Aussenseite des Deckels. Sie liegt beim Drucken auf dem Bett, darum geht beides ohne Stuetzen:
// 'farbe'  buendige Einlage in zweiter Farbe fuers AMS, 'relief' eine Schicht vertieft wie die Schrift unter einem Benchy.
// Ablauf: Bild -> Maske -> druckbare Maske -> Umrisse -> Tasche im Netz des Deckels. Das Bild verlaesst den Browser nicht.
(function () {
  'use strict';
  const TIEFE = { farbe: .6, relief: .2 };
  const RASTER = [.1, 1000]; // mm je Bildpunkt der Druckmaske, bei grossen Logos groeber: hoechstens so viele Punkte je Seite
  const RAND = 4;         // mm Abstand zum Rand der ebenen Flaeche
  const FEIN = .22;       // mm Radius: Striche und Luecken unter etwa 0,45 mm fallen weg, die Duese kann sie nicht drucken
  const LUFT = 12;        // Bildpunkte Rand um die Maske
  const SAUM = 3;         // Bildpunkte Rand um das zugeschnittene Bild, damit auch dort die Kanten weich auslaufen

  // ---------- Bild lesen ----------
  async function bild(datei) {
    let quelle = datei;
    if (/svg/.test(datei.type) || /\.svg$/i.test(datei.name)) {
      // Ohne feste Groesse zeichnen manche Browser ein SVG gar nicht, darum bekommt es eine aus der viewBox
      const d = new DOMParser().parseFromString(await datei.text(), 'image/svg+xml'), s = d.documentElement;
      if (s.nodeName.toLowerCase() !== 'svg') throw new Error('not an image');
      const v = (s.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number), b = v[2] || parseFloat(s.getAttribute('width')) || 300, h = v[3] || parseFloat(s.getAttribute('height')) || 150, f = 1400 / Math.max(b, h);
      if (!v[2]) s.setAttribute('viewBox', `0 0 ${b} ${h}`);
      s.setAttribute('width', b * f); s.setAttribute('height', h * f);
      quelle = new Blob([new XMLSerializer().serializeToString(d)], { type: 'image/svg+xml' });
    }
    const url = URL.createObjectURL(quelle), img = new Image();
    try {
      img.src = url; await img.decode();
      const f = Math.min(1, 1400 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.naturalWidth * f)); c.height = Math.max(1, Math.round(img.naturalHeight * f));
      const k = c.getContext('2d', { willReadFrequently: true }); k.imageSmoothingQuality = 'high'; k.drawImage(img, 0, 0, c.width, c.height);
      return { w: c.width, h: c.height, d: k.getImageData(0, 0, c.width, c.height).data };
    } finally { URL.revokeObjectURL(url); }
  }
  // Schwelle nach Otsu: trennt die Werte 0..255 in zwei moeglichst verschiedene Gruppen. Zwischen ihnen liegen nur Kantenpunkte,
  // dort ist fast jede Schwelle gleich gut. Darum die Mitte dieses Bereichs, sonst wandert die Kante aus den weichen Kantenpunkten heraus
  function schwelle(werte, da) {
    const H = new Float64Array(256), G = new Float64Array(256); let n = 0, summe = 0; for (let i = 0; i < werte.length; i++) if (!da || da[i]) { H[werte[i]]++; n++; summe += werte[i]; }
    let best = 0, a = 0, sa = 0, r = { m0: 0, m1: 0, unten: 1 };
    for (let i = 0; i < 255; i++) { a += H[i]; sa += i * H[i]; if (!a || a === n) continue; const m0 = sa / a, m1 = (summe - sa) / (n - a); G[i] = a * (n - a) * (m1 - m0) ** 2; if (G[i] > best) { best = G[i]; r = { m0, m1, unten: a / n }; } }
    let von = 255, bis = 0; for (let i = 0; i < 255; i++) if (best && G[i] >= best * .98) { von = Math.min(von, i); bis = i; }
    return { ...r, t: Math.min(r.m1 - 1, Math.max(r.m0 + 1, (von + bis + 1) / 2)), abstand: r.m1 - r.m0 };
  }
  // Was am Bild ist Logo? Ergebnis: Deckung 0..255 und ihr Gegenstueck fuer "Invert". Die Kante liegt bei 127,5,
  // die Zwischenwerte der Bildkanten bleiben erhalten: Nur so werden aus kleinen Bildern glatte Linien statt Treppen
  function trenne({ w, h, d }) {
    const n = w * h, da = new Uint8Array(n), wert = new Uint8Array(n), logo = new Uint8ClampedArray(n), gegen = new Uint8ClampedArray(n); let klar = 0;
    const stufe = (x, s) => Math.min(255, Math.max(0, x < s.t ? 127.5 * (x - s.m0) / (s.t - s.m0) : 127.5 + 127.5 * (x - s.t) / (s.m1 - s.t)));
    for (let i = 0; i < n; i++) { da[i] = d[i * 4 + 3] > 127 ? 1 : 0; klar += 1 - da[i]; }
    if (klar > n * .01) {
      // Freigestellt: die ganze Form, ausser sie hat selbst deutliches Hell und Dunkel. Dann zaehlt der groessere Teil, der Rest bleibt ausgespart
      for (let i = 0; i < n; i++) wert[i] = d[i * 4] * .299 + d[i * 4 + 1] * .587 + d[i * 4 + 2] * .114;
      const s = schwelle(wert, da), teilen = s.abstand > 90 && Math.min(s.unten, 1 - s.unten) > .04;
      for (let i = 0; i < n; i++) { const a = d[i * 4 + 3]; if (!teilen) { logo[i] = a; gegen[i] = 255 - a; continue; } const x = stufe(wert[i], s), dunkel = s.unten >= .5; logo[i] = Math.min(a, dunkel ? 255 - x : x); gegen[i] = Math.min(a, dunkel ? x : 255 - x); }
      return { w, h, logo, gegen };
    }
    // Mit Hintergrund: seine Farbe steht am Bildrand, Logo ist alles, was sich davon abhebt
    const rand = [[], [], []], punkt = i => { for (let k = 0; k < 3; k++) rand[k].push(d[i * 4 + k]); };
    for (let x = 0; x < w; x++) { punkt(x); punkt((h - 1) * w + x); } for (let y = 0; y < h; y++) { punkt(y * w); punkt(y * w + w - 1); }
    const grund = rand.map(l => l.sort((a, b) => a - b)[l.length >> 1]);
    const fern = new Float32Array(n); for (let i = 0; i < n; i++) wert[i] = Math.min(255, fern[i] = Math.hypot(d[i * 4] - grund[0], d[i * 4 + 1] - grund[1], d[i * 4 + 2] - grund[2]));
    const s = schwelle(wert); if (s.abstand < 24) throw new Error('empty');
    // An scharfen Kanten zaehlt die Mitte zwischen den Farben zu beiden Seiten. Mit einer festen Schwelle waeren helle Farben schmaler als dunkle
    const tief = kreis(fern, w, 2, false), hoch = kreis(fern, w, 2, true);
    for (let i = 0; i < n; i++) { logo[i] = tief[i] <= s.t && hoch[i] > s.t && hoch[i] - tief[i] > s.abstand / 2 ? 255 * (fern[i] - tief[i]) / (hoch[i] - tief[i]) : stufe(wert[i], s); gegen[i] = 255 - logo[i]; }
    return { w, h, logo, gegen };
  }
  // Auf das Logo zuschneiden. b und t sind seine Masse ohne den Saum
  function zuschnitt({ w, h }, m) {
    let x0 = w, x1 = -1, y0 = h, y1 = -1; for (let i = 0; i < m.length; i++) if (m[i] > 127) { const x = i % w, y = i / w | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return null;
    const b = x1 - x0 + 1, t = y1 - y0 + 1, B = b + 2 * SAUM, c = document.createElement('canvas'); c.width = B; c.height = t + 2 * SAUM; const k = c.getContext('2d', { willReadFrequently: true }), p = k.createImageData(B, c.height);
    for (let y = Math.max(0, y0 - SAUM); y <= Math.min(h - 1, y1 + SAUM); y++) for (let x = Math.max(0, x0 - SAUM); x <= Math.min(w - 1, x1 + SAUM); x++) p.data[((y - y0 + SAUM) * B + x - x0 + SAUM) * 4 + 3] = m[y * w + x];
    k.putImageData(p, 0, 0); return { c, b, t };
  }
  async function lies(datei) {
    const t = trenne(await bild(datei)), normal = zuschnitt(t, t.logo); if (!normal) throw new Error('empty');
    return { normal, gegen: zuschnitt(t, t.gegen) };
  }

  // ---------- Druckbare Maske ----------
  // Die Maske ist ein Feld mit Werten 0..1, der Umriss liegt bei 0,5. Alle Schritte rechnen mit den Zwischenwerten, sonst entstehen Treppen
  function weich(f, sigma, w) {
    const r = Math.min(2 * LUFT - 1, Math.ceil(sigma * 2.5)), K = Array.from({ length: 2 * r + 1 }, (_, i) => Math.exp(-((i - r) ** 2) / 2 / sigma / sigma)), summe = K.reduce((a, x) => a + x, 0), n = f.length;
    for (const s of [1, w]) { const g = new Float32Array(n); K.forEach((x, k) => { const o = (k - r) * s, c = x / summe; for (let i = Math.max(0, -o), e = Math.min(n, n - o); i < e; i++) g[i] += c * f[i + o]; }); f = g; }
    return f;
  }
  // Kleinster oder groesster Wert im Kreis mit Radius r
  function kreis(f, w, r, gross) {
    const e = f.slice(), n = f.length;
    for (let y = -Math.floor(r); y <= r; y++) for (let x = -Math.floor(r); x <= r; x++) { const o = y * w + x; if (!o || x * x + y * y > r * r) continue; const von = Math.max(0, -o), bis = Math.min(n, n - o); if (gross) for (let i = von; i < bis; i++) { if (f[i + o] > e[i]) e[i] = f[i + o]; } else for (let i = von; i < bis; i++) if (f[i + o] < e[i]) e[i] = f[i + o]; }
    return e;
  }
  // Zu schmale Striche oder zu schmale Luecken entfernen
  const ohneStriche = (f, w, r) => kreis(kreis(f, w, r, false), w, r, true), ohneLuecken = (f, w, r) => kreis(kreis(f, w, r, true), w, r, false);
  function maske(quelle, mmB, mmH) {
    const R = Math.max(RASTER[0], Math.max(mmB, mmH) / RASTER[1]), fein = FEIN / R, b = Math.max(1, Math.round(mmB / R)), t = Math.max(1, Math.round(mmH / R)), w = b + 2 * LUFT, h = t + 2 * LUFT, c = document.createElement('canvas'), sx = b / quelle.b, sy = t / quelle.t; c.width = w; c.height = h;
    const k = c.getContext('2d', { willReadFrequently: true }); k.imageSmoothingQuality = 'high'; k.drawImage(quelle.c, LUFT - SAUM * sx, LUFT - SAUM * sy, quelle.c.width * sx, quelle.c.height * sy);
    const d = k.getImageData(0, 0, w, h).data; let f = new Float32Array(w * h); for (let i = 0; i < f.length; i++) f[i] = d[i * 4 + 3] / 255;
    // Vergroesserte Bilder zeigen ihre Bildpunkte als Wellen in der Kante, darum so weit glaetten, wie ein Bildpunkt gross ist
    if (sx > .8) f = weich(f, Math.min(10, .75 * sx), w);
    f = ohneLuecken(ohneStriche(f, w, fein), w, fein);
    return { f, w, h, R };
  }

  // ---------- Umrisse ----------
  // Marching Squares auf der noch einmal leicht geglaetteten Maske. Das Logo liegt immer links der Laufrichtung: Umrisse laufen links herum, Loecher rechts herum
  const OBEN = 0, RECHTS = 1, UNTEN = 2, LINKS = 3;
  const WEGE = [[], [[UNTEN, LINKS]], [[RECHTS, UNTEN]], [[RECHTS, LINKS]], [[OBEN, RECHTS]], [[OBEN, RECHTS], [UNTEN, LINKS]], [[OBEN, UNTEN]], [[OBEN, LINKS]], [[LINKS, OBEN]], [[UNTEN, OBEN]], [[LINKS, OBEN], [RECHTS, UNTEN]], [[RECHTS, OBEN]], [[LINKS, RECHTS]], [[UNTEN, RECHTS]], [[LINKS, UNTEN]], []];
  function umrisse({ f, w, h, R }, fehler) {
    for (let runde = 0; runde < 2; runde++) for (const s of [1, w]) { const g = new Float32Array(f.length); for (let i = w; i < f.length - w; i++) g[i] = (f[i - s] + 2 * f[i] + f[i + s]) / 4; f = g; }
    // Kantennummer: waagerechte Kante rechts von Punkt i ist 2i, senkrechte darunter 2i + 1
    const nach = new Int32Array(f.length * 2).fill(-1), kante = (i, k) => k === OBEN ? 2 * i : k === UNTEN ? 2 * (i + w) : k === LINKS ? 2 * i + 1 : 2 * (i + 1) + 1;
    for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) { const i = y * w + x, c = (f[i] > .5 ? 8 : 0) | (f[i + 1] > .5 ? 4 : 0) | (f[i + w + 1] > .5 ? 2 : 0) | (f[i + w] > .5 ? 1 : 0); for (const [a, b] of WEGE[c]) nach[kante(i, a)] = kante(i, b); }
    const ort = e => { const i = e >> 1, j = i + (e & 1 ? w : 1), t = Math.min(.95, Math.max(.05, (.5 - f[i]) / (f[j] - f[i]))), x = i % w + (e & 1 ? 0 : t), y = (i / w | 0) + (e & 1 ? t : 0); return [Math.fround((x - (w - 1) / 2) * R), Math.fround(((h - 1) / 2 - y) * R)]; };
    const r = [];
    for (let s = 0; s < nach.length; s++) { if (nach[s] < 0) continue; const l = []; let e = s; while (nach[e] >= 0) { l.push(ort(e)); const q = nach[e]; nach[e] = -1; e = q; } const g = glatt(l, fehler); if (g.length > 2 && Math.abs(inhalt(g)) > .1) r.push(g); }
    return r;
  }
  const inhalt = l => { let a = 0; for (let i = 0, j = l.length - 1; i < l.length; j = i++) a += l[j][0] * l[i][1] - l[i][0] * l[j][1]; return a / 2; };
  // Punkte weglassen, die weniger als "fehler" mm von der Linie abweichen (Douglas und Peucker)
  function glatt(l, fehler) {
    let fern = 0, weit = 0; l.forEach((p, i) => { const d = Math.hypot(p[0] - l[0][0], p[1] - l[0][1]); if (d > weit) { weit = d; fern = i; } });
    const bleibt = new Uint8Array(l.length + 1), P = [...l, l[0]], stapel = [[0, fern], [fern, l.length]]; bleibt[0] = bleibt[fern] = 1;
    while (stapel.length) {
      const [a, b] = stapel.pop(), [x, y] = P[a], dx = P[b][0] - x, dy = P[b][1] - y, n = Math.hypot(dx, dy) || 1; let best = fehler, wo = -1;
      for (let i = a + 1; i < b; i++) { const d = Math.abs((P[i][0] - x) * dy - (P[i][1] - y) * dx) / n; if (d > best) { best = d; wo = i; } }
      if (wo > 0) { bleibt[wo] = 1; stapel.push([a, wo], [wo, b]); }
    }
    return l.filter((_, i) => bleibt[i]);
  }

  // ---------- Vieleck mit Loechern in Dreiecke ----------
  // Ohren abschneiden, Loecher vorher ueber Bruecken anbinden (Verfahren von D. Eberly, bekannt aus earcut).
  // Anders als dort faellt keine Ecke weg, sonst waere das Netz an der Naht nicht dicht
  const kreuz = (a, b, c) => (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
  const gleich = (a, b) => a.x === b.x && a.y === b.y;
  const drin = (a, b, c, p) => kreuz(a, b, p) >= 0 && kreuz(b, c, p) >= 0 && kreuz(c, a, p) >= 0;
  const innen = (a, b) => kreuz(a.v, a, a.n) > 0 ? kreuz(a, b, a.n) <= 0 && kreuz(a, a.v, b) <= 0 : kreuz(a, b, a.v) > 0 || kreuz(a, a.n, b) > 0;
  function ring(l) { const k = l.map(p => ({ x: p[0], y: p[1], p, weg: false })); k.forEach((a, i) => { a.n = k[(i + 1) % k.length]; a.n.v = a; }); return k; }
  // Vom linken Ende des Lochs nach links bis zur naechsten Kante, dann die Ecke mit freier Sicht
  function bruecke(loch, start) {
    let p = start, qx = -Infinity, m = null; const { x: hx, y: hy } = loch;
    do { if (hy <= p.y && hy >= p.n.y && p.n.y !== p.y) { const x = p.x + (hy - p.y) * (p.n.x - p.x) / (p.n.y - p.y); if (x <= hx && x > qx) { qx = x; m = p.x < p.n.x ? p : p.n; } } p = p.n; } while (p !== start);
    if (!m) return null;
    const halt = m, ecke = m, spitze = { x: hx, y: hy }, kante = { x: qx, y: hy }; let best = Infinity; p = m;
    do {
      if (hx > p.x && p.x >= ecke.x && (hy < ecke.y ? drin(spitze, ecke, kante, p) : drin(kante, ecke, spitze, p))) {
        const t = Math.abs(hy - p.y) / (hx - p.x); if (innen(p, loch) && (t < best || t === best && p.x > m.x)) { m = p; best = t; }
      }
      p = p.n;
    } while (p !== halt);
    return m;
  }
  function dreiecke(aussen, loecher) {
    const a = ring(aussen), knoten = [...a], ohren = [];
    const L = loecher.map(l => { const k = ring(l); return [k.reduce((m, p) => p.x < m.x || p.x === m.x && p.y < m.y ? p : m), k]; }).sort((p, q) => p[0].x - q[0].x);
    for (const [l, k] of L) {
      const b = bruecke(l, a[0]); if (!b) throw new Error('bridge');
      const b2 = { ...b, weg: false }, l2 = { ...l, weg: false }; b2.n = b.n; b2.n.v = b2; l2.v = l.v; l2.v.n = l2; b.n = l; l.v = b; l2.n = b2; b2.v = l2; knoten.push(...k, b2, l2);
    }
    // Einspringende Ecken nach Feldern sortiert, nur sie koennen in einem Ohr liegen
    const G = 2, feld = new Map(), key = (x, y) => (x + 4096) * 8192 + y; for (const p of knoten) if (kreuz(p.v, p, p.n) <= 0) { const k = key(Math.floor(p.x / G), Math.floor(p.y / G)); if (!feld.has(k)) feld.set(k, []); feld.get(k).push(p); }
    const stoert = (u, o, w, p) => !p.weg && p !== u && p !== o && p !== w && !gleich(p, u) && !gleich(p, o) && !gleich(p, w) && drin(u, o, w, p) && kreuz(p.v, p, p.n) <= 0, alle = [...feld.values()].flat();
    const ohr = o => {
      const u = o.v, w = o.n; if (kreuz(u, o, w) <= 1e-9) return false;
      const x0 = Math.floor(Math.min(u.x, o.x, w.x) / G), x1 = Math.floor(Math.max(u.x, o.x, w.x) / G), y0 = Math.floor(Math.min(u.y, o.y, w.y) / G), y1 = Math.floor(Math.max(u.y, o.y, w.y) / G);
      if ((x1 - x0 + 1) * (y1 - y0 + 1) > feld.size) return !alle.some(p => stoert(u, o, w, p));
      for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) { const l = feld.get(key(x, y)); if (l) for (const p of l) if (stoert(u, o, w, p)) return false; }
      return true;
    };
    let p = a[0], rest = knoten.length, ohne = 0;
    while (rest > 3) {
      if (ohr(p)) { ohren.push([p.v.p, p.p, p.n.p]); p.weg = true; p.v.n = p.n; p.n.v = p.v; p = p.n.n; rest--; ohne = 0; } else { p = p.n; if (++ohne > rest) throw new Error('ear'); }
    }
    ohren.push([p.v.p, p.p, p.n.p]);
    // Gegenprobe: die Dreiecke muessen genau die Flaeche fuellen
    const soll = inhalt(aussen) + loecher.reduce((s, l) => s + inhalt(l), 0), ist = ohren.reduce((s, t) => { const q = inhalt(t); return q < -1e-6 ? NaN : s + q; }, 0);
    if (!(Math.abs(soll - ist) < 1e-3 * Math.max(1, soll))) throw new Error('area ' + soll + ' ' + ist);
    return ohren;
  }

  // ---------- In den Deckel setzen ----------
  // Ebene Flaeche ganz oben: ihre Dreiecke fallen weg, ihr Rand bleibt Punkt fuer Punkt erhalten
  function flaeche(netz) {
    const z = netz.max[2], P = netz.P, oben = i => P[i * 3 + 2] === z, name = i => P[i * 3] + ',' + P[i * 3 + 1], kanten = new Map(), teile = netz.teile.map(t => {
      const I = []; for (let i = 0; i < t.I.length; i += 3) { const e = [t.I[i], t.I[i + 1], t.I[i + 2]]; if (!e.every(oben)) { I.push(...e); continue; } for (let k = 0; k < 3; k++) { const a = e[k], b = e[(k + 1) % 3]; if (!kanten.delete(name(b) + ';' + name(a))) kanten.set(name(a) + ';' + name(b), [a, b]); } } return { ...t, I };
    });
    const nach = new Map([...kanten.values()].map(([a, b]) => [name(a), b])), rand = []; let s = [...kanten.values()][0][0]; while (nach.has(name(s))) { rand.push([P[s * 3], P[s * 3 + 1]]); const q = nach.get(name(s)); nach.delete(name(s)); s = q; }
    if (nach.size || inhalt(rand) <= 0) throw new Error('lid face');
    return { z, rand, teile };
  }
  // Groesstes mittiges Rechteck mit diesem Seitenverhaeltnis, das ueberall RAND Abstand haelt
  function platz(rand, verhaeltnis) {
    const passt = b => { const x = b / 2 + RAND, y = b / verhaeltnis / 2 + RAND; return rand.every((p, i) => { const q = rand[(i + 1) % rand.length]; for (let k = 0; k <= 8; k++) if (Math.abs(p[0] + (q[0] - p[0]) * k / 8) < x && Math.abs(p[1] + (q[1] - p[1]) * k / 8) < y) return false; return true; }); };
    let a = 0, b = 400; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (passt(m)) a = m; else b = m; } return a;
  }
  const enthaelt = (l, [x, y]) => { let r = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if (l[i][1] > y !== l[j][1] > y && x < (l[j][0] - l[i][0]) * (y - l[i][1]) / (l[j][1] - l[i][1]) + l[i][0]) r = !r; return r; };
  // Netz im Format von bausteine.js, jede Flaeche mit eigenen Ecken fuer harte Kanten
  function bau(grund) {
    const P = grund ? Array.from(grund.P) : [], N = grund ? Array.from(grund.N) : [], teile = [];
    return {
      teil(farbe) { const I = [], t = { I, farbe, deckung: 1 }, da = new Map(); teile.push(t);
        const ecke = (p, z, n) => { const k = p[0] + ',' + p[1] + ',' + z + ',' + n; if (!da.has(k)) { da.set(k, P.length / 3); P.push(p[0], p[1], z); N.push(...n); } return da.get(k); };
        return {
          platte(dr, z, hoch) { for (const [a, b, c] of dr) for (const p of hoch ? [a, b, c] : [a, c, b]) I.push(ecke(p, z, [0, 0, hoch ? 127 : -127])); },
          // Wand an der Laufrichtung a -> b, sichtbar von links oder von rechts
          wand(l, z0, z1, links) { l.forEach((a, i) => { const b = l[(i + 1) % l.length], g = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, s = links ? 1 : -1, n = [Math.round(-(b[1] - a[1]) / g * 127 * s), Math.round((b[0] - a[0]) / g * 127 * s), 0], [p, q] = links ? [b, a] : [a, b]; for (const [e, z] of [[p, z0], [q, z0], [q, z1], [p, z0], [q, z1], [p, z1]]) I.push(ecke(e, z, n)); }); },
        }; },
      fertig(alt = []) { const min = [1e9, 1e9, 1e9], max = [-1e9, -1e9, -1e9], T = [...alt, ...teile].filter(t => t.I.length).map(t => ({ ...t, I: Uint32Array.from(t.I) })); for (const t of T) for (const i of t.I) for (let k = 0; k < 3; k++) { const x = P[i * 3 + k]; if (x < min[k]) min[k] = x; if (x > max[k]) max[k] = x; } return { P: Float32Array.from(P), N: Int8Array.from(N), teile: T, min, max }; },
    };
  }
  // quelle aus lies(), groesse 0..1 vom groessten Platz. Ergebnis: Deckel mit Tasche, bei 'farbe' dazu die Einlage
  function praege(netz, quelle, { art, groesse, umkehren }) {
    const c = umkehren ? quelle.gegen : quelle.normal; if (!c) throw new Error('empty');
    const F = flaeche(netz), breite = platz(F.rand, c.b / c.t) * groesse, hoehe = breite * c.t / c.b, M = maske(c, breite, hoehe), tief = Math.fround(F.z - TIEFE[art]);
    // Sehr verwinkelte Logos bekommen groebere Umrisse, damit die Seite fluessig bleibt
    let grund, taschen, linien;
    for (const fehler of [.015, .03, .05, .01, 0]) {
      linien = umrisse(M, fehler); if (!linien.length) throw new Error('empty');
      if (fehler && fehler < .05 && fehler > .01 && linien.reduce((s, l) => s + l.length, 0) > 6000) continue;
      try {
        const aussen = linien.filter(l => inhalt(l) > 0).map(l => ({ l, a: inhalt(l), loecher: [] })), inseln = linien.filter(l => inhalt(l) < 0).map(l => ({ l: l.slice().reverse(), a: -inhalt(l), loecher: [], gegen: l })), deck = { l: F.rand, a: Infinity, loecher: [] };
        const um = (liste, x) => liste.filter(k => k.a > x.a && enthaelt(k.l, x.l[0])).sort((p, q) => p.a - q.a)[0];
        for (const i of inseln) um(aussen, i).loecher.push(i.gegen); for (const t of aussen) (um(inseln, t) || deck).loecher.push(t.l.slice().reverse());
        grund = [deck, ...inseln].flatMap(x => dreiecke(x.l, x.loecher)); taschen = aussen.flatMap(x => dreiecke(x.l, x.loecher)); break;
      } catch (e) { if (!fehler) throw e; }
    }
    const b = bau(netz), oben = b.teil(netz.teile[0].farbe), boden = b.teil([0, 0, 0]);
    oben.platte(grund, F.z, true); for (const l of linien) oben.wand(l, tief, F.z, true);
    // Schwarz heisst fuer den Betrachter: Vertiefung, dunkler zeichnen
    boden.platte(taschen, tief, true);
    let einlage = null; if (art === 'farbe') { const e = bau(), t = e.teil([1, 1, 1]); t.platte(taschen, F.z, true); t.platte(taschen, tief, false); for (const l of linien) t.wand(l, tief, F.z, false); einlage = e.fertig(); }
    return { deckel: b.fertig(F.teile), einlage, linien, masse: [breite, hoehe], maske: M };
  }

  window.Logo = { lies, praege, TIEFE };
})();
