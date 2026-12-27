(function () {
  'use strict';
  const BASIS = 'webseite/', $ = id => document.getElementById(id);
  const zahl = (x, n = 1) => x.toLocaleString('de-DE', { maximumFractionDigits: n });
  const el = (tag, eig = {}, ...kinder) => { const e = Object.assign(document.createElement(tag), eig); e.append(...kinder); return e; };
  const TEILE = { unterteil: 'Unterteil', deckel: 'Deckel', verschluss: 'Verschluss', akkueinsatz: 'Akkueinsatz', fachdeckel: 'Deckel fürs Ersatzteilfach' };
  const TEST = { teststueck: 'Schienenstück', test_einsatz: 'Kurzer Akkueinsatz' };
  const FARBEN = {
    box: [['Petrol', '#37525a'], ['Schwarz', '#25282a'], ['Grau', '#8b9498'], ['Weiß', '#eceeed'], ['Rot', '#b3261e'], ['Blau', '#24569c']],
    teile: [['Orange', '#f07a2a'], ['Gelb', '#f2c12e'], ['Grün', '#4c9a4a'], ['Weiß', '#eceeed'], ['Grau', '#8b9498'], ['Schwarz', '#25282a']],
  };
  const wahl = { drohne: 'air65', ladegeraet: 'betafpv', akku: 'lava2-320' }, farbe = { box: FARBEN.box[0][1], teile: FARBEN.teile[0][1] };
  let daten, box, auf = true, betrachter = null;
  try { betrachter = Betrachter($('leinwand')); } catch (e) { console.error(e); }

  const finde = (liste, id) => daten[liste].find(x => x.id === id);
  const testdatei = (n, akku) => `teststueck/${n}-akku-${akku.masse_modell[2].toFixed(1).replace('.', '-')}mm.stl`;
  const dateiname = n => `whoopbox-${box.id}-${n}.stl`;

  function ausAdresse() {
    const p = new URLSearchParams(location.hash.slice(1));
    for (const [k, l] of [['drohne', 'drohnen'], ['ladegeraet', 'ladegeraete'], ['akku', 'akkus']]) if (finde(l, p.get(k))) wahl[k] = p.get(k);
  }
  function auswahl(gruppe, id, ...inhalt) {
    return el('label', {}, el('input', { type: 'radio', name: gruppe, value: id, onchange() { wahl[gruppe] = id; history.replaceState(null, '', '#' + new URLSearchParams(wahl)); zeige(); } }), ...inhalt);
  }
  function aufbauen() {
    const klein = { air65: 'Rahmen 65 mm', air75: 'Rahmen 75 mm', betafpv: '80 × 47 × 20 mm', vifly: '108 × 55 × 30 mm' };
    for (const [l, g] of [['drohnen', 'drohne'], ['ladegeraete', 'ladegeraet']]) $(l).append(...daten[l].map(x => auswahl(g, x.id, el('img', { src: BASIS + x.bild, alt: '' }), el('b', { textContent: x.name }), el('small', { textContent: klein[x.id] }))));
    for (const r of ['LAVA II', 'LAVA']) {
      const zeile = el('div', { className: 'chips' }, el('span', { textContent: r }));
      for (const a of daten.akkus.filter(a => a.reihe === r).sort((a, b) => a.kapazitaet - b.kapazitaet)) { const c = auswahl('akku', a.id, el('span', { textContent: a.kapazitaet })); c.firstChild.setAttribute('aria-label', a.name); zeile.append(c); }
      $('akkus').append(zeile);
    }
    for (const k of ['box', 'teile']) $('farbe-' + k).append(...FARBEN[k].map(([n, f], i) => {
      const e = el('input', { type: 'radio', name: 'farbe-' + k, checked: !i, onchange() { farbe[k] = f; betrachter && betrachter.farben(farbe); } }); e.style.setProperty('--f', f); e.setAttribute('aria-label', n); return el('label', { title: n }, e);
    }));
  }
  const zeileTeil = (titel, text, datei, name) => el('li', {}, el('div', {}, el('b', { textContent: titel }), el('small', { textContent: text })), el('a', { href: BASIS + datei, download: name, textContent: 'STL laden', ariaLabel: titel + ' als STL laden' }));

  function zeige() {
    box = daten.boxen.find(b => b.drohne === wahl.drohne && b.ladegeraet === wahl.ladegeraet && b.akku === wahl.akku);
    const d = finde('drohnen', box.drohne), l = finde('ladegeraete', box.ladegeraet), a = finde('akkus', box.akku), [h, lang, dick] = a.masse_modell;
    for (const k in wahl) for (const e of document.getElementsByName(k)) e.checked = e.value === wahl[k];
    $('akkubild').src = BASIS + a.bild;
    $('akkutext').replaceChildren(el('b', { textContent: a.name }), `${zahl(lang)} × ${zahl(h)} × ${zahl(dick)} mm mit Stecker, ${a.herkunft === 'gemessen' ? 'nachgemessen' : 'noch nicht nachgemessen'}. Sechs Stück passen in die Box.`);
    $('name').textContent = `${d.name}, ${l.name}, 6 × ${a.name}`;
    $('masse').replaceChildren(...['Breite', 'Tiefe', 'Höhe'].map((n, i) => el('div', {}, el('dt', { textContent: n }), el('dd', {}, zahl(box.aussen[i], 0), el('small', { textContent: ' mm' })))));
    const hinweise = ['Die Box ist noch nicht probegedruckt. Fang mit dem Teststück an.'];
    if (a.herkunft !== 'gemessen') hinweise.push(`Die Maße des ${a.name} sind aus Herstellerangaben hochgerechnet. Miss deinen Akku nach, bevor du druckst.`);
    if (d.id === 'air75') hinweise.push('Ringe und Haube des Air75 sind angenommen, nur der Motorabstand stammt vom Hersteller.');
    if (l.id === 'vifly') hinweise.push('Die Lage der Buchsen am VIFLY ist aus einem Foto geschätzt. Vergleich die Kabelöffnung mit deinem Gerät.');
    $('hinweise').replaceChildren(...hinweise.map(t => el('li', { textContent: t })));
    $('teile').replaceChildren(...Object.entries(TEILE).map(([n, t]) => { const x = box.teile[n]; return zeileTeil(t, `${x.groesse.map(g => zahl(g, 0)).join(' × ')} mm, ${x.druck.walls} Wände, ${x.druck.infill} % Füllung`, x.datei, dateiname(n)); }));
    $('test').replaceChildren(...Object.entries(TEST).map(([n, t]) => zeileTeil(t, `Für Akkus mit ${zahl(dick)} mm Dicke`, testdatei(n, a), n + '.stl')));
    $('zipstatus').textContent = 'ZIP mit fünf Bauteilen und dem Teststück';
    lade();
  }
  function lade() {
    if (!betrachter) return ersatz();
    const langsam = setTimeout(() => { $('status').textContent = 'Modell wird geladen …'; }, 250), diese = box;
    betrachter.zeige(Object.fromEntries(Object.entries(box.szene).map(([n, p]) => [n, BASIS + p])), box.achsen)
      .then(() => { if (diese === box) $('status').textContent = ''; }, e => { console.error(e); if (diese === box) $('status').textContent = 'Das 3D-Modell ließ sich nicht laden. Prüf die Verbindung und wähl die Box noch einmal.'; })
      .finally(() => clearTimeout(langsam));
  }
  // Ohne WebGL zeigt die Seite die fertigen Bilder der Grundversion mit dem LAVA II 320
  function ersatz() {
    const g = daten.boxen.find(b => b.drohne === box.drohne && b.ladegeraet === box.ladegeraet && b.akku_typ === 2);
    $('leinwand').hidden = true; $('ersatzbild').hidden = false; $('ersatzbild').src = BASIS + (auf ? g.bild_offen : g.bild_zu);
    $('status').textContent = 'Dein Browser zeigt kein 3D, deshalb siehst du ein festes Bild.';
  }

  // ZIP ohne Kompression
  const CRC = new Uint32Array(256).map((_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ n >>> 1 : n >>> 1; return n; });
  function zip(dateien) {
    const teile = [], verz = []; let pos = 0;
    for (const [name, inhalt] of dateien) {
      const n = new TextEncoder().encode(name); let c = -1; for (const b of inhalt) c = CRC[(c ^ b) & 255] ^ c >>> 8; c = ~c >>> 0;
      const kopf = new DataView(new ArrayBuffer(30)), v = new DataView(new ArrayBuffer(46));
      kopf.setUint32(0, 0x04034b50, true); v.setUint32(0, 0x02014b50, true); v.setUint16(4, 20, true);
      for (const [x, o] of [[kopf, 4], [v, 6]]) { x.setUint16(o, 20, true); x.setUint16(o + 2, 0x800, true); x.setUint16(o + 8, 0x21, true); x.setUint32(o + 10, c, true); x.setUint32(o + 14, inhalt.length, true); x.setUint32(o + 18, inhalt.length, true); x.setUint16(o + 22, n.length, true); }
      v.setUint32(42, pos, true); teile.push(kopf, n, inhalt); verz.push(v, n); pos += 30 + n.length + inhalt.length;
    }
    const lang = verz.reduce((s, x) => s + x.byteLength, 0), e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, dateien.length, true); e.setUint16(10, dateien.length, true); e.setUint32(12, lang, true); e.setUint32(16, pos, true);
    return new Blob([...teile, ...verz, e], { type: 'application/zip' });
  }
  $('zip').onclick = async () => {
    const b = box, a = finde('akkus', b.akku), knopf = $('zip'); knopf.disabled = true; $('zipstatus').textContent = 'Dateien werden gepackt …';
    try {
      const liste = [...Object.keys(TEILE).map(n => [n + '.stl', b.teile[n].datei]), ...Object.keys(TEST).map(n => ['teststueck/' + n + '.stl', testdatei(n, a)])];
      const inhalt = await Promise.all(liste.map(async ([n, p]) => { const r = await fetch(BASIS + p); if (!r.ok) throw new Error(p + ' ' + r.status); return [n, new Uint8Array(await r.arrayBuffer())]; }));
      const url = URL.createObjectURL(zip(inhalt)), link = el('a', { href: url, download: `whoopbox-${b.id}.zip` }); document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
      $('zipstatus').textContent = `whoopbox-${b.id}.zip ist fertig.`;
    } catch (e) { console.error(e); $('zipstatus').textContent = 'Das hat nicht geklappt. Prüf die Verbindung und versuch es noch einmal.'; }
    knopf.disabled = false;
  };
  $('klappe').onclick = () => { auf = !auf; $('klappe').textContent = auf ? 'Deckel schließen' : 'Deckel öffnen'; betrachter ? betrachter.klappe(auf) : ersatz(); };
  $('inhalt').onchange = e => betrachter && betrachter.inhalt(e.target.checked);
  $('ansicht').onclick = () => betrachter && betrachter.zurueck();
  $('wahl').onsubmit = e => e.preventDefault();
  addEventListener('hashchange', () => { if (daten) { ausAdresse(); zeige(); } });

  fetch(BASIS + 'daten.json').then(r => { if (!r.ok) throw new Error('daten.json ' + r.status); return r.json(); }).then(d => { daten = d; ausAdresse(); aufbauen(); zeige(); }).catch(e => {
    console.error(e); $('status').textContent = location.protocol === 'file:' ? 'Die Seite braucht einen kleinen Webserver. Starte im Repo-Ordner: node werkzeuge/server.cjs' : 'Die Boxdaten ließen sich nicht laden. Lade die Seite neu.';
  });
})();
