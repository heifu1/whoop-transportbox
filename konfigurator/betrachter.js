// 3D-Betrachter ohne fremde Bibliotheken. Masse in Millimetern, Z zeigt nach oben, die Front liegt bei -Y.
(function () {
  'use strict';
  const I = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const mal = (a, b) => { const o = Array(16).fill(0); for (let s = 0; s < 4; s++) for (let z = 0; z < 4; z++) for (let k = 0; k < 4; k++) o[s * 4 + z] += a[k * 4 + z] * b[s * 4 + k]; return o; };
  const minus = (a, b) => a.map((x, i) => x - b[i]);
  const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const punkt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const norm = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); };
  const mische = (a, b, t) => a + (b - a) * t;
  function blick(auge, ziel) {
    const z = norm(minus(auge, ziel)), x = norm(kreuz([0, 0, 1], z)), y = kreuz(z, x);
    return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -punkt(x, auge), -punkt(y, auge), -punkt(z, auge), 1];
  }
  function perspektive(fov, seite, n, f) { const t = 1 / Math.tan(fov / 2); return [t / seite, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]; }
  const parallel = (r, n, f) => [1 / r, 0, 0, 0, 0, 1 / r, 0, 0, 0, 0, 2 / (n - f), 0, 0, 0, (f + n) / (n - f), 1];
  function drehung([p, achse], w) {
    const [x, y, z] = norm(achse), c = Math.cos(w), s = Math.sin(w), t = 1 - c;
    const m = [t * x * x + c, t * x * y + s * z, t * x * z - s * y, 0, t * x * y - s * z, t * y * y + c, t * y * z + s * x, 0, t * x * z + s * y, t * y * z - s * x, t * z * z + c, 0, 0, 0, 0, 1];
    for (let i = 0; i < 3; i++) m[12 + i] = p[i] - (m[i] * p[0] + m[4 + i] * p[1] + m[8 + i] * p[2]);
    return m;
  }
  const linear = h => [1, 3, 5].map(i => { const x = parseInt(h.slice(i, i + 2), 16) / 255; return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; });

  const VS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n;
