// Sticker-Bomb, nur zum Spass: beklebt den Deckel in der Vorschau. Alle Motive sind hier gezeichnet, die Druckdateien aendern sich nicht.
(function () {
  'use strict';
  const F = '"Box Mix", "Liberation Sans", Arial, sans-serif', TAU = Math.PI * 2, MM = 256, FEIN = 1.6, ANZAHL = 6, STREIFEN = 104;
  const SCHWARZ = '#16181a', WEISS = '#fff', GELB = '#ffd21f', ORANGE = '#ff7a1a', ROT = '#e8322a', PINK = '#ff4f9a', BLAU = '#1f6fd6', HELL = '#6fd0ff', GRUEN = '#58c43b', LILA = '#7b4be0', MINT = '#2fd6b0';
  const flaeche = (b, h) => { const c = document.createElement('canvas'); c.width = b; c.height = h; return c; };

  // Kleine Zeichenhilfen, k ist der 2D-Kontext
  function stift(k) {
    const z = {
      k,
      form(p, f, rand, dick = 8) { k.beginPath(); p.forEach(([x, y], i) => i ? k.lineTo(x, y) : k.moveTo(x, y)); k.closePath(); z.male(f, rand, dick); },
      male(f, rand, dick = 8) { if (f) { k.fillStyle = f; k.fill(); } if (rand) { k.strokeStyle = rand; k.lineWidth = dick; k.lineJoin = k.lineCap = 'round'; k.stroke(); } },
      kreis(x, y, r, f, rand, dick) { k.beginPath(); k.arc(x, y, r, 0, TAU); z.male(f, rand, dick); },
      kasten(x, y, b, h, r, f, rand, dick) { k.beginPath(); k.roundRect(x, y, b, h, r); z.male(f, rand, dick); },
      linie(p, rand, dick) { k.beginPath(); p.forEach(([x, y], i) => i ? k.lineTo(x, y) : k.moveTo(x, y)); z.male('', rand, dick); },
      text(t, x, y, g, f, { rand, dick = 14, breit, dreh = 0 } = {}) {
        k.save(); k.translate(x, y); k.rotate(dreh); k.font = `italic 700 ${g}px ${F}`; k.textAlign = 'center'; k.textBaseline = 'middle'; k.lineJoin = 'round';
        const w = k.measureText(t).width; if (breit && w > breit) k.scale(breit / w, 1);
        if (rand) { k.strokeStyle = rand; k.lineWidth = dick; k.strokeText(t, 0, 0); } k.fillStyle = f; k.fillText(t, 0, 0); k.restore();
      },
      stern(x, y, a, i, n, f, rand, dick) { z.form(Array.from({ length: n * 2 }, (_, j) => { const r = j % 2 ? i : a, w = j / n * Math.PI - Math.PI / 2; return [x + Math.cos(w) * r, y + Math.sin(w) * r]; }), f, rand, dick); },
      augen(x, y, weit, r) { for (const s of [-1, 1]) { z.kreis(x + s * weit, y, r, WEISS, SCHWARZ, r * .3); z.kreis(x + s * weit + r * .25, y + r * .15, r * .45, SCHWARZ); } },
    };
    return z;
  }

  // [Breite, Hoehe, Groesse in mm, zeichnen]
  const MOTIVE = [
    [400, 190, 50, z => { z.form([[50, 12], [392, 12], [350, 178], [8, 178]], ORANGE, SCHWARZ, 10); z.text('FULL SEND', 200, 100, 82, WEISS, { rand: SCHWARZ, breit: 300 }); }],
    // Whoop von oben mit Gesicht
    [380, 380, 42, z => { for (const [x, y] of [[92, 92], [288, 92], [92, 288], [288, 288]]) { z.linie([[190, 190], [x, y]], SCHWARZ, 26); z.kreis(x, y, 74, '#c9efff', BLAU, 20); for (let i = 0; i < 3; i++) { const w = i * TAU / 3 + x; z.linie([[x, y], [x + Math.cos(w) * 52, y + Math.sin(w) * 52]], PINK, 20); } z.kreis(x, y, 12, SCHWARZ); } z.kasten(122, 118, 136, 144, 44, GELB, SCHWARZ, 10); z.augen(190, 176, 30, 24); z.k.beginPath(); z.k.arc(190, 208, 26, .2, Math.PI - .2); z.male('', SCHWARZ, 9); }],
    [300, 300, 32, z => { z.kreis(150, 150, 140, GELB, SCHWARZ, 12); z.form([[172, 38], [78, 170], [140, 170], [120, 264], [222, 126], [158, 126]], SCHWARZ); }],
    // Leerer Akku
    [380, 220, 42, z => { z.kasten(12, 24, 320, 172, 30, '#e9ecee', SCHWARZ, 14); z.kasten(338, 78, 32, 64, 12, SCHWARZ); z.kasten(34, 46, 62, 128, 12, ROT); for (const x of [150, 236]) for (const s of [-1, 1]) z.linie([[x - 15, 88 - s * 15], [x + 15, 88 + s * 15]], SCHWARZ, 10); z.k.beginPath(); z.k.arc(193, 164, 30, Math.PI + .3, -.3); z.male('', SCHWARZ, 10); }],
    // Torus-Magnet
    [340, 380, 38, z => { const k = z.k; k.beginPath(); k.arc(170, 150, 98, Math.PI, 0); k.lineTo(268, 230); k.moveTo(72, 150); k.lineTo(72, 230); z.male('', SCHWARZ, 84); k.beginPath(); k.moveTo(72, 230); k.lineTo(72, 150); k.arc(170, 150, 98, Math.PI, 0); k.lineTo(268, 230); z.male('', ROT, 62); for (const x of [41, 237]) z.kasten(x, 206, 62, 52, 4, WEISS, SCHWARZ, 9); z.text('GATE', 170, 296, 62, SCHWARZ, { breit: 230 }); z.text('MAGNET', 170, 350, 62, SCHWARZ, { breit: 290 }); }],
    [400, 330, 46, z => { z.stern(200, 165, 160, 104, 13, ROT, SCHWARZ, 10); z.stern(200, 165, 124, 84, 13, GELB); z.text('OOPS!', 200, 170, 88, WEISS, { rand: SCHWARZ, dick: 18, dreh: -.12, breit: 230 }); }],
    [340, 340, 36, z => { for (let i = 0; i < 3; i++) { z.k.save(); z.k.translate(170, 170); z.k.rotate(i * TAU / 3); z.k.beginPath(); z.k.moveTo(-10, 0); z.k.bezierCurveTo(-70, -60, -46, -160, 10, -158); z.k.bezierCurveTo(56, -150, 34, -60, 24, 0); z.k.closePath(); z.male([MINT, PINK, LILA][i], SCHWARZ, 10); z.k.restore(); } z.kreis(170, 170, 44, WEISS, SCHWARZ, 10); z.kreis(154, 162, 7, SCHWARZ); z.kreis(186, 162, 7, SCHWARZ); z.k.beginPath(); z.k.arc(170, 172, 20, .3, Math.PI - .3); z.male('', SCHWARZ, 7); }],
    // Zielflagge
    [360, 300, 38, z => { z.linie([[34, 20], [70, 284]], SCHWARZ, 16); const p = (x, y) => [44 + x * 42 + y * 6, 26 + y * 42 + Math.sin(x * .95) * 14], n = 7; z.form([...Array.from({ length: n + 1 }, (_, x) => p(x, 0)), ...Array.from({ length: n + 1 }, (_, x) => p(n - x, 4))], WEISS, SCHWARZ, 10); for (let x = 0; x < n; x++) for (let y = 0; y < 4; y++) if ((x + y) % 2) z.form([p(x, y), p(x + 1, y), p(x + 1, y + 1), p(x, y + 1)], SCHWARZ); }],
    [300, 340, 34, z => { z.k.beginPath(); z.k.moveTo(24, 316); z.k.lineTo(24, 146); z.k.arc(150, 146, 126, Math.PI, 0); z.k.lineTo(276, 316); z.k.closePath(); z.male('#aab3b8', SCHWARZ, 12); z.text('RIP', 150, 136, 100, SCHWARZ); z.text('PROPS', 150, 220, 62, SCHWARZ, { breit: 190 }); z.form([[8, 330], [40, 276], [62, 312], [92, 270], [120, 316], [160, 284], [190, 318], [226, 272], [250, 312], [276, 286], [292, 330]], GRUEN, SCHWARZ, 8); }],
    [400, 200, 46, z => { z.kasten(10, 10, 380, 180, 90, LILA, SCHWARZ, 10); z.text('TINY', 200, 68, 70, GELB, { rand: SCHWARZ }); z.text('BUT LOUD', 200, 134, 66, WEISS, { rand: SCHWARZ, breit: 300 }); }],
    // Kopf mit FPV-Brille
    [340, 340, 40, z => { z.kreis(170, 178, 146, HELL, SCHWARZ, 12); z.kasten(8, 140, 324, 34, 8, SCHWARZ); z.kasten(48, 98, 244, 118, 30, '#33383c', SCHWARZ, 10); z.kasten(72, 122, 88, 66, 16, PINK); z.kasten(180, 122, 88, 66, 16, PINK); for (const x of [86, 194]) z.linie([[x, 172], [x + 34, 136]], '#ffc2dc', 10); z.linie([[258, 98], [286, 20]], SCHWARZ, 12); z.kreis(287, 22, 15, ROT, SCHWARZ, 7); z.k.beginPath(); z.k.arc(170, 232, 46, 0, Math.PI); z.k.closePath(); z.male(WEISS, SCHWARZ, 10); }],
    [300, 330, 32, z => { z.form([[150, 10], [286, 88], [286, 242], [150, 320], [14, 242], [14, 88]], BLAU, SCHWARZ, 12); z.text('1S', 146, 142, 156, WEISS, { rand: SCHWARZ, dick: 18 }); z.text('CLUB', 150, 242, 52, GELB); }],
    [400, 240, 48, z => { z.kasten(10, 10, 380, 220, 22, MINT, SCHWARZ, 10); z.text('JUST ONE', 200, 66, 64, SCHWARZ, { breit: 330 }); z.text('MORE PACK', 200, 128, 64, WEISS, { rand: SCHWARZ, breit: 340 }); for (let i = 0; i < 5; i++) z.kasten(82 + i * 48, 174, 38, 34, 6, i < 4 ? '#17191b' : ROT); }],
    // Warnstreifen
    [400, 150, 48, z => { z.kasten(8, 8, 384, 134, 12, GELB, SCHWARZ, 10); z.k.save(); z.k.beginPath(); z.k.roundRect(13, 13, 374, 124, 8); z.k.clip(); for (let i = -1; i < 12; i++) for (const y of [13, 111]) z.form([[i * 40, y + 26], [i * 40 + 20, y + 26], [i * 40 + 42, y], [i * 40 + 22, y]], SCHWARZ); z.k.restore(); z.text('BZZZZZZZ', 200, 77, 64, SCHWARZ, { breit: 330 }); }],
    [300, 300, 32, z => { z.kreis(150, 150, 138, PINK, SCHWARZ, 12); for (const x of [100, 200]) for (const s of [-1, 1]) z.linie([[x - 24, 118 - s * 24], [x + 24, 118 + s * 24]], SCHWARZ, 15); z.linie([[84, 206], [106, 188], [128, 206], [150, 188], [172, 206], [194, 188], [216, 206]], SCHWARZ, 13); }],
    [360, 220, 42, z => { z.form([[20, 24], [340, 10], [350, 160], [150, 172], [104, 212], [100, 176], [12, 180]], WEISS, SCHWARZ, 10); z.text('SORRY,', 182, 66, 56, ROT, { breit: 260 }); z.text('CEILING', 182, 124, 62, SCHWARZ, { breit: 280 }); }],
  ];

  // Weisser Rand rundum wie bei gestanzten Stickern
  function gestanzt([b, h, gross, zeichne]) {
    const r = 15, p = r + 3, innen = flaeche((b + 2 * p) * FEIN, (h + 2 * p) * FEIN), k = innen.getContext('2d'); k.scale(FEIN, FEIN); k.translate(p, p); zeichne(stift(k));
    const c = flaeche(innen.width, innen.height), m = c.getContext('2d'); for (let i = 0; i < 32; i++) m.drawImage(innen, Math.cos(i / 32 * TAU) * r * FEIN, Math.sin(i / 32 * TAU) * r * FEIN);
    m.globalCompositeOperation = 'source-in'; m.fillStyle = '#f7f7f4'; m.fillRect(0, 0, c.width, c.height); m.globalCompositeOperation = 'source-over'; m.drawImage(innen, 0, 0);
    return { bild: c, b: gross * c.width / Math.max(c.width, c.height), h: gross * c.height / Math.max(c.width, c.height) };
  }

  let motive = null;
  // Gleicher Keim, gleiche Sticker. Das Bild zeigt 256 x 256 mm: in der Mitte die Oberseite des Deckels, unten im Streifen den Sticker fuer innen.
  // deckel: halbe Breite und Tiefe der ebenen Flaeche, innen: Breite und Hoehe des freien Platzes im Deckel. naechster() klebt einen und meldet, ob noch welche fehlen
  function bombe(keim, pixel, deckel, innen) {
    motive ||= MOTIVE.map(gestanzt);
    let x = keim % 2147483646 + 1; const zufall = () => (x = x * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 5; i++) zufall();
    // Kein Motiv kommt doppelt vor
    const stapel = [...motive]; for (let i = stapel.length - 1; i > 0; i--) { const j = zufall() * (i + 1) | 0; [stapel[i], stapel[j]] = [stapel[j], stapel[i]]; }
    const umriss = (s, w) => { const c = Math.abs(Math.cos(w)), d = Math.abs(Math.sin(w)); return [s.b * c + s.h * d, s.b * d + s.h * c]; };
    // Zwei versetzte Reihen zu je drei, jeder Sticker liegt ganz auf dem Deckel. Die Mischung klebt in zufaelliger Reihenfolge
    const liste = [], mass = Math.sqrt(deckel[0] * deckel[1]) / 60 * 1.32, kipp = zufall() < .5 ? 1 : -1;
    for (let i = 0; i < ANZAHL; i++) {
      const s = stapel.pop(), w = (zufall() - .5) * .8, g = mass * Math.min(1.25, 46 / Math.max(s.b, s.h)) * (.95 + zufall() * .12), [b, h] = umriss(s, w).map(v => v * g / 2 + 1), reihe = i < 3 ? 1 : -1, rein = (p, r) => Math.max(-r, Math.min(r, p));
      liste.push({ ...s, w, g, x: rein(((i % 3 - 1) * .68 + reihe * kipp * .08 + (zufall() - .5) * .14) * deckel[0], Math.max(0, deckel[0] - b)), y: rein((reihe * .5 + (zufall() - .5) * .16) * deckel[1], Math.max(0, deckel[1] - h)) });
    }
    for (let i = ANZAHL - 1; i > 0; i--) { const j = zufall() * (i + 1) | 0; [liste[i], liste[j]] = [liste[j], liste[i]]; }
    const s = stapel.pop(), w = (zufall() - .5) * .4, [b, h] = umriss(s, w); liste.push({ ...s, x: 0, y: -STREIFEN, w, g: Math.min(1.3, innen[0] / b, innen[1] / h) });
    const bild = flaeche(pixel, pixel), k = bild.getContext('2d'), f = pixel / MM; let i = 0; k.imageSmoothingQuality = 'high';
    return {
      bild,
      naechster() {
        const s = liste[i++]; k.save(); k.translate(pixel / 2 + s.x * f, pixel / 2 - s.y * f); k.rotate(s.w); k.shadowColor = '#0008'; k.shadowBlur = f * .7; k.shadowOffsetY = f * .15; k.drawImage(s.bild, -s.b * s.g * f / 2, -s.h * s.g * f / 2, s.b * s.g * f, s.h * s.g * f); k.restore();
        return i < liste.length;
      },
    };
  }
  window.Sticker = { bombe };
})();
