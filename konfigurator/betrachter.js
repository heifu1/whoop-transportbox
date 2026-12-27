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
uniform mat4 kamera, modell, licht; out vec3 wn, wp; out vec4 lp;
void main(){ vec4 w = modell * vec4(p, 1.); wn = mat3(modell) * n; wp = w.xyz; lp = licht * vec4(w.xyz + normalize(wn) * .5, 1.); gl_Position = kamera * w; }`;
  const FS = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 wn, wp; in vec4 lp; out vec4 aus;
uniform vec3 farbe, auge, sonne; uniform sampler2DShadow schatten; uniform float boden;
float frei(){ vec3 q = lp.xyz / lp.w * .5 + .5; q.z -= .0008; float s = 0.; for (int x = -2; x <= 2; x++) for (int y = -2; y <= 2; y++) s += texture(schatten, q + vec3(vec2(x, y) * .0009, 0.)); return s / 25.; }
void main(){
  if (boden > 0.) { float a = (1. - frei()) * .26 * smoothstep(boden, boden * .55, length(wp.xy)); aus = vec4(vec3(.05, .1, .12) * a, a); return; }
  vec3 n = normalize(wn), v = normalize(auge - wp), h = normalize(v + sonne);
  float d = max(dot(n, sonne), 0.) * frei();
  vec3 himmel = mix(vec3(.30, .31, .32), vec3(.62, .66, .68), n.z * .5 + .5) + .14 * max(dot(n, v), 0.);
  vec3 c = farbe * (himmel + d * vec3(.95, .92, .86)) + vec3(.05) * pow(max(dot(n, h), 0.), 28.) * d + vec3(.03) * pow(1. - max(dot(n, v), 0.), 4.);
  aus = vec4(mix(12.92 * c, 1.055 * pow(max(c, vec3(0.)), vec3(1. / 2.4)) - .055, step(.0031308, c)), 1.);
}`;
  const DECKEL = ['deckel', 'akkueinsatz', 'akkus', 'fachdeckel'], INHALT = ['whoop', 'ladegeraet', 'akkus'];
  const BOX = ['unterteil', 'deckel'], TEILE = ['verschluss', 'akkueinsatz', 'fachdeckel'];
  const FOV = .5, AUF = 1.88, RIEGEL_AUF = 1.75;

  window.Betrachter = function (canvas) {
    const gl = canvas.getContext('webgl2', { antialias: true, alpha: true });
    if (!gl) return null;
    const shader = (t, q) => { const s = gl.createShader(t); gl.shaderSource(s, q); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const prog = gl.createProgram(); gl.attachShader(prog, shader(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog); const u = {}; for (const n of ['kamera', 'modell', 'licht', 'farbe', 'auge', 'sonne', 'schatten', 'boden']) u[n] = gl.getUniformLocation(prog, n);
    const SM = 2048, karte = gl.createTexture(), leer = gl.createTexture(), fb = gl.createFramebuffer();
    for (const [t, g] of [[karte, SM], [leer, 1]]) { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, g, g, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); for (const [k, w] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, w); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, karte, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    const netze = new Map();
    function netz(datei) {
      if (!netze.has(datei)) { const p = fetch(datei).then(r => { if (!r.ok) throw new Error(datei + ' ' + r.status); return r.arrayBuffer(); }).then(lies); p.catch(() => netze.delete(datei)); netze.set(datei, p); }
      return netze.get(datei);
    }
    function lies(ab) {
      const dv = new DataView(ab), jl = dv.getUint32(12, true), j = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 20, jl))), start = 28 + jl;
      const puffer = (a, ziel) => { const v = j.bufferViews[j.accessors[a].bufferView], b = gl.createBuffer(); gl.bindBuffer(ziel, b); gl.bufferData(ziel, new Uint8Array(ab, start + v.byteOffset, v.byteLength), gl.STATIC_DRAW); return b; };
      const prims = j.meshes[0].primitives, a = prims[0].attributes, pos = j.accessors[a.POSITION], pb = puffer(a.POSITION, gl.ARRAY_BUFFER), nb = puffer(a.NORMAL, gl.ARRAY_BUFFER);
      return { min: pos.min, max: pos.max, stuecke: prims.map(p => {
        const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, pb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, nb); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.BYTE, true, 4, 0);
        puffer(p.indices, gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null);
        const x = j.accessors[p.indices]; return { vao, anzahl: x.count, typ: x.componentType, farbe: j.materials[p.material].pbrMetallicRoughness.baseColorFactor.slice(0, 3) };
      }) };
    }
    const bodenVao = gl.createVertexArray(); gl.bindVertexArray(bodenVao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null); gl.vertexAttrib3f(1, 0, 0, 1);

    const START = { gier: .62, nick: .62, zoom: 1 }, kam = { ...START };
    let szene = null, offen = 1, ziel = 1, inhalt = true, farben = { box: '#37525a', teile: '#f07a2a' }, wunsch = 0, bild = 0, zuletzt = 0;
    const ruhig = matchMedia('(prefers-reduced-motion: reduce)');
    // Erst oeffnet der Verschluss, dann der Deckel
    const weich = t => t * t * (3 - 2 * t), stufe = (a, b) => weich(Math.min(1, Math.max(0, (offen - a) / (b - a))));
    function lagen(s) {
      const d = drehung(s.achsen.scharnier, AUF * stufe(.25, 1)), r = drehung(s.achsen.riegel, RIEGEL_AUF * stufe(0, .4)), i = I();
      return n => DECKEL.includes(n) ? d : n === 'verschluss' ? r : i;
    }
    // Abstand so waehlen, dass die Box in geschlossener und offener Lage ins Bild passt
    function rahmen(s, seite, rechts, hoch, hinten, auf) {
      const d = drehung(s.achsen.scharnier, auf ? AUF : 0), ecken = [];
      for (const n of BOX) { const g = s.koerper[n], m = n === 'deckel' ? d : I(); for (let e = 0; e < 8; e++) { const p = [0, 1, 2].map(k => e >> k & 1 ? g.max[k] : g.min[k]); ecken.push([0, 1, 2].map(k => m[k] * p[0] + m[4 + k] * p[1] + m[8 + k] * p[2] + m[12 + k])); } }
      const mitte = [0, 1, 2].map(k => (Math.min(...ecken.map(e => e[k])) + Math.max(...ecken.map(e => e[k]))) / 2), t = Math.tan(FOV / 2); let ab = 0;
      for (const e of ecken) { const v = minus(e, mitte); ab = Math.max(ab, punkt(v, hinten) + Math.abs(punkt(v, rechts)) / (t * seite * .9), punkt(v, hinten) + Math.abs(punkt(v, hoch)) / (t * .78)); }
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
      const [m0, a0] = rahmen(szene, b / h, rechts, hoch, hinten, false), [m1, a1] = rahmen(szene, b / h, rechts, hoch, hinten, true), t = stufe(.1, 1);
      const abstand = mische(a0, a1, t) / kam.zoom, mitte = m0.map((x, i) => mische(x, m1[i], t) - hoch[i] * abstand * .02), auge = mitte.map((x, i) => x + hinten[i] * abstand);
      const kamera = mal(perspektive(FOV, b / h, Math.max(5, abstand - 400), abstand + 900), blick(auge, mitte)), sonne = norm([-.45, -.5, 1]);
      const licht = mal(parallel(190, 10, 900), blick([0, 1, 2].map(i => sonne[i] * 450 + (i === 2 ? 30 : 0)), [0, 0, 30])), lage = lagen(szene);
      const alle = (mat, farbig) => { gl.uniformMatrix4fv(u.kamera, false, mat); for (const [n, g] of Object.entries(szene.koerper)) { if (!inhalt && INHALT.includes(n)) continue; gl.uniformMatrix4fv(u.modell, false, lage(n)); const f = BOX.includes(n) ? linear(farben.box) : TEILE.includes(n) ? linear(farben.teile) : null; for (const s of g.stuecke) { if (farbig) gl.uniform3fv(u.farbe, f || s.farbe); gl.bindVertexArray(s.vao); gl.drawElements(gl.TRIANGLES, s.anzahl, s.typ, 0); } } };
      gl.uniformMatrix4fv(u.licht, false, licht); gl.uniform3fv(u.sonne, sonne); gl.uniform3fv(u.auge, auge); gl.uniform1f(u.boden, 0);
      gl.bindTexture(gl.TEXTURE_2D, leer); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, SM, SM); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2); alle(licht, false); gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, karte); gl.viewport(0, 0, b, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); alle(kamera, true);
      const z = szene.koerper.unterteil.min[2] - .1; gl.uniformMatrix4fv(u.modell, false, [260, 0, 0, 0, 0, 260, 0, 0, 0, 0, 1, 0, 0, 0, z, 1]); gl.uniform1f(u.boden, 250); gl.enable(gl.BLEND); gl.bindVertexArray(bodenVao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disable(gl.BLEND); gl.bindVertexArray(null);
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

    return {
      async zeige(pfade, achsen) {
        const nr = ++wunsch, namen = Object.keys(pfade), g = await Promise.all(namen.map(n => netz(pfade[n])));
        if (nr !== wunsch) return false; szene = { achsen, koerper: Object.fromEntries(namen.map((n, i) => [n, g[i]])) }; neu(); return true;
      },
      klappe(auf) { ziel = auf ? 1 : 0; neu(); },
      inhalt(an) { inhalt = an; neu(); },
      farben(f) { farben = f; neu(); },
      zurueck() { Object.assign(kam, START); neu(); },
    };
  };
})();
