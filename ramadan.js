// Ramadan-Modus: Countdown bis Ramadan, Imsak/Iftar, Fastentracker, Quran-Plan (1 Juz pro Tag), letzte 10 Nächte.
import * as Q from './quran.js';
import * as P from './prayer.js';
import { tx, locale, fmtTime } from './i18n.js';

const { settings, save } = Q;
const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = fmtTime;
const DAY = 86400000;

// Zum Testen kann ein Datum gesetzt werden: sessionStorage 'ayat.now' = ISO-Datum
export function now() {
  const t = sessionStorage.getItem('ayat.now');
  return t ? new Date(t) : new Date();
}

// Hijri-Datum nach Umm al-Qura, verschoben um die eigene Abweichung (Mondsichtung der Gemeinde)
const hf = (() => { try { return new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric' }); } catch { return null; } })();
export function hijriParts(date) {
  if (!hf) return null;
  const d = new Date(date.getTime() - (settings.ramShift || 0) * DAY);
  const p = Object.fromEntries(hf.formatToParts(d).filter(x => x.type !== 'literal').map(x => [x.type, parseInt(x.value, 10)]));
  return { d: p.day, m: p.month, y: p.year };
}

export function info(date = now()) {
  const p = hijriParts(date);
  if (!p) return null;
  if (p.m === 9) return { active: true, day: p.d, year: p.y };
  // Ersten Ramadan-Tag suchen
  const start = new Date(date); start.setHours(12, 0, 0, 0);
  for (let i = 1; i < 400; i++) {
    const d = new Date(start.getTime() + i * DAY);
    const q = hijriParts(d);
    if (q.m === 9 && q.d === 1) return { active: false, start: d, days: i, year: q.y };
  }
  return null;
}

// Kurztext für die Karte auf der Gebet-Seite
export function cardText(date = now()) {
  const r = info(date);
  if (!r) return null;
  if (r.active) {
    const t = P.times(date);
    return { title: tx('Ramadan · Tag {d}', { d: r.day }), sub: t ? tx('Iftar heute um {t} Uhr', { t: fmt(t.maghrib) }) : tx('Imsak, Iftar und Fastentracker') };
  }
  if (r.days > 60) return null;
  return { title: r.days === 1 ? tx('Ramadan in 1 Tag') : tx('Ramadan in {n} Tagen', { n: r.days }), sub: tx('voraussichtlich ab {d}', { d: r.start.toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long' }) }) };
}

const store = (key, year) => {
  settings[key] ||= {};
  settings[key][year] ||= [];
  return settings[key][year];
};

export function render(app, icons) {
  const r = info();
  const nowD = now();
  if (!r) { app.innerHTML = `<main class="screen"><div class="card empty"><p>${tx('Der islamische Kalender wird auf diesem Gerät nicht unterstützt.')}</p></div></main>`; return () => {}; }
  const head = `
    <header class="reader-head">
      <button class="icon-btn" data-act="back" aria-label="${tx('Zurück')}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 5-7 7 7 7"/></svg></button>
      <div class="t"><b>${tx('Ramadan {y}', { y: r.year })}</b><span>${r.active ? tx('Tag {d} von 30', { d: r.day }) : tx('Vorbereitung')}</span></div>
      <span style="width:40px"></span>
    </header>`;
  const shift = `
    <div class="section-h">${tx('Beginn bei deiner Gemeinde')}</div>
    <div class="seg" id="ram-shift">${[-1, 0, 1].map(v => `<button data-ram-shift="${v}" class="${(settings.ramShift || 0) === v ? 'on' : ''}">${v === -1 ? tx('1 Tag früher') : v === 0 ? tx('Wie berechnet') : tx('1 Tag später')}</button>`).join('')}</div>
    <p class="hint">${tx('Der Beginn ist nach dem Umm-al-Qura-Kalender berechnet. Je nach Mondsichtung kann deine Gemeinde einen Tag abweichen. Stell es dann hier ein.')}</p>`;
  const loc = settings.loc;
  if (!r.active) {
    app.innerHTML = head + `
      <main class="screen" style="padding-top:12px">
        <div class="hero">
          <div class="label">${tx('Ramadan beginnt in')}</div>
          <div class="big num">${r.days === 1 ? tx('1 Tag') : tx('{n} Tage', { n: r.days })}</div>
          <div class="meta">${tx('voraussichtlich am {d}', { d: r.start.toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) })}</div>
        </div>
        <div class="section-h">${tx('Das erwartet dich hier')}</div>
        <div class="card stack small">
          <div>🌙 ${tx('<b>Imsak &amp; Iftar</b> mit Countdown, passend zu deinen Gebetszeiten')}</div>
          <div>✅ ${tx('<b>Fastentracker</b> für alle 30 Tage')}</div>
          <div>📖 ${tx('<b>Quran in 30 Tagen</b>: jeden Tag ein Juz, mit Haken')}</div>
          <div>✨ ${tx('<b>Die letzten 10 Nächte</b> hervorgehoben')}</div>
          <div>🎁 ${tx('<b>Dein Ramadan-Rückblick</b> zum Teilen, ab dem 20. Tag')}</div>
        </div>
        ${hijriParts(nowD)?.m === 10 ? `<button class="pill-btn" style="width:100%;justify-content:center;margin-top:14px" data-act="recap-ramadan">🎁 ${tx('Mein Ramadan-Rückblick')}</button>` : ''}
        ${shift}
      </main>`;
    return () => {};
  }
  const t = loc ? P.times(nowD) : null;
  const tm = loc ? P.times(new Date(nowD.getTime() + DAY)) : null;
  const imsakMin = +(settings.imsakMin || 0);
  const imsak = t && new Date(t.fajr.getTime() - imsakMin * 60000);
  const imsakTm = tm && new Date(tm.fajr.getTime() - imsakMin * 60000);
  const fast = store('fast', r.year);
  const juz = store('juz', r.year);
  const fasted = fast.filter(Boolean).length;
  const read = juz.filter(Boolean).length;
  const today = Math.min(30, r.day);
  const js = Q.juzStarts();
  app.innerHTML = head + `
    <main class="screen" style="padding-top:12px">
      ${t ? `<div class="hero">
        <div class="label" id="ram-label">–</div>
        <div class="big num" id="ram-cd">–</div>
        <div class="ram-times"><div><span>Imsak</span><b class="num">${fmt(imsak)}</b></div><div><span>Iftar</span><b class="num">${fmt(t.maghrib)}</b></div></div>
      </div>` : `<div class="card empty"><p>${tx('Für Imsak und Iftar braucht die App deinen Standort.')}</p><button class="pill-btn" data-go="#/prayer">${tx('Zum Gebet-Tab')}</button></div>`}
      ${r.day >= 20 ? `<button class="pill-btn" style="width:100%;justify-content:center;margin-top:14px" data-act="recap-ramadan">🎁 ${tx('Mein Ramadan-Rückblick')}</button>` : ''}
      <div class="section-h">Imsak</div>
      <div class="seg">${[0, 5, 10].map(v => `<button data-imsak="${v}" class="${imsakMin === v ? 'on' : ''}">${v ? tx('{n} min vor Fadschr', { n: v }) : tx('Wie Fadschr')}</button>`).join('')}</div>
      <p class="hint">${tx('Diyanet setzt Imsak gleich Fadschr. Manche Gemeinden hören zur Sicherheit ein paar Minuten früher auf zu essen.')}</p>

      <div class="section-h">${tx('Gefastet')} <span class="muted">${tx('{n} von 30', { n: fasted })}</span></div>
      <div class="day-grid">${Array.from({ length: 30 }, (_, i) => `<button class="day ${fast[i] ? 'on' : ''} ${i + 1 === r.day ? 'today' : ''} ${i >= 20 ? 'last10' : ''}" data-fast="${i}" ${i + 1 > r.day ? 'disabled' : ''}>${i + 1}</button>`).join('')}</div>

      <div class="section-h">${tx('Quran in 30 Tagen')} <span class="muted">${tx('{n} von 30', { n: read })}</span></div>
      <div class="card">
        <div style="display:flex;align-items:center;gap:12px">
          <div class="grow"><b>${tx('Heute: Juz {n}', { n: today })}</b><div class="small muted">${tx('ab {s}', { s: `${h(Q.surah(js[today - 1][0]).name)} ${js[today - 1][0]}:${js[today - 1][1]}` })}</div></div>
          <button class="pill-btn" data-go="#/s/${js[today - 1][0]}/${js[today - 1][1]}">${icons.book} ${tx('Lesen')}</button>
        </div>
        <div class="juz-grid">${Array.from({ length: 30 }, (_, i) => `<button class="juz ${juz[i] ? 'on' : ''}" data-juz="${i}">${i + 1}</button>`).join('')}</div>
        <p class="hint" style="margin:8px 0 0">${tx('Tippe auf eine Zahl, wenn du den Juz gelesen hast.')}</p>
      </div>

      ${r.day >= 20 ? `<div class="share-card" style="margin-top:18px">
        <div class="label" style="opacity:.7;font-size:13px;margin-bottom:6px">${tx('Die letzten 10 Nächte')}</div>
        <div class="hadith-ar" lang="ar">تَحَرَّوْا لَيْلَةَ الْقَدْرِ فِي الْوِتْرِ مِنَ الْعَشْرِ الْأَوَاخِرِ مِنْ رَمَضَانَ</div>
        <div class="hadith-tl">${tx('„Sucht die Nacht der Bestimmung in den ungeraden Nächten der letzten zehn Tage des Ramadan.“')}</div>
        <div class="hadith-src">Sahih al-Bukhari 2017 · sahih</div>
      </div>` : ''}
      ${shift}
    </main>`;
  if (!t) return () => {};
  const tick = () => {
    const n = now();
    let label, at;
    if (n < imsak) { label = tx('Imsak in'); at = imsak; }
    else if (n < t.maghrib) { label = tx('Iftar in'); at = t.maghrib; }
    else { label = tx('Imsak morgen in'); at = imsakTm; }
    const ms = at - n;
    const hh = Math.floor(ms / 3600000), mm = Math.floor(ms / 60000) % 60, ss = Math.floor(ms / 1000) % 60;
    const l = document.getElementById('ram-label'), c = document.getElementById('ram-cd');
    if (!c) return;
    l.textContent = label;
    c.textContent = `${hh}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
  };
  tick();
  const iv = setInterval(tick, 1000);
  return () => clearInterval(iv);
}

// Klicks im Ramadan-Modus; gibt true zurück, wenn neu gezeichnet werden soll
export function click(d) {
  const r = info();
  if (d.ramShift !== undefined) { settings.ramShift = +d.ramShift; save(); return true; }
  if (d.imsak !== undefined) { settings.imsakMin = +d.imsak; save(); return true; }
  if (!r?.active) return false;
  if (d.fast !== undefined) { const a = store('fast', r.year); a[+d.fast] = !a[+d.fast]; save(); return true; }
  if (d.juz !== undefined) { const a = store('juz', r.year); a[+d.juz] = !a[+d.juz]; save(); return true; }
  return false;
}
