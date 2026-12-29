// Google Analytics, aber erst nach Zustimmung. Vorher wird nichts von Google geladen und kein Cookie gesetzt.
// Ohne Mess-ID ist alles aus: keine Abfrage, kein Link, keine Statistik.
(function () {
  'use strict';
  const ID = 'G-6TZQZHQDD3'; // Mess-ID aus Google Analytics, gehoert zum Google-Tag GTM-T939QFNC
  const MERKER = 'statistik', $ = id => document.getElementById(id);
  let an = false, geladen = false;
  // Ist der Speicher gesperrt, fragt die Seite beim naechsten Besuch einfach wieder
  const lies = () => { try { return localStorage.getItem(MERKER); } catch { return null; } };
  const merke = w => { try { localStorage.setItem(MERKER, w); } catch { /* gesperrt */ } };
  function gtag() { window.dataLayer.push(arguments); }

  function starte() {
    if (an) return; an = true; window['ga-disable-' + ID] = false; if (geladen) return; geladen = true; window.dataLayer = window.dataLayer || [];
    gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
    // Als 'set', denn der Google-Tag uebergeht Einstellungen, die erst bei 'config' stehen
    gtag('set', { allow_google_signals: false, allow_ad_personalization_signals: false, cookie_expires: 180 * 86400, cookie_update: false });
    gtag('js', new Date());
    gtag('config', ID);
    const s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID; document.head.append(s);
  }
  function stoppe() {
    an = false; window['ga-disable-' + ID] = true;
    // Die Cookies koennen auf der Adresse selbst oder auf der Domain darueber liegen
    const orte = ['', ...location.hostname.split('.').map((_, i, t) => '; domain=.' + t.slice(i).join('.'))];
    for (const c of document.cookie.split('; ')) { const n = c.split('=')[0]; if (/^_ga/.test(n)) for (const o of orte) document.cookie = n + '=; max-age=0; path=/' + o; }
  }
  function entscheide(ja) { merke(ja ? 'ja' : 'nein'); $('zustimmung').hidden = true; $('datenschutz').close(); ja ? starte() : stoppe(); }

  // Nur Angaben zur Box. Name und Inhalt eines Logos gehen nie mit
  window.Statistik = { melde(name, werte) { if (an) gtag('event', name, werte); } };
  if (!ID) return;
  for (const e of document.querySelectorAll('[data-statistik]')) e.onclick = () => entscheide(e.dataset.statistik === 'ja');
  for (const e of document.querySelectorAll('.privat')) { e.hidden = false; e.onclick = () => $('datenschutz').showModal(); }
  $('datenschutz').onclick = e => { if (e.target === $('datenschutz')) $('datenschutz').close(); };
  const w = lies(); if (w === 'ja') starte(); else if (w !== 'nein') $('zustimmung').hidden = false;
})();