uniform mat4 kamera, modell, licht; out vec3 wn, wp, on, op; out vec4 lp;
void main(){ on = n; op = p; vec4 w = modell * vec4(p, 1.); wn = mat3(modell) * n; wp = w.xyz; lp = licht * vec4(w.xyz + normalize(wn) * .5, 1.); gl_Position = kamera * w; }`;
  const FS = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 wn, wp, on, op; in vec4 lp; out vec4 aus;
uniform sampler2D etikett, sticker; uniform vec4 feld, klebe; uniform float druck, deckung;
uniform vec3 farbe, auge, sonne; uniform sampler2DShadow schatten; uniform float boden;
float frei(){ vec3 q = lp.xyz / lp.w * .5 + .5; q.z -= .0008; float s = 0.; for (int x = -2; x <= 2; x++) for (int y = -2; y <= 2; y++) s += texture(schatten, q + vec3(vec2(x, y) * .0009, 0.)); return s / 25.; }
// Linien im Abstand s Millimeter, w Pixel breit; zu dichte Linien blenden aus statt zu flimmern
float raster(float s, float w){ vec2 q = wp.xy / s, f = abs(fract(q - .5) - .5), d = max(fwidth(q), 1e-5), l = (1. - smoothstep(d * (w - .5), d * (w + .5), f)) * (1. - smoothstep(.18, .5, d)); return max(l.x, l.y); }
// Sticker oben auf dem Deckel und einer innen. klebe: z der Oberseite, Mitte des Stickers innen, 1 = beklebt. Aufteilung des Bildes siehe sticker.js
vec4 aufkleber(){
  float t = klebe.x - op.z, oben = normalize(on).z; vec2 dx = dFdx(op.xy) / 256., dy = dFdy(op.xy) / 256., q = op.xy - klebe.yz;
  if (oben > .95 && t < 1.) return textureGrad(sticker, vec2(op.x, -op.y) / 256. + .5, dx, dy);
  if (oben < -.95 && t > 2. && t < 4.5 && abs(q.y) < 23.5 && abs(q.x) < 60.) return textureGrad(sticker, (q + vec2(0., 104.)) / 256. + .5, dx, dy);
  return vec4(0.);
}
void main(){
  // Boden als Blaupause im Akzentblau #1f6fd6, abgedunkelt: 10-mm- und 50-mm-Raster, laeuft nach aussen ins Schwarze aus
  if (boden > 0.) {
    float a = smoothstep(boden, boden * .12, length(wp.xy)); a *= a;
    vec3 blau = vec3(.122, .435, .839) * .55 + vec3(.34, .65, 1.) * (raster(10., .5) * .17 + raster(50., .8) * .42);
    aus = vec4(blau * mix(.3, 1., frei()) * a, a); return;
  }
  vec3 n = normalize(wn), v = normalize(auge - wp), h = normalize(v + sonne);
  float d = max(dot(n, sonne), 0.) * frei();
  vec3 himmel = mix(vec3(.30, .31, .32), vec3(.62, .66, .68), n.z * .5 + .5) + .14 * max(dot(n, v), 0.);
  // Aufdruck auf den breiten Seiten der Akkus, feld ist Anfang und Groesse in y und z
  vec3 grund = farbe; if (druck > 0. && abs(on.x) > .9) { vec2 q = (op.yz - feld.xy) / feld.zw; if (on.x > 0.) q.y = 1. - q.y; grund = texture(etikett, q).rgb; }
  float glanz = .05; if (klebe.w > 0.) { vec4 k = aufkleber(); grund = mix(grund, k.rgb, k.a); glanz += .1 * k.a; }
  vec3 c = grund * (himmel + d * vec3(.95, .92, .86)) + vec3(glanz) * pow(max(dot(n, h), 0.), 28.) * d + vec3(.03) * pow(1. - max(dot(n, v), 0.), 4.);
  aus = vec4(mix(12.92 * c, 1.055 * pow(max(c, vec3(0.)), vec3(1. / 2.4)) - .055, step(.0031308, c)), 1.) * deckung;
}`;
  const DECKEL = ['deckel', 'logo', 'akkueinsatz', 'akkus', 'akkus_hinten', 'fachdeckel'], INHALT = ['whoop', 'ladegeraet', 'akkus', 'akkus_hinten', 'vorrat'], AKKUS = ['akkus', 'akkus_hinten', 'vorrat'];
  const BOX = ['unterteil', 'deckel'], TEILE = ['verschluss', 'akkueinsatz', 'fachdeckel', 'fachdeckel_unten', 'whoopeinsatz'];
  const FOV = .5, AUF = 1.88, RIEGEL_AUF = 1.75, FACH_AUF = 1.9, BODEN = 330;

  function programm(gl, vs, fs) {
    const shader = (t, q) => { const s = gl.createShader(t); gl.shaderSource(s, q); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const prog = gl.createProgram(); gl.attachShader(prog, shader(gl.VERTEX_SHADER, vs)); gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    return prog;
  }
  // Netz aus bausteine.js in die Grafikkarte laden, jedes nur einmal
  function hoch(gl, karteien, netz) {
    if (karteien.has(netz)) return karteien.get(netz);
    const puffer = (ziel, d) => { const b = gl.createBuffer(); gl.bindBuffer(ziel, b); gl.bufferData(ziel, d, gl.STATIC_DRAW); return b; }, pb = puffer(gl.ARRAY_BUFFER, netz.P), nb = puffer(gl.ARRAY_BUFFER, netz.N);
    const g = { min: netz.min, max: netz.max, stuecke: netz.teile.map(({ I, farbe, deckung = 1 }) => {
      const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, pb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, nb); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.BYTE, true, 0, 0);
      puffer(gl.ELEMENT_ARRAY_BUFFER, I); gl.bindVertexArray(null);
      return { vao, anzahl: I.length, typ: I instanceof Uint16Array ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT, farbe, deckung };
    }) };
    karteien.set(netz, g); return g;
  }

  // verdeckt(): Breite in Pixeln, die rechts von der schwebenden Auswahl verdeckt ist
  window.Betrachter = function (canvas, verdeckt = () => 0) {
    const gl = canvas.getContext('webgl2', { antialias: true, alpha: true });
    if (!gl) return null;
    const prog = programm(gl, VS, FS);
    gl.useProgram(prog); const u = {}; for (const n of ['kamera', 'modell', 'licht', 'farbe', 'auge', 'sonne', 'schatten', 'boden', 'etikett', 'feld', 'druck', 'deckung', 'sticker', 'klebe']) u[n] = gl.getUniformLocation(prog, n);
    const SM = 2048, karte = gl.createTexture(), leer = gl.createTexture(), fb = gl.createFramebuffer();
    for (const [t, g] of [[karte, SM], [leer, 1]]) { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, g, g, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); for (const [k, w] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, w); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, karte, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    const druckbild = gl.createTexture(), scharf = gl.getExtension('EXT_texture_filter_anisotropic'), stickerbild = gl.createTexture(); let bedruckt = false, beklebt = null; gl.uniform1i(u.etikett, 1); gl.uniform1i(u.sticker, 2); gl.uniform1f(u.deckung, 1);
    const netze = new WeakMap();
    const bodenVao = gl.createVertexArray(); gl.bindVertexArray(bodenVao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null); gl.vertexAttrib3f(1, 0, 0, 1);

    const START = { gier: .62, nick: .62, zoom: 1 }, kam = { ...START };
    let szene = null, offen = 1, ziel = 1, inhalt = true, farben = { box: '#8b9498', teile: '#1f6fd6', logo: '#eceeed' }, bild = 0, zuletzt = 0;
    const ruhig = matchMedia('(prefers-reduced-motion: reduce)');
    // Erst oeffnet der Verschluss, dann der Deckel
    const weich = t => t * t * (3 - 2 * t), stufe = (a, b) => weich(Math.min(1, Math.max(0, (offen - a) / (b - a))));
    function lagen(s) {
      const d = drehung(s.achsen.scharnier, AUF * stufe(.25, 1)), r = drehung(s.achsen.riegel, RIEGEL_AUF * stufe(0, .4)), i = I();
      // Zeigt die Box ihren Inhalt, klappt der Deckel des Akkufachs nach aussen, sonst liegen die Akkus verdeckt darunter
      const f = s.achsen.fach && inhalt ? drehung(s.achsen.fach, FACH_AUF * stufe(.7, 1)) : i;
      return n => DECKEL.includes(n) ? d : n === 'verschluss' ? r : n === 'fachdeckel_unten' ? f : i;
    }
    // Abstand so waehlen, dass die Box in geschlossener und offener Lage ins Bild passt
    function rahmen(s, seite, frei, breit, rechts, hoch, hinten, auf) {
      const d = drehung(s.achsen.scharnier, auf ? AUF : 0), ecken = [];
      for (const n of BOX) { const g = s.koerper[n], m = n === 'deckel' ? d : I(); for (let e = 0; e < 8; e++) { const p = [0, 1, 2].map(k => e >> k & 1 ? g.max[k] : g.min[k]); ecken.push([0, 1, 2].map(k => m[k] * p[0] + m[4 + k] * p[1] + m[8 + k] * p[2] + m[12 + k])); } }
      const mitte = [0, 1, 2].map(k => (Math.min(...ecken.map(e => e[k])) + Math.max(...ecken.map(e => e[k]))) / 2), t = Math.tan(FOV / 2); let ab = 0;
      for (const e of ecken) { const v = minus(e, mitte); ab = Math.max(ab, punkt(v, hinten) + Math.abs(punkt(v, rechts)) / (t * seite * breit * .9), punkt(v, hinten) + Math.abs(punkt(v, hoch)) / (t * frei * .92)); }
      return [mitte, ab];
    }
    const neu = () => { if (!bild) bild = requestAnimationFrame(zeichne); };
    function zeichne(zeit) {
      bild = 0; if (!szene) return;
      const dt = Math.min(50, zeit - zuletzt || 16); zuletzt = zeit;
      if (offen !== ziel) { const s = ruhig.matches ? 1 : dt / 1300; offen = offen < ziel ? Math.min(ziel, offen + s) : Math.max(ziel, offen - s); }
      const dpr = Math.min(2, devicePixelRatio || 1), b = Math.max(1, Math.round(canvas.clientWidth * dpr)), h = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== b || canvas.height !== h) { canvas.width = b; canvas.height = h; }
      const cn = Math.cos(kam.nick), hinten = [cn * Math.sin(kam.gier), -cn * Math.cos(kam.gier), Math.sin(kam.nick)], rechts = norm(kreuz([0, 0, 1], hinten)), hoch = kreuz(hinten, rechts);
      // Unten bleibt Platz fuer die Knopfleiste, am Handy oben auch fuer den Titel
      const ch = Math.max(1, canvas.clientHeight), unten = Math.min(.4, 84 / ch), schmal = canvas.clientWidth <= 860, oben = schmal ? 34 / ch : 0, frei = 1 - unten - oben, breit = 1 - Math.min(.7, verdeckt() / Math.max(1, canvas.clientWidth));
      const [m0, a0] = rahmen(szene, b / h, frei, breit, rechts, hoch, hinten, false), [m1, a1] = rahmen(szene, b / h, frei, breit, rechts, hoch, hinten, true), t = stufe(.1, 1);
      const abstand = mische(a0, a1, t) / kam.zoom / (schmal ? 1.2 : 1), mitte = m0.map((x, i) => mische(x, m1[i], t) - hoch[i] * abstand * Math.tan(FOV / 2) * (unten - oben) + rechts[i] * abstand * Math.tan(FOV / 2) * b / h * (1 - breit)), auge = mitte.map((x, i) => x + hinten[i] * abstand);
      const kamera = mal(perspektive(FOV, b / h, Math.max(5, abstand - 400), abstand + 900), blick(auge, mitte)), sonne = norm([-.45, -.5, 1]);
      const licht = mal(parallel(190, 10, 900), blick([0, 1, 2].map(i => sonne[i] * 450 + (i === 2 ? 30 : 0)), [0, 0, 30])), lage = lagen(szene);
      const alle = (mat, farbig, klar = false) => { gl.uniformMatrix4fv(u.kamera, false, mat); for (const [n, g] of Object.entries(szene.koerper)) { if (!inhalt && INHALT.includes(n)) continue; gl.uniformMatrix4fv(u.modell, false, lage(n)); const aufdruck = farbig && bedruckt && AKKUS.includes(n); gl.uniform1f(u.druck, aufdruck ? 1 : 0); if (aufdruck) gl.uniform4f(u.feld, g.min[1], g.min[2], g.max[1] - g.min[1], g.max[2] - g.min[2]); gl.uniform4f(u.klebe, ...(farbig && beklebt && n === 'deckel' ? [g.max[2], ...beklebt, 1] : [0, 0, 0, 0])); const f = BOX.includes(n) ? linear(farben.box) : TEILE.includes(n) ? linear(farben.teile) : n === 'logo' ? linear(farben.logo) : null; for (const s of g.stuecke) { if (s.deckung < 1 !== klar) continue; gl.uniform1f(u.deckung, s.deckung); if (farbig) gl.uniform3fv(u.farbe, f ? (BOX.includes(n) && !Math.max(...s.farbe) ? f.map(x => x * .22) : f) : s.farbe); gl.bindVertexArray(s.vao); gl.drawElements(gl.TRIANGLES, s.anzahl, s.typ, 0); } } };
      gl.uniformMatrix4fv(u.licht, false, licht); gl.uniform3fv(u.sonne, sonne); gl.uniform3fv(u.auge, auge); gl.uniform1f(u.boden, 0);
      gl.bindTexture(gl.TEXTURE_2D, leer); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, SM, SM); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2); alle(licht, false); gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, karte); gl.viewport(0, 0, b, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); alle(kamera, true);
      const z = szene.koerper.unterteil.min[2] - .1; gl.uniformMatrix4fv(u.modell, false, [BODEN, 0, 0, 0, 0, BODEN, 0, 0, 0, 0, 1, 0, 0, 0, z, 1]); gl.uniform1f(u.boden, BODEN); gl.uniform4f(u.klebe, 0, 0, 0, 0); gl.enable(gl.BLEND); gl.bindVertexArray(bodenVao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      // Klarer Kunststoff zuletzt, damit alles dahinter durchscheint
      gl.uniform1f(u.boden, 0); gl.depthMask(false); alle(kamera, true, true); gl.depthMask(true); gl.uniform1f(u.deckung, 1); gl.disable(gl.BLEND); gl.bindVertexArray(null);
      if (offen !== ziel) neu(); else zuletzt = 0;
    }

    const finger = new Map(), grenze = () => { kam.nick = Math.min(1.5, Math.max(.05, kam.nick)); kam.zoom = Math.min(5, Math.max(.6, kam.zoom)); neu(); };
    canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); finger.set(e.pointerId, [e.clientX, e.clientY]); });
    canvas.addEventListener('pointermove', e => {
      const alt = finger.get(e.pointerId); if (!alt) return; const jetzt = [e.clientX, e.clientY];
      if (finger.size === 1) { kam.gier -= (jetzt[0] - alt[0]) * .008; kam.nick += (jetzt[1] - alt[1]) * .008; }
      else { const [, o] = [...finger].find(([id]) => id !== e.pointerId), weit = p => Math.hypot(p[0] - o[0], p[1] - o[1]); kam.zoom *= weit(jetzt) / Math.max(1, weit(alt)); }
      finger.set(e.pointerId, jetzt); grenze();
    });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(n, e => finger.delete(e.pointerId));
    canvas.addEventListener('wheel', e => { e.preventDefault(); kam.zoom *= Math.exp(-e.deltaY * (e.deltaMode ? .04 : .0012)); grenze(); }, { passive: false });
    canvas.addEventListener('keydown', e => { const t = { ArrowLeft: ['gier', .12], ArrowRight: ['gier', -.12], ArrowUp: ['nick', .1], ArrowDown: ['nick', -.1] }[e.key]; if (t) kam[t[0]] += t[1]; else if (e.key === '+') kam.zoom *= 1.15; else if (e.key === '-') kam.zoom /= 1.15; else return; e.preventDefault(); grenze(); });
    new ResizeObserver(neu).observe(canvas);

    function lade(einheit, ziel, bild) {
      gl.activeTexture(gl.TEXTURE0 + einheit); gl.bindTexture(gl.TEXTURE_2D, ziel); gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, bild); gl.generateMipmap(gl.TEXTURE_2D);
      for (const [k, w] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, w);
      if (scharf) gl.texParameterf(gl.TEXTURE_2D, scharf.TEXTURE_MAX_ANISOTROPY_EXT, 8); gl.activeTexture(gl.TEXTURE0);
    }
    return {
      zeige(koerper, achsen) { szene = { achsen, koerper: Object.fromEntries(Object.entries(koerper).map(([n, g]) => [n, hoch(gl, netze, g)])) }; neu(); },
      etikett(bild) { lade(1, druckbild, bild); bedruckt = true; neu(); },
      // Bild aus sticker.js und Mitte des Stickers innen, ohne Bild ist der Deckel wieder blank
      sticker(bild, mitte) { if (bild) lade(2, stickerbild, bild); beklebt = bild ? mitte : null; neu(); },
      klappe(auf) { ziel = auf ? 1 : 0; neu(); },
      inhalt(an) { inhalt = an; neu(); },
      farben(f) { farben = f; neu(); },
      zurueck() { Object.assign(kam, START); neu(); },
    };
  };

  // Aufdruck der Akkus, selbst gezeichnet nach Produktfotos: LAVA II gruen-gelb, die erste LAVA-Reihe orange-schwarz.
  // Das Bild zeigt eine breite Seite von der Steckerspitze links bis zum Ende rechts
  window.Etikett = function ({ kapazitaet, reihe, masse_modell: [hoehe, lang] }) {
    const M = 16, W = Math.round(lang * M), H = Math.round(hoehe * M), c = document.createElement('canvas'), k = c.getContext('2d'); c.width = W; c.height = H;
    const neu = reihe === 'LAVA II', rate = neu ? 95 : kapazitaet === 260 ? 80 : 75, wh = (Math.round(kapazitaet * .38) / 100).toFixed(2), F = '"Box Mix", "Liberation Sans", Arial, sans-serif';
    let keim = 7; const zufall = () => (keim = keim * 16807 % 2147483647) / 2147483647;
    const form = (p, f) => { k.beginPath(); p.forEach(([x, y], i) => i ? k.lineTo(x, y) : k.moveTo(x, y)); k.closePath(); if (f) { k.fillStyle = f; k.fill(); } };
    const schrift = (t, x, y, g, f, { rand, dick = 0, breit } = {}) => { k.font = 'italic 700 ' + g + 'px ' + F; k.lineJoin = 'round'; if (rand) { k.strokeStyle = rand; k.lineWidth = dick; k.strokeText(t, x, y, breit); } if (f) { k.fillStyle = f; k.fillText(t, x, y, breit); } return Math.min(breit || 1e9, k.measureText(t).width); };
    k.fillStyle = '#17191b'; k.fillRect(0, 0, W, H); k.fillStyle = neu ? '#26292c' : '#e6e6e0'; k.fillRect(0, 0, 4 * M, H);
    // Kappe mit Herstellernamen
    k.fillStyle = '#1b1d1f'; k.fillRect(4 * M, 0, 9 * M, H); k.save(); k.translate(8.6 * M, H / 2); k.rotate(-Math.PI / 2); k.textAlign = 'center'; k.textBaseline = 'middle'; k.font = '700 ' + H * .185 + 'px Arial, sans-serif'; k.fillStyle = neu ? '#5fc437' : '#d9722c'; k.fillText('BETAFPV', 0, 0); k.restore();
    // Ab hier zaehlen x und y im bedruckten Feld
    const x0 = 13.3 * M, y0 = .8 * M, w = W - x0 - 1 * M, h = H - 2 * y0; k.save(); k.translate(x0, y0); k.beginPath(); k.rect(0, 0, w, h); k.clip();
    const p = l => l.map(([x, y]) => [x * w, y * h]), g = k.createLinearGradient(0, h, w * .55, 0);
    if (neu) {
      g.addColorStop(0, '#f6f01a'); g.addColorStop(.3, '#c9ec1c'); g.addColorStop(.62, '#7fdc3a'); g.addColorStop(1, '#f6f01a'); k.fillStyle = g; k.fillRect(0, 0, w, h);
      form(p([[.3, .3], [.4, 0], [.68, 0], [.5, .42], [.42, .55]]), '#f6f01a');
      const karo = l => { k.save(); form(p(l)); k.clip(); k.fillStyle = '#141614'; k.fillRect(0, 0, w, h); const a = h * .15; for (let r = -1; r < 9; r++) for (let s = -6; s < w / a / 1.5 + 4; s++) if ((r + s) % 2 === 0) { const x = s * a * 1.5 + r * a * .55, y = r * a; form([[x + a * .1, y], [x + a * 1.35, y + a * .12], [x + a * 1.75, y + a], [x + a * .5, y + a * .9]], ['#5cb531', '#79cf3c', '#4a9b2b'][(r * 7 + s * 3 + 90) % 3]); } k.restore(); };
      karo([[0, 0], [.42, 0], [.33, .1], [.27, .06], [.2, .2], [.13, .12], [.05, .42], [0, .5]]);
      karo([[.38, 1], [.43, .78], [.49, .72], [.52, .5], [.6, .44], [.53, .3], [.64, 0], [1, 0], [1, .55], [.93, .72], [1, .8], [1, 1]]);
      form(p([[.93, .7], [1, .52], [1, .9]]), '#f6f01a');
      for (const l of [[[.02, .2], [.1, .1], [.16, .2], [.27, .05], [.36, .2], [.43, .3], [.46, .5], [.56, .4], [.63, .42]], [[.78, .42], [.85, .2], [.9, .28], [.98, .08]]]) for (const [f, d] of [['#141614', .05], ['#fff', .024]]) { k.beginPath(); p(l).forEach(([x, y], i) => i ? k.lineTo(x, y) : k.moveTo(x, y)); k.strokeStyle = f; k.lineWidth = h * d; k.stroke(); }
      for (const [x, y] of [[.6, .06], [.5, .74], [.9, .4]]) form([[0, 0], [.17, -.06], [.12, .06], [.22, .06], [.02, .26], [.08, .12], [-.02, .13]].map(([a, b]) => [x * w + a * h, y * h + b * h]), '#f6f01a');
      const b = schrift(String(kapazitaet), .05 * w, .62 * h, h * .46, '#111', { rand: '#d9f03a', dick: h * .07 });
      schrift(rate + 'C', .06 * w + b, .42 * h, h * .22, '#111'); schrift('mAh', .06 * w + b, .62 * h, h * .17, '#111'); schrift('LiHV  3.8V  ' + wh + 'Wh', .05 * w, .88 * h, h * .175, '#111', { breit: w * .4 });
      k.beginPath(); k.ellipse(.76 * w, .66 * h, .2 * w, .22 * h, -.1, 0, 7); k.strokeStyle = '#f6f01a'; k.lineWidth = h * .025; k.stroke();
      const wort = (f, r, d) => { let x = .57 * w; k.save(); for (const [z, y, s] of [['L', .86, .62], ['A', .8, .64], ['V', .82, .78], ['A', .66, .66]]) { const b = schrift(z, x, y * h, h * s, f, r ? { rand: r, dick: h * d } : {}); x += b * .86; } k.restore(); };
      wort('#fff', '#fff', .2); k.save(); k.translate(h * .02, h * .025); wort('#111', '#111', .12); k.restore(); wort('#f6ee1a', '', 0);
    } else {
      g.addColorStop(0, '#f08a2c'); g.addColorStop(.5, '#ee4a1e'); g.addColorStop(1, '#f0702a'); k.fillStyle = g; k.fillRect(0, 0, w, h);
      // Erstarrte Lava: schwarze Schollen mit gluehenden Fugen
      k.save(); form(p([[0, 0], [.22, 0], [1, .5], [1, 1], [.68, 1], [0, .42]])); k.clip(); const a = h * .24;
      for (let r = -1; r < 6; r++) for (let s = -1; s < w / a + 1; s++) { const x = (s + r % 2 * .5) * a, y = r * a * .86, n = 7; form(Array.from({ length: n }, (_, i) => { const t = i / n * 6.283, q = a * (.42 + zufall() * .16); return [x + Math.cos(t) * q * 1.12, y + Math.sin(t) * q]; }), '#17110e'); }
      k.restore(); form(p([[.2, 0], [.3, .06], [.72, .7], [.6, .86], [.2, .5]]), '#17110ecc');
      for (let i = 0; i < 12; i++) form(p([[i * .045 - .06, 1], [i * .045 - .035, 1], [i * .045 + .045, .62], [i * .045 + .02, .62]]), '#17110e');
      form(p([[0, .4], [.46, .8], [.46, 1.02], [0, .62]]), '#e8331c');
      const dreh = Math.atan2(.4 * h, .46 * w); k.save(); k.translate(.012 * w, .585 * h); k.rotate(dreh); schrift('LiHV ' + rate + 'C 3.8V ' + wh + 'Wh', 0, 0, h * .15, '#fff', { breit: w * .43 }); k.restore();
      k.save(); k.translate(.23 * w, .5 * h); k.rotate(dreh * .55); let x = 0; for (const [z, s] of [['L', .56], ['A', .56], ['V', .72], ['A', .56]]) { const b = schrift(z, x, z === 'V' ? h * .1 : 0, h * s, '#17110e', { rand: '#ef7a2a', dick: h * .07 }); schrift(z, x, z === 'V' ? h * .1 : 0, h * s, '#17110e'); x += b * .9; } k.restore();
      k.textAlign = 'right'; schrift(String(kapazitaet), .97 * w, .4 * h, h * .42, '#fff'); schrift('mAh', .98 * w, .56 * h, h * .15, '#fff'); k.textAlign = 'left';
    }
    k.restore(); return c;
  };

  // Kleine drehende Symbole der Druckteile. Ein gemeinsamer WebGL-Kontext malt alle nacheinander in 2D-Flaechen.
  const SYMBOL_FS = `#version 300 es
precision highp float; in vec3 wn, wp; in vec4 lp; out vec4 aus; uniform vec3 farbe; uniform float halb;
void main(){
  vec3 n = normalize(wn); float d = max(dot(n, normalize(vec3(-.45, -.6, .9))), 0.), s = max(dot(n, normalize(vec3(.8, -.5, .2))), 0.);
  vec3 c = farbe * (.42 + .75 * d + .22 * s) * mix(.38, 1.15, smoothstep(-1.1, .95, wp.z / halb)) + vec3(.02);
  aus = vec4(mix(12.92 * c, 1.055 * pow(max(c, vec3(0.)), vec3(1. / 2.4)) - .055, step(.0031308, c)), 1.);
}`;
  window.Symbole = function () {
    const G = 144, flaeche = document.createElement('canvas'); flaeche.width = flaeche.height = G;
    const gl = flaeche.getContext('webgl2', { antialias: true, alpha: true }); if (!gl) return null;
    const prog = programm(gl, VS, SYMBOL_FS), u = {}; gl.useProgram(prog);
    for (const n of ['kamera', 'modell', 'licht', 'farbe', 'halb']) u[n] = gl.getUniformLocation(prog, n);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.viewport(0, 0, G, G); gl.clearColor(0, 0, 0, 0); gl.uniformMatrix4fv(u.licht, false, I());
    const netze = new WeakMap(), ruhig = matchMedia('(prefers-reduced-motion: reduce)'), NEIGUNG = .85, RUNDE = 8000, STAHL = [.5, .53, .56];
    let liste = [], farben = { box: '#8b9498', teile: '#1f6fd6' }, bild = 0, letzte = 0;
    const neu = () => { if (!bild) bild = requestAnimationFrame(male); };
    const blickfeld = new IntersectionObserver(es => { for (const e of es) { const s = liste.find(x => x.canvas === e.target); if (s) s.da = e.isIntersecting; } neu(); });
    function male(zeit) {
      bild = 0; const da = liste.filter(s => s.da && s.netz); if (!da.length) return;
      // 30 Bilder je Sekunde reichen fuer die kleinen Symbole
      if (zeit - letzte > 30 || ruhig.matches) {
        letzte = zeit; const w = ruhig.matches ? .6 : zeit / RUNDE * 2 * Math.PI, cn = Math.cos(NEIGUNG), sn = Math.sin(NEIGUNG);
        for (const s of da) {
          const { min, max } = s.netz, mitte = min.map((x, i) => (x + max[i]) / 2), r = Math.hypot(max[0] - min[0], max[1] - min[1]) / 2, h = (max[2] - min[2]) / 2, weit = s.weit || Math.max(r, r * sn + h * cn) * 1.06;
          // Deckel und Einsatz zeigen mit der Innenseite nach oben, wie sie gedruckt werden
          const kopf = ['deckel', 'akkueinsatz', 'fachdeckel'].includes(s.art) ? drehung([[0, 0, 0], [1, 0, 0]], Math.PI) : I(), hin = I(); for (let i = 0; i < 3; i++) hin[12 + i] = -mitte[i];
          gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
          gl.uniformMatrix4fv(u.kamera, false, mal(parallel(weit, 1, 2000), blick([0, -cn * 1000, sn * 1000], [0, 0, 0])));
          gl.uniformMatrix4fv(u.modell, false, mal(drehung([[0, 0, 0], [0, 0, 1]], w), mal(kopf, hin)));
          // Tiefe Stellen dunkler, damit man die Faecher ohne Schattenwurf erkennt
          gl.uniform1f(u.halb, s.art === 'schraube' ? 9 : h);
          gl.uniform3fv(u.farbe, s.art === 'schraube' ? STAHL : linear(BOX.includes(s.art) ? farben.box : farben.teile));
          for (const x of s.netz.stuecke) { gl.bindVertexArray(x.vao); gl.drawElements(gl.TRIANGLES, x.anzahl, x.typ, 0); }
          const c = s.canvas.getContext('2d'); c.clearRect(0, 0, G, G); c.drawImage(flaeche, 0, 0);
        }
      }
      if (!ruhig.matches) neu();
    }
    ruhig.addEventListener('change', neu);
    return {
      // neue: [{ canvas, netz, art, weit? }]
      zeige(neue, f) {
        const da = new Set(liste.filter(s => s.da).map(s => s.canvas)); blickfeld.disconnect(); farben = f;
        liste = neue.map(s => ({ ...s, da: da.has(s.canvas), netz: hoch(gl, netze, s.netz) })); for (const s of liste) blickfeld.observe(s.canvas); neu();
      },
      farben(f) { farben = f; neu(); },
    };
  };
})();
