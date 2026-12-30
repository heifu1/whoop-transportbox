(function () {
  'use strict';
  const BASIS = 'webseite/', $ = id => document.getElementById(id);
  const zahl = (x, n = 1) => x.toLocaleString('en-US', { maximumFractionDigits: n });
  const el = (tag, eig = {}, ...kinder) => { const e = Object.assign(document.createElement(tag), eig); e.append(...kinder); return e; };
  // [title, file name in the download]
  const TEILE = { unterteil: ['Base', 'base'], deckel: ['Lid', 'lid'], verschluss: ['Latch', 'latch'], akkueinsatz: ['Battery holder', 'battery-holder'], fachdeckel: ['Spare parts lid', 'spare-parts-lid'], fachdeckel_unten: ['Lower spare parts lid', 'lower-spare-parts-lid'], whoopeinsatz: ['Air65 tray', 'air65-tray'] };
  // Without a charger the lower compartment is a box for more batteries
  const teil = n => n === 'fachdeckel_unten' && box.vorrat ? ['Battery box lid', 'battery-box-lid'] : TEILE[n];
  // The lower compartment only exists where the drone leaves enough room, the tray only if it is switched on
  const vorhanden = () => Object.fromEntries(Object.keys(TEILE).filter(n => n === 'fachdeckel_unten' ? box.teile[n] : n !== 'whoopeinsatz' || mitEinsatz()).map(n => [n, teil(n)]));
  const FARBEN = {
    box: [['Gray', '#8b9498'], ['Teal', '#37525a'], ['Black', '#25282a'], ['White', '#eceeed'], ['Red', '#b3261e'], ['Blue', '#24569c']],
    teile: [['Blue', '#1f6fd6'], ['Orange', '#f07a2a'], ['Yellow', '#f2c12e'], ['Green', '#4c9a4a'], ['White', '#eceeed'], ['Gray', '#8b9498'], ['Black', '#25282a']],
    logo: [['White', '#eceeed'], ['Black', '#25282a'], ['Blue', '#1f6fd6'], ['Orange', '#f07a2a'], ['Yellow', '#f2c12e'], ['Green', '#4c9a4a'], ['Red', '#b3261e']],
  };
  // The small batteries fit every drone, the large ones all but the Air65. BETAFPV calls the 680 too long for the Meteor65 Pro II
  const AKKUS = { klein: ['lava2-320', 'lava2-280', 'lava-260', 'lava-300'], gross: ['lava2-580', 'lava2-480', 'lava2-680', 'lava-450', 'lava-550'] }, FUER = { klein: 'all drones', gross: 'Meteor65, Air75 and Meteor75' };
  const passt = id => AKKUS.klein.includes(id) || wahl.drohne !== 'air65' && !(id === 'lava2-680' && wahl.drohne.startsWith('meteor65'));
  // Default battery of each drone, then the last one picked for it. The tray holds an Air65 in the boxes of the Air75 and Meteor75, it starts with the battery of the Air65
  const zuletzt = { air65: 'lava2-320', tray: 'lava2-320', meteor65pro2: 'lava2-480', 'meteor65pro2-o4': 'lava2-480', air75: 'lava2-580', meteor75pro2: 'lava2-580', 'meteor75pro2-o4': 'lava2-580' };
  let einsatz = false, doppelt = false;
  const mitEinsatz = () => einsatz && /75/.test(wahl.drohne), platz = () => mitEinsatz() ? 'tray' : wahl.drohne;
  const wahl = { drohne: 'air65', ladegeraet: 'betafpv', akku: 'lava2-320', schraube: 'm3x30' }, farbe = { box: FARBEN.box[0][1], teile: FARBEN.teile[0][1], logo: FARBEN.logo[0][1] };
  // Own logo on the lid: art is 'relief' (one layer deep) or 'farbe' (second filament), groesse is the share of the largest size that fits
  const logo = { bild: null, name: '', art: 'relief', groesse: .6, umkehren: false }; let praegung = null;
  const zweifarbig = () => logo.bild && logo.art === 'farbe';
  // Screws in the order shown. Each one has its own set of hinge and latch blocks.
  // 20 mm makes the latch only half as wide, 40 mm cuts a very long thread. Both work, 30 and 35 mm have neither problem
  const SCHRAUBEN = { Recommended: ['m3x30', 'm3x35', 'm4x30', 'm4x35'], Works: ['m3x20', 'm3x40', 'm4x20', 'm4x40'] };
  let netze = null, schraubenbilder = [];
  let daten, box, akku, schraube, auf = true, betrachter = null;
  let dreher = null;
  try { betrachter = Betrachter($('leinwand'), () => getComputedStyle($('wahl')).position === 'absolute' ? innerWidth - $('wahl').getBoundingClientRect().left : 0); dreher = Symbole(); } catch (e) { console.error(e); }

  const finde = (liste, id) => daten[liste].find(x => x.id === id);
  const dicke = () => akku.masse_modell[2].toFixed(1).replace('.', '-') + 'mm';
  const kennung = () => `whoop-box-${box.id}${mitEinsatz() ? '-with-tray' : ''}${doppelt ? '-two-layers' : ''}-${akku.id}-${schraube.id}`;

  function ausAdresse() {
    const p = new URLSearchParams(location.hash.slice(1));
    for (const [k, l] of [['drohne', 'drohnen'], ['ladegeraet', 'ladegeraete'], ['akku', 'akkus'], ['schraube', 'schrauben']]) if (finde(l, p.get(k))) wahl[k] = p.get(k);
    einsatz = p.get('einsatz') === 'air65'; doppelt = p.get('etagen') === '2'; if (!finde('akkus', p.get('akku'))) wahl.akku = zuletzt[platz()]; passend(); const k = Math.min(9999, Math.max(0, p.get('sticker') | 0)); keim = k;
  }
  const anker = () => '#' + new URLSearchParams({ ...wahl, ...(mitEinsatz() ? { einsatz: 'air65' } : {}), ...(doppelt ? { etagen: 2 } : {}), ...(keim ? { sticker: keim } : {}) });
  const merken = () => history.replaceState(null, '', anker());
  // Sticker bomb, just for fun and only in the preview. The number is in the link, so others see the same stickers. 0 is a clean box
  let keim = 0, klebezeit = 0;
  function kleben(warte = -1) {
    clearTimeout(klebezeit); $('sticker').checked = !!keim; $('mischen').hidden = !keim; if (!betrachter || !netze) return; if (!keim) return betrachter.sticker(null);
    // The one inside goes into the larger free corner between the batteries and the spare parts, in front of or behind the holder
    const { deckel: { halb }, akkus, akkus_hinten = akkus, akkueinsatz: e, fachdeckel } = netze, x = [akkus_hinten.max[0] + 2, fachdeckel.min[0] - 6], y = [[7 - halb[1], e.min[1] - 2], [e.max[1] + 2, halb[1] - 7]].sort((a, b) => b[1] - b[0] - a[1] + a[0])[0];
    const b = Sticker.bombe(keim, innerWidth <= 860 || innerHeight <= 500 ? 1024 : 2048, halb.map(h => h - 6), [x[1] - x[0], Math.min(45, y[1] - y[0])]), mitte = [(x[0] + x[1]) / 2, (y[0] + y[1]) / 2];
    // One after the other, or all at once when only the box has changed
    if (warte < 0 || matchMedia('(prefers-reduced-motion: reduce)').matches) { while (b.naechster()); return betrachter.sticker(b.bild, mitte); }
    betrachter.sticker(null); klebezeit = setTimeout(function weiter() { const mehr = b.naechster(); betrachter.sticker(b.bild, mitte); if (mehr) klebezeit = setTimeout(weiter, 130); }, warte);
  }
  const neueSticker = warte => { const alt = keim; while (keim === alt) keim = 1 + Math.random() * 9999 | 0; merken(); kleben(warte); };
  // Only batteries that fit the drone; going back to a drone brings its last battery back
  function passend() { if (passt(wahl.akku)) zuletzt[platz()] = wahl.akku; else wahl.akku = zuletzt[platz()]; }
  // First word slim, the rest bold italic
  const geteilt = n => { const i = n.indexOf(' ') + 1; return [n.slice(0, i), el('b', { textContent: n.slice(i) })]; };
  function auswahl(gruppe, id, ...inhalt) {
    return el('label', {}, el('input', { type: 'radio', name: gruppe, value: id, onchange() { wahl[gruppe] = id; if (gruppe === 'drohne') wahl.akku = zuletzt[platz()]; passend(); merken(); zeige(); } }), ...inhalt);
  }
  // Small picture of a battery: its label, tilted, with a dark edge below
  function akkubild(a) {
    const c = el('canvas', { width: 192, height: 108 }), k = c.getContext('2d'), e = Etikett(a), f = 176 / 86 / 16, b = e.width * f, h = e.height * f; c.setAttribute('aria-hidden', 'true');
    k.translate(96, 54); k.rotate(-.42); k.fillStyle = '#08090a'; k.fillRect(-b / 2 + 8, -h / 2 + 5, b - 8, h); k.imageSmoothingQuality = 'high'; k.drawImage(e, -b / 2, -h / 2, b, h); return c;
  }
  function aufbauen() {
    const klein = { air65: '65 mm frame', air75: '75 mm frame', meteor65pro2: 'Analog, 70 mm frame', 'meteor65pro2-o4': 'O4, 70 mm frame', meteor75pro2: 'Analog, 80 mm frame', 'meteor75pro2-o4': 'O4, 80 mm frame', betafpv: '80 × 47 × 20 mm', vifly: '108 × 55 × 30 mm', e625: '108 × 59 × 25 mm', w63: '125 × 61 × 28 mm', hexa: '106 × 56 × 26 mm', none: '6 more batteries' };
    // Both versions of a Meteor share a title, the line below tells them apart
    const titel = n => n.replace(/ (Analog|O4)$| WooPower/, '');
    for (const [l, g] of [['drohnen', 'drohne'], ['ladegeraete', 'ladegeraet']]) $(l).append(...daten[l].map(x => auswahl(g, x.id, el('img', { src: BASIS + x.bild, alt: '' }), el('span', { className: 'titel' }, ...geteilt(titel(x.name))), el('small', { textContent: klein[x.id] }))));
    for (const satz in AKKUS) {
      const chips = daten.akkus.filter(a => AKKUS[satz].includes(a.id)).sort((a, b) => b.reihe.localeCompare(a.reihe) || a.kapazitaet - b.kapazitaet).map(a => {
        const bild = akkubild(a), c = auswahl('akku', a.id, bild, el('b', { textContent: a.kapazitaet }), el('small', { textContent: a.reihe }));
        c.firstChild.setAttribute('aria-label', a.name); return c;
      });
      const g = el('div', { className: 'gruppe' }, el('h3', { id: 'akkus-' + satz }, 'Fits ', el('b', { textContent: FUER[satz] })), el('div', { className: 'chips' }, ...chips));
      g.setAttribute('role', 'group'); g.setAttribute('aria-labelledby', 'akkus-' + satz); $('akkus').append(g);
    }
    for (const [titel, ids] of Object.entries(SCHRAUBEN)) { const g = el('div', { className: 'gruppe' }, el('h3', { id: 'schrauben-' + titel }, el('b', { textContent: titel })), el('div', { className: 'chips vier' }, ...ids.map(id => {
      const s = finde('schrauben', id), bild = el('canvas', { width: 144, height: 144 }); bild.setAttribute('aria-hidden', 'true'); schraubenbilder.push([bild, s]);
      return auswahl('schraube', id, bild, el('b', { textContent: s.name.replaceAll(' ', '\u00a0') }));
    }))); g.setAttribute('role', 'group'); g.setAttribute('aria-labelledby', 'schrauben-' + titel); $('schrauben').append(g); }
    for (const k of ['box', 'teile', 'logo']) $('farbe-' + k).append(...FARBEN[k].map(([n, f], i) => {
      const e = el('input', { type: 'radio', name: 'farbe-' + k, checked: !i, onchange() { farbe[k] = f; betrachter && betrachter.farben(farbe); dreher && dreher.farben(farbe); } }); e.style.setProperty('--f', f); e.setAttribute('aria-label', n); return el('label', { title: n }, e);
    }));
    $('farbe-logo').addEventListener('change', logobild);
  }
  function speichere(name, teile, art) {
    Statistik.melde('box_download', { part: name.slice(kennung().length + 1), drone: wahl.drohne, charger: wahl.ladegeraet, battery: wahl.akku, screws: wahl.schraube, tray: mitEinsatz() ? 'air65' : 'none', layers: doppelt ? 2 : 1, logo: !logo.bild ? 'none' : zweifarbig() ? 'multicolor' : 'recessed' });
    const url = URL.createObjectURL(new Blob(teile, { type: art })), link = el('a', { href: url, download: name }); document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); }
  // A lid with a logo in a second color needs a 3MF, because an STL cannot hold two filaments
  const alsDreimf = art => art === 'deckel' && netze.logo;
  const druckdatei = art => alsDreimf(art) ? ['.3mf', zip(Bausteine.dreimf([['Lid', netze.deckel, 1], ['Logo', netze.logo, 2]], 'deckel', daten.druck.deckel))] : ['.stl', Bausteine.stl(netze[art], art)];
  // One row per part. The STL is put together in the browser when it is asked for
  function zeileTeil(titel, name, art) {
    const bild = el('canvas', { className: 'symbol', width: 144, height: 144 }); bild.setAttribute('aria-hidden', 'true');
    const knopf = el('button', { type: 'button', textContent: 'STL', disabled: true, onclick() { if (netze) { const [endung, inhalt] = druckdatei(art); speichere(kennung() + '-' + teil(art)[1] + endung, [inhalt], endung === '.stl' ? 'model/stl' : 'model/3mf'); } } }); knopf.setAttribute('aria-label', 'Download ' + titel + ' as STL');
    const zeile = el('li', {}, bild, el('span', { className: 'titel', textContent: titel }), knopf); zeile.dataset.art = art; return zeile;
  }

  // Pictures of all screws from only two files: the 30 mm one with a longer or shorter shaft
  const schraubennetze = new Map();
  async function schraubennetz({ id }) {
    if (!schraubennetze.has(id)) {
      const [m, l] = id.split('x'), n = (await Bausteine.lade(BASIS + finde('schrauben', m + 'x30').datei)).get('schraube-vorn'), mehr = l - 30, mitte = (n.min[0] + n.max[0]) / 2, P = n.P.slice();
      for (let i = 0; i < P.length; i += 3) if (P[i] > mitte) P[i] += mehr;
      schraubennetze.set(id, { ...n, P, max: [n.max[0] + mehr, n.max[1], n.max[2]] });
    }
    return schraubennetze.get(id);
  }

  function zeige() {
    box = daten.boxen.find(b => b.drohne === wahl.drohne && b.ladegeraet === wahl.ladegeraet); akku = finde('akkus', wahl.akku); schraube = finde('schrauben', wahl.schraube);
    // Two layers need a deeper lid, everything else of the box stays the same
    const { etagen, ...einfach } = box; box = doppelt ? { ...einfach, hoch: etagen.hoch, teile: { ...box.teile, deckel: etagen.deckel }, etagen: { mehr: etagen.mehr, etage: akku.etage } } : einfach;
    const d = finde('drohnen', box.drohne), l = finde('ladegeraete', box.ladegeraet), a = akku, s = schraube.name.replaceAll(' ', '\u00a0');
    for (const k in wahl) for (const e of document.getElementsByName(k)) e.checked = e.value === wahl[k];
    for (const e of document.getElementsByName('akku')) e.disabled = !passt(e.value);
    $('einsatzwahl').hidden = !box.einsatz; $('einsatz').checked = einsatz; $('doppelt').checked = doppelt;
    $('name').textContent = `${d.name}${mitEinsatz() ? ' with Air65 tray' : ''}, ${box.vorrat ? 'no charger' : l.name}, ${doppelt ? 2 * box.plaetze - 1 : box.plaetze - 1}${box.vorrat ? ' + ' + box.vorrat.anzahl : ''} × ${a.name.replaceAll(" ", "\u00a0")}, ${s}\u00a0mm screws`;
    // The Google form starts with the box on screen. The numbers are its questions "Your box" and "Link to your box"
    $('feedback').search = new URLSearchParams({ usp: 'pp_url', 'entry.1402129462': $('name').textContent.replaceAll('\u00a0', ' '), 'entry.1053612395': 'https://heifu1.github.io/whoop-transportbox/' + anker() });
    $('masse').replaceChildren(...['Width', 'Depth', 'Height'].map((n, i) => el('div', {}, el('dt', { textContent: n }), el('dd', {}, zahl(box.aussen[schraube.id][i] + (doppelt && i === 2 ? box.etagen.mehr : 0), 0), el('small', { textContent: ' mm' })))));
    const hinweise = ['This box has not been test printed yet.'];
    // Opened flat on a table, a lid deeper than the base lifts the hinge side
    if (doppelt && box.hoch - box.tief > 3) hinweise.push(`With two layers the lid is deeper than the base. Opened flat on a table, it lifts the hinge side of the base by about ${zahl(box.hoch - box.tief, 0)} mm.`);
    if (a.herkunft !== 'gemessen') hinweise.push(`The ${a.name} size is estimated from manufacturer data. Measure your battery before printing.`);
    if (d.id === 'air75') hinweise.push('Air75 ducts and canopy are assumed. Only the motor spacing comes from the manufacturer.');
    if (d.id.startsWith('meteor')) hinweise.push(`${d.id.slice(0, 8).replace('m', 'M')} Pro II frame size comes from the manufacturer, the canopy is estimated from photos. The box is the same for analog and O4.`);
    if (l.id === 'vifly') hinweise.push('VIFLY size comes from the manufacturer, port positions are estimated from a photo. Measure before printing: the lowest port should sit at least 8 mm above the bottom.');
    if (l.id === 'e625') hinweise.push('E625 size comes from the manufacturer, the positions of the ports, fan and vents are estimated from photos. XT60 and USB-C sit at the opening in the left wall.');
    if (l.id === 'w63') hinweise.push('W63 size comes from the manufacturer, the positions of the ports, fan and vents are estimated from photos. XT60 and USB-C sit at the opening in the left wall. The PH2.0 sockets on its long sides are covered while it is in the box, the BT2.0 ports on top are free.');
    if (l.id === 'hexa') hinweise.push('HexaCharger Pro size comes from the manufacturer, the positions of the port, fan and vents are estimated from photos. Put it in with the USB-C port facing the front opening. Its fan pulls air from below through the front slots, warm air leaves at the hinge side.');
    $('hinweise').replaceChildren(...hinweise.map(t => el('li', { textContent: t })));
    $('schraubentext').textContent = `You need three ${s} mm socket head cap screws (ISO 4762): two for the hinges, one for the latch. The heads sit on the outside, so other heads with a flat underside fit too.`;
    $('zipstatus').textContent = '';
    for (const z of document.querySelectorAll('#teile li')) { z.hidden = !(z.dataset.art in vorhanden()); z.querySelector('.titel').textContent = teil(z.dataset.art)[0]; }
    lade();
  }
  let wunsch = 0;
  async function lade() {
    const nr = ++wunsch, b = box, s = schraube, a = akku, doppelhalter = a.doppelhalter.replace('.glb', b.plaetze > 6 ? `-${b.plaetze}.glb` : '.glb'), langsam = setTimeout(() => { $('status').textContent = 'Loading model …'; }, 250); netze = null; $('zip').disabled = true;
    for (const k of document.querySelectorAll('.teile button')) k.disabled = true;
    if (!betrachter) ersatz();
    try {
      const g = await Bausteine.box(BASIS, b, s, a.id, b.etagen ? doppelhalter : `halter/akku-${dicke()}${b.plaetze > 6 ? '-' + b.plaetze : ''}.glb`, mitEinsatz(), logo.bild && praegen);
      const satz = await Promise.all(schraubenbilder.map(async ([canvas, x]) => ({ canvas, netz: await schraubennetz(x), art: 'schraube', weit: 23 })));
      // The two-layer holder and the tray turn next to their switches, also while they are off
      satz.push({ canvas: $('doppeltbild'), netz: (await Bausteine.lade(BASIS + doppelhalter)).values().next().value, art: 'akkueinsatz' });
      if (b.einsatz) satz.push({ canvas: $('einsatzbild'), netz: (await Bausteine.lade(BASIS + b.einsatz.teil)).values().next().value, art: 'whoopeinsatz' });
      if (nr !== wunsch) return;
      netze = g; logobild();
      for (const z of document.querySelectorAll('#teile li')) { const k = z.querySelector('button'), typ = alsDreimf(z.dataset.art) ? '3MF' : 'STL'; k.textContent = typ; k.setAttribute('aria-label', `Download ${teil(z.dataset.art)[0]} as ${typ}`); }
      betrachter && (betrachter.etikett(Etikett(akku)), betrachter.zeige(g, Bausteine.achsen(b, s))); kleben();
      dreher && dreher.zeige([...satz, ...[...document.querySelectorAll('.teile li:not([hidden])')].map(z => ({ canvas: z.firstChild, netz: netze[z.dataset.art], art: z.dataset.art }))], farbe);
      $('zip').disabled = false; for (const k of document.querySelectorAll('.teile button')) k.disabled = false;
      if (betrachter) $('status').textContent = '';
    } catch (e) {
      console.error(e); if (nr !== wunsch) return;
      // A logo that leaves nothing to print must not block the box
      if (logo.bild && e.message === 'empty') { logo.bild = praegung = null; logobild(); logofehler('Nothing in this logo is wide enough to print. Try a bolder one.'); return neuesLogo(); }
      $('status').textContent = 'The 3D model could not be loaded. Check your connection and select the box again.'; } finally { clearTimeout(langsam); }
  }

  // ---------- Own logo ----------
  function praegen(deckel) { praegung = Logo.praege(deckel, logo.bild, logo); return praegung; }
  function logofehler(text) { $('logostatus').textContent = text; }
  // Thumbnail of what really gets printed
  function logobild() {
    $('logowahl').hidden = !logo.bild; $('logoleer').hidden = !!logo.bild; $('logofarbe').hidden = logo.art !== 'farbe'; if (!logo.bild || !praegung) return;
    const c = $('logobild'), k = c.getContext('2d'), [b, h] = praegung.masse, f = Math.min((c.width - 16) / b, (c.height - 16) / h); k.clearRect(0, 0, c.width, c.height); k.beginPath();
    for (const l of praegung.linien) { l.forEach(([x, y], i) => k[i ? 'lineTo' : 'moveTo'](c.width / 2 + x * f, c.height / 2 - y * f)); k.closePath(); }
    k.fillStyle = logo.art === 'farbe' ? farbe.logo : '#f5f5f7'; k.fill('evenodd'); c.style.background = farbe.box;
    if (logo.art !== 'farbe') { k.fillStyle = '#0000008c'; k.globalCompositeOperation = 'source-in'; k.fillRect(0, 0, c.width, c.height); k.globalCompositeOperation = 'source-over'; }
    $('logoname').textContent = logo.name; $('logomass').textContent = `${zahl(b, 0)} × ${zahl(h, 0)} mm`;
  }
  let logozeit = 0;
  const neuesLogo = () => { clearTimeout(logozeit); logozeit = setTimeout(() => { if (box) lade(); }, 160); };
  async function logoladen(datei) {
    if (!datei) return; logofehler('Reading image …');
    try {
      if (datei.size > 2e7) throw new Error('size');
      const bild = await Logo.lies(datei); Object.assign(logo, { bild, name: datei.name, umkehren: false }); $('logoumkehren').checked = false; $('logoumkehren').disabled = !bild.gegen; logofehler('');
      if (auf) $('klappe').click(); neuesLogo();
    } catch (e) { console.error(e); logofehler({ empty: 'No logo found in this image. Try one with more contrast.', size: 'This file is larger than 20 MB.' }[e.message] || 'This image could not be read. Try an SVG, PNG or JPG.'); }
    $('logodatei').value = '';
  }
  $('logodatei').onchange = e => logoladen(e.target.files[0]);
  $('logoleer').ondragover = e => { e.preventDefault(); $('logoleer').classList.add('ziel'); };
  $('logoleer').ondragleave = () => $('logoleer').classList.remove('ziel');
  $('logoleer').ondrop = e => { e.preventDefault(); $('logoleer').classList.remove('ziel'); logoladen(e.dataTransfer.files[0]); };
  $('logoweg').onclick = () => { logo.bild = praegung = null; logofehler(''); logobild(); neuesLogo(); $('logodatei').focus(); };
  $('logogroesse').oninput = e => { logo.groesse = e.target.value / 100; neuesLogo(); };
  $('logoumkehren').onchange = e => { logo.umkehren = e.target.checked; neuesLogo(); };
  for (const e of document.getElementsByName('logoart')) e.onchange = () => { logo.art = e.value; logobild(); neuesLogo(); };

  // Ohne WebGL zeigt die Seite die fertigen Bilder der Grundversion mit M3 x 30
  function ersatz() {
    $('leinwand').hidden = true; $('ersatzbild').hidden = false; $('ersatzbild').src = BASIS + (auf ? box.bild_offen : box.bild_zu);
    $('status').textContent = 'Your browser does not support 3D, so this is a still image.';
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
    const alles = new Uint8Array(pos + lang + 22); let o = 0; for (const x of [...teile, ...verz, e]) { alles.set(x instanceof Uint8Array ? x : new Uint8Array(x.buffer), o); o += x.byteLength; }
    return alles;
  }
  // Applies to the box design, not to an uploaded logo
  const LIZENZ = ['Box design: (c) 2026 heifu1, license CC BY-NC-SA 4.0', 'You may print, share and remix it if you credit heifu1, link the source, state your changes and keep this license. Do not sell the files or prints.', 'Source: https://github.com/heifu1/whoop-transportbox', 'License: https://creativecommons.org/licenses/by-nc-sa/4.0/'];
  $('zip').onclick = () => {
    if (!netze) return;
    const stl = Object.entries(vorhanden()).map(([n, [, k]]) => { const [endung, inhalt] = druckdatei(n); return [k + endung, inhalt]; });
    // Walls and infill are not shown on the page, so they travel with the files
    const druck = Object.entries(vorhanden()).map(([n, [t]]) => `${t}: ${daten.druck[n].walls} walls, ${daten.druck[n].infill} % infill`), name = kennung() + '.zip';
    const deckel = !logo.bild ? [] : zweifarbig() ? ['Logo: open lid.3mf, load the box color as filament 1 and the logo color as filament 2. The logo is 0.6 mm deep.', ''] : ['Logo: one 0.2 mm layer deep in the bottom of lid.stl. Keep the first layer height at 0.2 mm.', ''];
    const text = ['PETG, 0.4 mm nozzle, no supports', '', ...druck, '', ...deckel, `Screws: 3 x ${schraube.name.replace('×', 'x')} mm, socket head cap (ISO 4762) or any other head with a flat underside`, '', ...LIZENZ, ''].join('\r\n');
    speichere(name, [zip([...stl, ['print-settings.txt', new TextEncoder().encode(text)]])], 'application/zip');
    $('zipstatus').textContent = name + ' is ready.';
  };
  // The Air65 comes with its own battery, switching back brings the battery of the larger drone back
  $('einsatz').onchange = e => { einsatz = e.target.checked; wahl.akku = zuletzt[platz()]; merken(); zeige(); };
  $('doppelt').onchange = e => { doppelt = e.target.checked; merken(); zeige(); };
  $('klappe').onclick = () => { auf = !auf; $('klappe').textContent = auf ? 'Close lid' : 'Open lid'; betrachter ? betrachter.klappe(auf) : ersatz(); };
  $('inhalt').onchange = e => betrachter && betrachter.inhalt(e.target.checked);
  // The stickers are on top of the lid, so it closes to show them
  $('sticker').onchange = e => { if (!e.target.checked) { keim = 0; merken(); return kleben(); } const offen = auf; if (offen) $('klappe').click(); neueSticker(offen ? 900 : 0); };
  $('mischen').onclick = () => neueSticker(0);
  $('ansicht').onclick = () => betrachter && betrachter.zurueck();
  // Liquid glass: the rim bends what lies behind it. Only Chromium can use an SVG filter as backdrop, others keep the plain blur
  function glas() {
    const leiste = document.querySelector('.steuerung'), b = leiste.offsetWidth, h = leiste.offsetHeight, r = h / 2, RAND = r * .9;
    if (!b || !(navigator.userAgentData && navigator.userAgentData.brands.some(x => x.brand === 'Chromium'))) return;
    const c = el('canvas', { width: b, height: h }), k = c.getContext('2d'), bild = k.createImageData(b, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < b; x++) {
      const px = x + .5, py = y + .5, dx = px - Math.min(b - r, Math.max(r, px)), dy = py - r, weit = Math.hypot(dx, dy) || 1;
      const t = Math.min(1, Math.max(0, 1 - (r - weit) / RAND)), biegung = 1 - Math.sqrt(1 - t * t), o = (y * b + x) * 4;
      bild.data[o] = 128 - dx / weit * biegung * 127; bild.data[o + 1] = 128 - dy / weit * biegung * 127; bild.data[o + 2] = 128; bild.data[o + 3] = 255;
    }
    k.putImageData(bild, 0, 0); const karte = $('glaskarte'); karte.setAttribute('width', b); karte.setAttribute('height', h); karte.setAttribute('href', c.toDataURL());
    leiste.style.backdropFilter = 'url(#glas) saturate(1.6) brightness(1.15)';
  }
  new ResizeObserver(glas).observe(document.querySelector('.steuerung'));
  // Noise tile for the analog look
  function kachel(b, h, pixel) {
    const c = el('canvas', { width: b, height: h }), k = c.getContext('2d'), bild = k.createImageData(b, h), d = bild.data;
    for (let i = 0; i < d.length; i += 4) { const [hell, deckung] = pixel(); d[i] = d[i + 1] = d[i + 2] = hell; d[i + 3] = deckung; }
    k.putImageData(bild, 0, 0); return 'url(' + c.toDataURL() + ')';
  }
  const wurzel = document.documentElement.style;
  wurzel.setProperty('--korn', kachel(256, 256, () => [Math.random() < .5 ? 0 : 255, Math.random() ** 2 * 15]));
  $('wahl').onsubmit = e => e.preventDefault();
  addEventListener('hashchange', () => { if (daten) { ausAdresse(); zeige(); } });

  fetch(BASIS + 'daten.json').then(r => { if (!r.ok) throw new Error('daten.json ' + r.status); return r.json(); }).then(async d => { await document.fonts.load('italic 700 20px "Box Mix"').catch(() => {}); daten = d; ausAdresse(); aufbauen(); $('teile').append(...Object.entries(TEILE).map(([n, [t, k]]) => zeileTeil(t, k, n))); zeige(); }).catch(e => {
    console.error(e); $('status').textContent = location.protocol === 'file:' ? 'This page needs a small web server. Run in the repo folder: node werkzeuge/server.cjs' : 'The box data could not be loaded. Reload the page.';
  });
})();
