import * as Q from './quran.js';
import * as A from './audio.js';
import * as P from './prayer.js';
import * as M from './mosques.js';
import * as LR from './learn.js';
import * as RM from './ramadan.js';
import * as PT from './path.js';
import * as CD from './card.js';
import * as PL from './playlists.js';
import * as TH from './theme.js';
import * as ST from './stats.js';
import * as MO from './moments.js';
import * as RC from './recap.js';
import { POSES } from './poses.js';
import * as LG from './i18n.js';
import * as AD from './adhkar.js';
import * as MU from './mushaf.js';
import * as FD from './feed.js';
const { tx, plural } = LG;

const { settings, save } = Q;
const app = document.getElementById('app');
const tabsEl = document.getElementById('tabs');
const playerEl = document.getElementById('player');
const sheetRoot = document.getElementById('sheet-root');

const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtTime = LG.fmtTime;
function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => t.classList.remove('show'), 2200);
}

const I = {
  book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5z"/><path d="M12 6.5v13"/></svg>',
  head: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4.5" height="6.5" rx="1.8"/><rect x="16.5" y="14" width="4.5" height="6.5" rx="1.8"/></svg>',
  moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/><path d="M17 3.5l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6z"/></svg>',
  mosque: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3c-1 1.6-4.5 3.2-4.5 6.5h9C16.5 6.2 13 4.6 12 3z"/><path d="M6 21V11.5h12V21"/><path d="M10 21v-3a2 2 0 0 1 4 0v3"/><path d="M3 21V9M3 9l-.8-1.5M3 9l.8-1.5M21 21V9"/><path d="M2 21h20"/></svg>',
  more: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="3"/><path d="M12 2.5v2.5M12 19v2.5M4.6 4.6l1.8 1.8M17.6 17.6l1.8 1.8M2.5 12H5M19 12h2.5M4.6 19.4l1.8-1.8M17.6 6.4l1.8-1.8"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 5-7 7 7 7"/></svg>',
  right: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15a1 1 0 0 0 1.5.9l12-7.5a1 1 0 0 0 0-1.8l-12-7.5A1 1 0 0 0 7 4.5z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4.5" width="4" height="15" rx="1.2"/><rect x="14" y="4.5" width="4" height="15" rx="1.2"/></svg>',
  nextI: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M5 5.5v13a1 1 0 0 0 1.6.8L15 13v5.5h2.5v-13H15V11L6.6 4.7A1 1 0 0 0 5 5.5z"/></svg>',
  prevI: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M19 5.5v13a1 1 0 0 1-1.6.8L9 13v5.5H6.5v-13H9V11l8.4-6.3a1 1 0 0 1 1.6.8z"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  repeat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 2l3 3-3 3"/><path d="M4 11V9a4 4 0 0 1 4-4h12"/><path d="M7 22l-3-3 3-3"/><path d="M20 13v2a4 4 0 0 1-4 4H4"/></svg>',
  mark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3.5h12v17l-6-4.2-6 4.2z"/></svg>',
  markOn: '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M6 3.5h12v17l-6-4.2-6 4.2z"/></svg>',
  share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5"/><path d="M5 12v7.5h14V12"/></svg>',
  loc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
  pin: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3c-1 1.6-4.5 3.2-4.5 6.5h9C16.5 6.2 13 4.6 12 3zM6 11.5h12V20H6z"/></svg>',
  text: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M4 7V5h11v2M9.5 5v14M7 19h5M14 12v-1.5h6V12M17 10.5V19M15.5 19h3"/></svg>',
  globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.7 5.6 3.7 9s-1.2 6.4-3.7 9c-2.5-2.6-3.7-5.6-3.7-9S9.5 5.6 12 3z"/></svg>',
  cloud: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 18a4.5 4.5 0 0 1-.6-9A6 6 0 0 1 18 8.5a4.8 4.8 0 0 1-.5 9.5z"/><path d="M12 11v6M9.5 14.5 12 17l2.5-2.5"/></svg>',
  info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/></svg>'
};

// ---------- Routing (über # in der Adresse, damit Zurück-Wischen funktioniert) ----------
let route = {};
function parseHash() {
  const p = location.hash.replace(/^#\/?/, '').split('/');
  if (p[0] === 's' && +p[1] >= 1 && +p[1] <= 114) return { tab: 'read', s: +p[1], v: +p[2] || 0 };
  if (p[0] === 'mushaf') return { tab: 'read', mushaf: true, page: +p[1] || 0 };
  if (p[0] === 'feed') return { tab: 'read', feed: true };
  if (p[0] === 'learn') return { tab: 'prayer', learn: true };
  if (p[0] === 'ghusl') return { tab: 'prayer', learn: true, ghusl: true };
  if (p[0] === 'ramadan') return { tab: 'prayer', ramadan: true };
  if (p[0] === 'path') return { tab: 'prayer', path: true };
  if (p[0] === 'names') return { tab: 'prayer', names: true };
  if (p[0] === 'duas') return { tab: 'prayer', duas: true };
  if (p[0] === 'moment' && MO.mood(p[1])) return { tab: 'read', moment: p[1] };
  if (p[0] === 'playlist' && p[1]) return { tab: 'listen', playlist: p[1] };
  return { tab: ['read', 'listen', 'prayer', 'mosques', 'more'].includes(p[0]) ? p[0] : 'read' };
}
const go = hash => { location.hash = hash; };
window.addEventListener('hashchange', () => render());

let cleanup = [];
let plClick = null;
// keepSheet: ein offenes Panel bleibt stehen (z. B. beim Anpassen der Gebetszeiten)
function render(keepSheet = false) {
  if (!keepSheet && document.querySelector('.sheet')) closeSheet();
  cleanup.forEach(fn => fn());
  cleanup = [];
  route = parseHash();
  plClick = null;
  renderTabs();
  if (route.s) return renderReader(route.s, route.v);
  window.scrollTo(0, 0);
  if (route.mushaf) return cleanup.push(MU.render(app, route.page, { I, openSheet, closeSheet, toast, cardSheet, shareVerse }));
  if (route.feed) return cleanup.push(FD.render(app, { I, openSheet, toast, cardSheet, go }));
  if (route.learn) return LR.renderLearn(app, null, I.play, I.book, route.ghusl && 'ghusl');
  if (route.ramadan) return cleanup.push(RM.render(app, I));
  if (route.path) return PT.render(app);
  if (route.names) return cleanup.push(AD.renderNames(app) || (() => {}));
  if (route.duas) return AD.renderDuas(app);
  if (route.moment) return renderMoment(route.moment);
  if (route.playlist) { plClick = PL.renderEditor(app, route.playlist, I, openSheet, closeSheet); return; }
  ({ read: renderHome, listen: renderListen, prayer: renderPrayer, mosques: renderMosques, more: renderMore })[route.tab]();
}

function renderTabs() {
  const t = [['read', I.book, 'Lesen'], ['listen', I.head, 'Hören'], ['prayer', I.moon, 'Gebet'], ['mosques', I.mosque, 'Moscheen'], ['more', I.more, 'Mehr']];
  tabsEl.innerHTML = t.map(([k, ic, l]) => `<button data-go="#/${k}" class="${route.tab === k ? 'on' : ''}">${ic}${tx(l)}</button>`).join('');
}

// ---------- Lesen: Startseite ----------
let homeQuery = '';
const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ًͯ-ٰٟۖ-ۭ]/g, '').replace(/[\s'`ʿʾ’-]/g, '').replace(/aa/g, 'a').replace(/ee/g, 'i').replace(/oo/g, 'u');

function renderHome() {
  const last = settings.last;
  const ls = last && Q.surah(last.s);
  app.innerHTML = `
    <main class="screen">
      <h1 class="title">HikmAya</h1>
      <p class="name-note">${LG.isRtl() ? '' : 'Hikma + Aya · '}${tx('Weisheit + Vers')}</p>
      <p class="sub-title">${h(P.hijri())}</p>
      ${ls ? `
        <div class="hero">
          <div class="label">${tx('Weiterlesen')}</div>
          <div class="big">${h(ls.name)}</div>
          <div class="ar">${h(ls.ar)}</div>
          <div class="meta">${tx('Vers {v} von {n}', { v: last.v, n: ls.verses })} · ${h(ls.de)}</div>
          <button class="pill-btn" data-go="#/s/${last.s}/${last.v}">${I.book} ${tx('Weiterlesen')}</button>
        </div>` : `
        <div class="hero">
          <div class="label">${tx('Willkommen')}</div>
          <div class="big">${tx('Beginne mit Al-Fatiha')}</div>
          <div class="ar">سُورَةُ ٱلْفَاتِحَةِ</div>
          <button class="pill-btn" data-go="#/s/1">${I.book} ${tx('Jetzt lesen')}</button>
        </div>`}
      <button class="learn-card" data-go="#/feed"><div class="lc-pose" style="color:var(--accent)"><svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="width:40px;height:40px"><rect x="17" y="6" width="30" height="52" rx="7" fill="currentColor" fill-opacity=".16"/><path d="M32 43V22M24 29l8-8 8 8"/></svg></div><div class="grow"><b>${tx('Impulse')}</b><span>${tx('Verse, Duas und Namen Allahs zum Hochwischen')}</span></div><span class="chev">${I.right}</span></button>
      <button class="learn-card" data-go="#/mushaf"><div class="lc-pose" style="color:var(--accent)"><svg viewBox="0 0 64 64" aria-hidden="true" style="width:44px;height:44px"><path d="M17 56 47 38M47 56 17 38" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" opacity=".55"/><path d="M32 16c-6-4-15-5-24-3v30c9-2 18-1 24 3 6-4 15-5 24-3V13c-9-2-18-1-24 3z" fill="currentColor" opacity=".18"/><path d="M32 16c-6-4-15-5-24-3v30c9-2 18-1 24 3 6-4 15-5 24-3V13c-9-2-18-1-24 3zM32 16v30" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"/><path d="M13 21h13M13 27h13M13 33h13M38 21h13M38 27h13M38 33h13" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity=".7"/></svg></div><div class="grow"><b>${tx('Als Buch lesen')}</b><span>${settings.mushafPage ? tx('Weiter auf Seite {p}', { p: settings.mushafPage }) : tx('Der ganze Quran Seite für Seite, wie im gedruckten Mushaf')}</span></div><span class="chev">${I.right}</span></button>
      <div class="section-h">${tx('Vers des Tages')}</div>
      <div class="card daily" id="daily"><div class="small muted">${tx('Lädt …')}</div></div>
      <div class="section-h">${tx('Vers für deinen Moment')}</div>
      <div class="mood-chips">${MO.MOODS.map(m => `<button data-go="#/moment/${m.id}"><span aria-hidden="true">${m.icon}</span>${h(tx(m.label))}</button>`).join('')}</div>
      ${settings.bookmarks.length ? `
        <div class="section-h">${tx('Lesezeichen')}</div>
        <div class="list">${settings.bookmarks.slice(0, 5).map(b => {
          const s = Q.surah(b.s);
          return `<button class="row" data-go="#/s/${b.s}/${b.v}"><span style="color:var(--accent)">${I.markOn.replace('<svg', '<svg width="20" height="20"')}</span><div class="grow"><div class="name">${h(s.name)} ${b.s}:${b.v}</div><div class="small muted">${h(s.de)}</div></div><span class="chev">${I.right}</span></button>`;
        }).join('')}</div>
        ${settings.bookmarks.length > 5 ? `<button class="pill-btn ghost" style="margin-top:10px" data-act="all-marks">${tx('Alle Lesezeichen')}</button>` : ''}` : ''}
      <div class="section-h">${tx('Quran')}</div>
      <label class="search">${I.search}<input id="q" type="search" placeholder="${tx('Sure suchen oder z. B. 2:255')}" value="${h(homeQuery)}" autocomplete="off" enterkeyhint="go"></label>
      <div class="seg" style="margin-bottom:12px"><button data-list="surah" class="${settings.listMode !== 'juz' ? 'on' : ''}">${tx('Suren')}</button><button data-list="juz" class="${settings.listMode === 'juz' ? 'on' : ''}">${tx('Juz')}</button></div>
      <div id="list"></div>
    </main>`;
  fillList();
  const input = document.getElementById('q');
  input.addEventListener('input', () => { homeQuery = input.value; fillList(); });
  input.addEventListener('keydown', e => {
    if (e.key !== 'Enter') return;
    const ref = Q.parseRef(input.value);
    if (ref) { input.blur(); go(`#/s/${ref.s}/${ref.v}`); }
  });
  fillDaily();
}

function fillList() {
  const box = document.getElementById('list');
  const q = homeQuery.trim();
  const ref = Q.parseRef(q);
  let html = '';
  if (ref) {
    const s = Q.surah(ref.s);
    html += `<div class="list" style="margin-bottom:10px"><button class="row" data-go="#/s/${ref.s}/${ref.v}"><div class="badge"><span>${ref.s}</span></div><div class="grow"><div class="name">${tx('Gehe zu {s}, Vers {v}', { s: h(s.name), v: ref.v })}</div><div class="small muted">${h(s.de)}</div></div><span class="chev">${I.right}</span></button></div>`;
  }
  if (settings.listMode === 'juz' && !q) {
    html += '<div class="list">' + Q.juzStarts().map(([s, v], i) => {
      const su = Q.surah(s);
      return `<button class="row" data-go="#/s/${s}/${v}"><div class="badge"><span>${i + 1}</span></div><div class="grow"><div class="name">${tx('Juz')} ${i + 1}</div><div class="small muted">${tx('beginnt bei {s}', { s: `${h(su.name)} ${s}:${v}` })}</div></div><span class="chev">${I.right}</span></button>`;
    }).join('') + '</div>';
  } else {
    const nq = norm(q);
    const items = Q.surahs().filter(s => !q || ref || String(s.n) === q || norm(s.name).includes(nq) || norm(s.de).includes(nq) || norm(s.deName).includes(nq) || norm(s.en).includes(nq) || norm(s.ar).includes(nq));
    html += items.length ? '<div class="list">' + items.map(surahRow).join('') + '</div>' : (ref ? '' : `<div class="card empty muted">${tx('Keine Sure gefunden.')}</div>`);
  }
  box.innerHTML = html;
}

const surahRow = s => `
  <button class="row" data-go="#/s/${s.n}">
    <div class="badge"><span>${s.n}</span></div>
    <div class="grow"><div class="name">${h(s.name)}</div><div class="small muted">${h(s.de)} · ${plural(s.verses, '{n} Vers', '{n} Verse')} · ${s.place}</div></div>
    <div class="ar-name">${h(s.ar.replace(/^سُوْرَةُ\s*/, ''))}</div>
  </button>`;

// ---------- Leser ----------
async function renderReader(n, startV) {
  const s = Q.surah(n);
  app.innerHTML = `
    <header class="reader-head">
      <button class="icon-btn" data-act="back" aria-label="${tx('Zurück')}">${I.back}</button>
      <div class="t"><b>${h(s.name)}</b><span>${h(s.de)} · ${plural(s.verses, '{n} Vers', '{n} Verse')}</span></div>
      <button class="icon-btn" data-act="reader-settings" aria-label="${tx('Anzeige')}">${I.text}</button>
      <button class="icon-btn ${A.state.s === n && A.state.playing ? 'on' : ''}" id="play-surah" aria-label="${tx('Sure abspielen')}">${A.state.s === n && A.state.playing ? I.pause : I.play}</button>
    </header>
    <main class="screen" style="padding-top:0">
      <div class="surah-banner">
        <div class="ar">${h(s.ar)}</div>
        <div class="de">${h(s.name)}</div>
        <div class="meta">${h(s.de)} · ${s.place} · ${plural(s.verses, '{n} Vers', '{n} Verse')} · ${tx('Juz')} ${s.juz}</div>
      </div>
      ${n !== 1 && n !== 9 ? '<div class="basmala">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>' : ''}
      <div id="verses"><div class="loading">${tx('Lade Sure …')}</div></div>
    </main>`;
  const myRoute = location.hash;
  const ed = settings.edition;
  const info = Q.editionInfo(ed);
  let ar, tr, tl, fn;
  try {
    [ar, tr, tl, fn] = await Promise.all([
      Q.chapter(Q.ARABIC, n),
      settings.showTranslit ? Q.chapter(Q.TRANSLIT, n) : null,
      settings.showTrans && info ? Q.chapter(ed, n) : null,
      settings.showTrans && info ? Q.notes(ed, n) : null
    ]);
  } catch {
    if (location.hash !== myRoute) return;
    document.getElementById('verses').innerHTML = `<div class="card empty"><p>${tx('Die Sure konnte nicht geladen werden.')}</p><p class="small muted">${navigator.onLine ? tx('Bitte gleich nochmal versuchen.') : tx('Kein Internet. Speichere den Quran unter „Mehr → Offline speichern“, dann geht es auch ohne Netz.')}</p><button class="pill-btn" data-act="reload">${tx('Nochmal')}</button></div>`;
    return;
  }
  if (location.hash !== myRoute) return;
  const marks = new Set(settings.bookmarks.filter(b => b.s === n).map(b => b.v));
  const dir = info?.d === 'rtl' ? 'rtl' : 'ltr';
  document.getElementById('verses').innerHTML = ar.map((t, i) => {
    const v = i + 1;
    return `
      <article class="verse ${A.state.s === n && A.state.v === v && !A.state.basmala ? 'active' : ''}" id="v${v}" data-v="${v}">
        <div class="v-top">
          <span class="v-no">${n}:${v}</span>
          <button class="v-act" data-play="${v}" aria-label="${tx('Vers {v} abspielen', { v })}">${I.play}</button>
          <button class="v-act ${marks.has(v) ? 'on' : ''}" data-mark="${v}" aria-label="${tx('Lesezeichen')}">${marks.has(v) ? I.markOn : I.mark}</button>
          <button class="v-act" data-share="${v}" aria-label="${tx('Teilen')}">${I.share}</button>
        </div>
        <div class="v-ar" lang="ar">${h(t)} <span class="v-end">﴿${Q.arNum(v)}﴾</span></div>
        ${tr ? `<div class="v-tr">${h(tr[i])}</div>` : ''}
        ${tl ? `<div class="v-tl" dir="${dir}">${h(tl[i])}</div>` : ''}
        ${fn?.[i] ? `<div class="v-fn" dir="${dir}">${h(fn[i])}</div>` : ''}
      </article>`;
  }).join('') + `
    <div class="next-surah">
      ${n > 1 ? `<button class="pill-btn ghost" data-go="#/s/${n - 1}">← ${h(Q.surah(n - 1).name)}</button>` : ''}
      ${n < 114 ? `<button class="pill-btn ghost" data-go="#/s/${n + 1}">${h(Q.surah(n + 1).name)} →</button>` : ''}
    </div>
    <p class="hint" style="text-align:center">${tx('Arabischer Text: Tanzil Project (tanzil.net) · Lautschrift: HikmAya')}${tl && info ? `<br>${tx('Übersetzung: {a} ({l}) · Quelle: QuranEnc.com, Version {v}', { a: h(info.a), l: h(Q.langName({ c: info.code, l: info.lang }).de), v: h(info.v) })}` : ''}</p>`;

  if (startV > 1) {
    const el = document.getElementById('v' + startV);
    if (el) { el.scrollIntoView({ block: 'start' }); el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1600); }
  } else window.scrollTo(0, 0);

  // Lesestand merken: oberster sichtbarer Vers
  let timer;
  const io = new IntersectionObserver(entries => {
    const vis = entries.filter(e => e.isIntersecting).map(e => +e.target.dataset.v);
    if (!vis.length) return;
    clearTimeout(timer);
    timer = setTimeout(() => { settings.last = { s: n, v: Math.min(...vis) }; save(); }, 600);
  }, { rootMargin: '-90px 0px -55% 0px' });
  // Für den eigenen Rückblick: ein Vers zählt als gelesen, wenn er gut 2 Sekunden im Bild war
  const seenT = new Map();
  const io2 = new IntersectionObserver(entries => {
    for (const e of entries) {
      const v = +e.target.dataset.v;
      if (e.isIntersecting) { if (!seenT.has(v)) seenT.set(v, setTimeout(() => ST.read(n, v), 2200)); }
      else { clearTimeout(seenT.get(v)); seenT.delete(v); }
    }
  }, { threshold: 0.6 });
  document.querySelectorAll('.verse').forEach(el => { io.observe(el); io2.observe(el); });
  cleanup.push(() => { io.disconnect(); io2.disconnect(); clearTimeout(timer); seenT.forEach(clearTimeout); });
  if (!settings.last || settings.last.s !== n) { settings.last = { s: n, v: startV || 1 }; save(); }
}

function toggleMark(s, v, btn) {
  const i = settings.bookmarks.findIndex(b => b.s === s && b.v === v);
  if (i >= 0) settings.bookmarks.splice(i, 1);
  else settings.bookmarks.unshift({ s, v, t: Date.now() });
  save();
  if (btn) { btn.classList.toggle('on', i < 0); btn.innerHTML = i < 0 ? I.markOn : I.mark; }
  toast(i < 0 ? tx('Lesezeichen gesetzt') : tx('Lesezeichen entfernt'));
}

// ---------- Vers für deinen Moment ----------
async function renderMoment(id) {
  const m = MO.mood(id);
  const info = Q.editionInfo(settings.edition);
  app.innerHTML = `
    <header class="reader-head">
      <button class="icon-btn" data-act="back" aria-label="${tx('Zurück')}">${I.back}</button>
      <div class="t"><b>${h(tx(m.label))}</b><span>${tx('Vers für deinen Moment')}</span></div>
      <span style="width:40px"></span>
    </header>
    <main class="screen" style="padding-top:12px">
      <p class="hint" style="margin-top:0;font-size:15px"><span aria-hidden="true">${m.icon}</span> ${h(tx(m.intro))}</p>
      <div id="mo-list"><div class="card"><div class="small muted">${tx('Lädt …')}</div></div></div>
      <div class="section-h">${tx('Andere Momente')}</div>
      <div class="mood-chips">${MO.MOODS.filter(x => x.id !== id).map(x => `<button data-go="#/moment/${x.id}"><span aria-hidden="true">${x.icon}</span>${h(tx(x.label))}</button>`).join('')}</div>
      <p class="hint" style="text-align:center">${tx('Auswahl der Verse: HikmAya · Arabischer Text: Tanzil Project')}${info ? ` · ${tx('Übersetzung: {a}, Quelle: QuranEnc.com', { a: h(info.a) })}` : ''}</p>
    </main>`;
  const list = document.getElementById('mo-list');
  try {
    const refs = m.refs.map(MO.parseRef);
    const suras = [...new Set(refs.map(r => r.s))];
    const load = ed => Promise.all(suras.map(s => Q.chapter(ed, s))).then(a => Object.fromEntries(suras.map((s, i) => [s, a[i]])));
    const [ar, tl, tr] = await Promise.all([load(Q.ARABIC), load(Q.TRANSLIT), info ? load(settings.edition).catch(() => null) : null]);
    if (!list.isConnected) return;
    const vs = r => Array.from({ length: r.to - r.from + 1 }, (_, i) => r.from + i);
    list.innerHTML = refs.map(r => `
      <div class="card mo-card">
        <div class="daily-ar" lang="ar">${vs(r).map(v => `${h(ar[r.s][v - 1])} <span class="v-end">﴿${Q.arNum(v)}﴾</span>`).join(' ')}</div>
        <div class="say-la">${h(vs(r).map(v => tl[r.s][v - 1]).join(' '))}</div>
        ${tr ? `<div class="say-tl" dir="${info?.d === 'rtl' ? 'rtl' : 'ltr'}">${h(vs(r).map(v => tr[r.s][v - 1]).join(' '))}</div>` : ''}
        <div class="small muted" style="margin-top:6px">${h(Q.surah(r.s).name)} ${r.s}:${r.from}${r.to > r.from ? '–' + r.to : ''}</div>
        <div class="daily-act">
          <button class="pill-btn ghost" data-mo-play="${r.s}|${r.from}|${r.to}">${I.play} ${tx('Anhören')}</button>
          <button class="pill-btn ghost" data-card="${r.s}|${r.from}">${I.share} ${tx('Bild')}</button>
          <button class="pill-btn ghost" data-go="#/s/${r.s}/${r.from}">${I.book}</button>
        </div>
      </div>`).join('');
  } catch {
    if (list.isConnected) list.innerHTML = `<div class="card empty"><p>${tx('Die Verse konnten nicht geladen werden.')}</p><p class="small muted">${navigator.onLine ? tx('Bitte gleich nochmal versuchen.') : tx('Kein Internet. Speichere den Quran unter „Mehr → Offline speichern“.')}</p></div>`;
  }
}

// Tagesvers auf der Startseite füllen
async function fillDaily() {
  const box = document.getElementById('daily');
  if (!box) return;
  const { s, v } = CD.dailyRef();
  const info = Q.editionInfo(settings.edition);
  try {
    const [ar, tl, tr] = await Promise.all([Q.chapter(Q.ARABIC, s), Q.chapter(Q.TRANSLIT, s), info ? Q.chapter(settings.edition, s).catch(() => null) : null]);
    if (!box.isConnected) return;
    ST.dailyVerse();
    box.innerHTML = `
      <div class="daily-ar" lang="ar">${h(ar[v - 1])}</div>
      ${settings.showTranslit ? `<div class="say-la">${h(tl[v - 1])}</div>` : ''}
      ${tr && settings.showTrans ? `<div class="say-tl" dir="${info?.d === 'rtl' ? 'rtl' : 'ltr'}">${h(tr[v - 1])}</div>` : ''}
      <div class="small muted" style="margin-top:6px">${h(Q.surah(s).name)} ${s}:${v}</div>
      <div class="daily-act">
        <button class="pill-btn" data-card="${s}|${v}">${tx('Als Bild teilen')}</button>
        <button class="pill-btn ghost" data-go="#/s/${s}/${v}">${I.book} ${tx('Lesen')}</button>
      </div>`;
  } catch {
    if (box.isConnected) box.innerHTML = `<div class="small muted">${tx('Offline – der Vers des Tages braucht einmal Internet.')}</div>`;
  }
}

// Bildkarte: Vorschau, Farbe wählen, teilen. to = letzter Vers, item = fertiger Text (Dua, Name, Hadith), text = Teilen als Text
async function cardSheet(s, v, { to = v, item = null, text = null } = {}) {
  let theme = CD.THEMES.some(t => t.id === settings.cardTheme) ? settings.cardTheme : 'gold';
  openSheet(item ? tx('Als Bild teilen') : tx('Vers als Bild'), `
    <div class="card-prev"><div class="loading">${tx('Bild wird erstellt …')}</div></div>
    <div class="theme-row">${CD.THEMES.map(t => `<button class="theme-dot ${t.id === theme ? 'on' : ''}" data-theme="${t.id}" style="background:linear-gradient(135deg,${t.bg[0]},${t.bg[1]})" aria-label="${tx('Farbe {c}', { c: h(tx(t.name)) })}"><span style="background:${t.ar}"></span></button>`).join('')}</div>
    <button class="pill-btn" style="width:100%;justify-content:center;margin-top:12px" data-card-share>${tx('Teilen')}</button>
    ${text ? `<button class="pill-btn ghost" style="width:100%;justify-content:center;margin-top:8px" data-card-text>${tx('Als Text')}</button>` : ''}
    <p class="hint">${item ? tx('Das Bild passt genau in einen WhatsApp- oder Instagram-Status.') : LG.isRtl() ? tx('Das Bild zeigt den arabischen Vers. Es passt genau in einen WhatsApp- oder Instagram-Status.') : tx('Das Bild zeigt den arabischen Vers mit Übersetzung in deiner App-Sprache. Es passt genau in einen WhatsApp- oder Instagram-Status.')}</p>`, async sheet => {
    let canvas = null;
    const prev = sheet.querySelector('.card-prev');
    const paint = async () => {
      prev.classList.add('busy');
      try {
        canvas = item ? await CD.drawItem(item, theme) : await CD.draw(s, v, theme, to);
        if (!sheet.isConnected) return;
        prev.innerHTML = `<img alt="${item ? h(item.title || item.ref) : tx('Vorschau der Vers-Karte {r}', { r: `${s}:${v}` })}" src="${canvas.toDataURL('image/jpeg', 0.85)}">`;
      } catch {
        prev.innerHTML = `<div class="small muted">${tx('Offline – das Bild braucht den Vers einmal aus dem Internet.')}</div>`;
      }
      prev.classList.remove('busy');
    };
    sheet.addEventListener('click', async e => {
      const t = e.target.closest('[data-theme]');
      if (t) {
        theme = t.dataset.theme;
        settings.cardTheme = theme;
        save();
        sheet.querySelectorAll('.theme-dot').forEach(b => b.classList.toggle('on', b === t));
        return paint();
      }
      if (text && e.target.closest('[data-card-text]')) return text();
      if (e.target.closest('[data-card-share]') && canvas) {
        const r = await CD.share(canvas, s, v);
        if (r === 'downloaded') toast(tx('Bild gespeichert'));
        if (r === 'failed') toast(tx('Teilen nicht möglich'));
      }
    });
    paint();
  });
}

function shareChoice(s, v) {
  openSheet(tx('Vers {r} teilen', { r: `${s}:${v}` }), `
    <div class="list">
      <button class="set" data-card="${s}|${v}"><div class="grow">${tx('Als Bild')}<div class="small muted">${tx('Schöne Karte für den Status')}</div></div></button>
      <button class="set" data-share-text="${s}|${v}"><div class="grow">${tx('Als Text')}<div class="small muted">${tx('Arabisch, Lautschrift und Übersetzung')}</div></div></button>
    </div>`);
}

async function shareVerse(s, v) {
  const su = Q.surah(s);
  const [ar, tr, tl] = await Promise.all([Q.chapter(Q.ARABIC, s), Q.chapter(Q.TRANSLIT, s).catch(() => null), Q.editionInfo(settings.edition) ? Q.chapter(settings.edition, s).catch(() => null) : null]);
  const text = [ar[v - 1], tr?.[v - 1], tl?.[v - 1], `— ${su.name} ${s}:${v}`].filter(Boolean).join('\n\n');
  if (navigator.share) { try { await navigator.share({ text }); } catch { /* abgebrochen */ } return; }
  try { await navigator.clipboard.writeText(text); toast(tx('Vers kopiert')); } catch { toast(tx('Teilen nicht möglich')); }
}

async function shareApp() {
  const url = 'https://ayat-quran.github.io/';
  const text = tx('HikmAya – Quran lesen und hören mit Lautschrift und Übersetzung, Gebetszeiten, Qibla und Beten lernen. Kostenlos:');
  if (navigator.share) { try { await navigator.share({ title: 'HikmAya', text, url }); } catch { /* abgebrochen */ } return; }
  try { await navigator.clipboard.writeText(text + ' ' + url); toast(tx('Link kopiert')); } catch { toast(tx('Teilen nicht möglich')); }
}
// ---------- Hören ----------
function renderListen() {
  const st = A.state;
  const rec = (Q.RECITERS.find(r => r[0] === settings.reciter) || Q.RECITERS[0])[1];
  const cur = st.s ? Q.surah(st.s) : null;
  app.innerHTML = `
    <main class="screen">
      <h1 class="title">${tx('Hören')}</h1>
      <div class="hero">
        <div class="label">${cur ? (st.playing ? tx('Läuft gerade') : tx('Pausiert')) : tx('Rezitation')}</div>
        <div class="big">${cur ? h(cur.name) : tx('Wähle eine Sure')}</div>
        <div class="meta">${cur ? (st.basmala ? 'Basmala' : tx('Vers {v} von {n}', { v: st.v, n: cur.verses })) + ' · ' : ''}${h(rec)}</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="pill-btn" data-act="pick-reciter">${I.head} ${tx('Rezitator')}</button>
          ${cur ? `<button class="pill-btn ghost" style="color:var(--hi)" data-go="#/s/${st.s}/${st.v || 1}">${I.book} ${tx('Mitlesen')}</button>` : ''}
        </div>
      </div>
      ${PL.section(I)}
      <div class="section-h">${tx('Wiederholen')}</div>
      <div class="seg" id="rep">
        <button data-rep="off" class="${st.repeat === 'off' ? 'on' : ''}">${tx('Aus')}</button>
        <button data-rep="verse" class="${st.repeat === 'verse' ? 'on' : ''}">${tx('Vers')}</button>
        <button data-rep="surah" class="${st.repeat === 'surah' ? 'on' : ''}">${tx('Ganze Sure')}</button>
      </div>
      <div class="section-h">${tx('Suren')}</div>
      <div class="list">${Q.surahs().map(s => `
        <button class="row ${st.s === s.n ? 'playing' : ''}" data-listen="${s.n}">
          <div class="badge"><span>${s.n}</span></div>
          <div class="grow"><div class="name">${h(s.name)}</div><div class="small muted">${h(s.de)} · ${plural(s.verses, '{n} Vers', '{n} Verse')}</div></div>
          <span style="color:var(--accent);width:22px">${st.s === s.n && st.playing ? I.pause : I.play}</span>
        </button>`).join('')}</div>
      <p class="hint">${tx('Audio braucht Internet. Bei gesperrtem Bildschirm kann iOS die Wiedergabe nach einem Vers anhalten. Dann einfach im Sperrbildschirm auf Play tippen.')}</p>
    </main>`;
}

// ---------- Mini-Player ----------
function renderPlayer() {
  const st = A.state;
  if (!st.s) { playerEl.innerHTML = ''; return; }
  const s = Q.surah(st.s);
  playerEl.innerHTML = `
    <div class="mini">
      <div class="grow" data-go="#/s/${st.s}/${st.v || 1}"><b>${h(s.name)} · ${st.basmala ? 'Basmala' : tx('Vers {v}', { v: st.v })}</b><span>${st.error ? h(tx(st.error)) : st.loading ? tx('Lädt …') : h(A.reciterName())}${st.pl ? ` · ${h(st.pl.name)}` : ''}</span></div>
      <button data-pl="prev" aria-label="${tx('Zurück')}">${I.prevI}</button>
      <button class="main" data-pl="toggle" aria-label="${st.playing ? tx('Pause') : tx('Abspielen')}">${st.playing ? I.pause : I.play}</button>
      <button data-pl="next" aria-label="${tx('Weiter')}">${I.nextI}</button>
      <button data-pl="stop" aria-label="${tx('Schließen')}">${I.close}</button>
      <div class="prog"><i id="prog"></i></div>
    </div>`;
}
setInterval(() => { const p = document.getElementById('prog'); if (p) p.style.width = (A.progress() * 100).toFixed(1) + '%'; }, 500);

let lastActive = null;
A.onChange(st => {
  renderPlayer();
  if (route.playlist) { if (!document.querySelector('.sheet')) { const y = scrollY; plClick = PL.renderEditor(app, route.playlist, I, openSheet, closeSheet); scrollTo(0, y); } }
  else if (route.tab === 'listen' && !route.s) { const y = scrollY; renderListen(); scrollTo(0, y); }
  const btn = document.getElementById('play-surah');
  if (btn && route.s) { const on = st.s === route.s && st.playing; btn.classList.toggle('on', on); btn.innerHTML = on ? I.pause : I.play; }
  // Mitlesen: beim Abspielen leuchtet der aktuelle Vers, die anderen treten zurück
  document.body.classList.toggle('reading', !!(route.s && route.s === st.s && st.playing && !st.basmala));
  if (route.s && route.s === st.s && !st.basmala) {
    const el = document.getElementById('v' + st.v);
    if (el && el !== lastActive) {
      // alle anderen ausschalten: nach einem Neuzeichnen der Seite zeigt lastActive auf ein altes Element
      for (const o of document.querySelectorAll('.verse.active')) if (o !== el) o.classList.remove('active');
      el.classList.add('active');
      lastActive = el;
      const r = el.getBoundingClientRect();
      if (r.top < 80 || r.bottom > innerHeight - 160) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }
});

// ---------- Gebet ----------
let heading = null;
// Lernpfad- und Ramadan-Karten auf der Gebet-Seite
function extraCards() {
  const r = RM.cardText();
  const l = PT.learned(), t = PT.total();
  const more = `<button class="learn-card" data-go="#/duas"><div class="lc-pose lc-txt">🤲</div><div class="grow"><b>${tx('Duas für den Alltag')}</b><span>${tx('Beim Verlassen des Hauses, Essen, Schlafen und mehr')}</span></div><span class="chev">${I.right}</span></button>`
    + `<button class="learn-card" data-go="#/names"><div class="lc-pose lc-txt" lang="ar" style="font-family:'Amiri Quran',serif;font-size:22px">الله</div><div class="grow"><b>${tx('Die 99 Namen Allahs')}</b><span>${tx('Mit Bedeutung und Lautschrift')}</span></div><span class="chev">${I.right}</span></button>`;
  return `<button class="learn-card" data-go="#/path"><div class="lc-pose lc-txt">${l ? Math.round(l / t * 100) + '%' : I.book}</div><div class="grow"><b>${tx('Quran fürs Gebet lernen')}</b><span>${l ? tx('{l} von {t} Versen gelernt', { l, t }) : tx('Al-Fatiha und kurze Suren, Vers für Vers')}</span></div><span class="chev">${I.right}</span></button>`
    + (r ? `<button class="learn-card" data-go="#/ramadan"><div class="lc-pose lc-txt">☾</div><div class="grow"><b>${h(r.title)}</b><span>${h(r.sub)}</span></div><span class="chev">${I.right}</span></button>` : '')
    + more;
}

function renderPrayer() {
  const loc = settings.loc;
  if (!loc) {
    app.innerHTML = `
      <main class="screen">
        <h1 class="title">${tx('Gebet')}</h1>
        <div class="card empty">
          ${I.moon}
          <h2>${tx('Gebetszeiten &amp; Qibla')}</h2>
          <p class="muted">${tx('Für die Gebetszeiten und die Richtung nach Mekka braucht die App einmal deinen Standort. Die Zeiten werden danach direkt auf dem iPhone berechnet, auch ohne Internet.')}</p>
          <button class="pill-btn" data-act="locate">${I.loc} ${tx('Standort verwenden')}</button>
          <p class="small err" id="loc-err"></p>
        </div>
        <button class="learn-card" data-go="#/learn"><div class="lc-pose">${POSES.takbir}</div><div class="grow"><b>${tx('Beten lernen')}</b><span>${tx('Waschung &amp; Gebet Schritt für Schritt · 9 Sprachen')}</span></div><span class="chev">${I.right}</span></button><button class="learn-card" data-go="#/ghusl"><div class="lc-pose lc-txt">🚿</div><div class="grow"><b>${tx('Ganzkörperwaschung (Ghusl)')}</b><span>${tx('Schritt für Schritt in 3D · 9 Sprachen')}</span></div><span class="chev">${I.right}</span></button>${extraCards()}
      </main>`;
    return;
  }
  const now = new Date();
  const t = P.times(now);
  const nx = P.nextPrayer(now);
  const q = P.qibla();
  const method = tx((P.METHODS.find(m => m[0] === settings.method) || P.METHODS[0])[1]);
  app.innerHTML = `
    <main class="screen">
      <h1 class="title">${tx('Gebet')}</h1>
      <p class="sub-title">${h(loc.name || `${loc.lat}, ${loc.lng}`)} · ${h(P.hijri(now))}</p>
      <div class="hero prayer-hero">
        <div class="label">${nx.tomorrow ? tx('Nächstes Gebet (morgen)') : tx('Nächstes Gebet')}</div>
        <div class="big" style="font-size:28px">${h(tx(nx.de))} <span class="ar" style="font-size:24px">${nx.ar}</span></div>
        <div class="big num" id="countdown">–</div>
        <div class="meta">${tx('um {t} Uhr', { t: fmtTime(nx.at) })}</div>
      </div>
      <button class="learn-card" data-go="#/learn"><div class="lc-pose">${POSES.takbir}</div><div class="grow"><b>${tx('Beten lernen')}</b><span>${tx('Waschung &amp; Gebet Schritt für Schritt · 9 Sprachen')}</span></div><span class="chev">${I.right}</span></button><button class="learn-card" data-go="#/ghusl"><div class="lc-pose lc-txt">🚿</div><div class="grow"><b>${tx('Ganzkörperwaschung (Ghusl)')}</b><span>${tx('Schritt für Schritt in 3D · 9 Sprachen')}</span></div><span class="chev">${I.right}</span></button>${extraCards()}
      <div class="section-h">${tx('Heute')} <button data-act="prayer-settings">${h(method)}</button></div>
      <div class="list times">${P.PRAYERS.map(([k, de, ar]) => `
        <div class="t-row ${nx.key === k && !nx.tomorrow ? 'next' : t[k] < now ? 'past' : ''}">
          <span class="dot"></span>
          <div class="n">${tx(de)}<small>${ar}</small></div>
          <div class="v">${fmtTime(t[k])}</div>
        </div>`).join('')}</div>
      <div class="section-h">${tx('Qibla')}</div>
      <div class="card">
        <div class="compass-wrap">
          <div class="compass" id="compass">
            <div class="dial" id="dial">${[tx('N'), tx('O'), tx('S'), tx('W')].map((d, i) => `<span style="transform:rotate(${i * 90}deg)">${d}</span>`).join('')}</div>
            <div class="needle" id="needle" style="transform:rotate(${q}deg)">
              <svg viewBox="0 0 48 110"><path d="M24 0 40 34H30v62H18V34H8z" fill="var(--accent)"/><rect x="14" y="40" width="20" height="16" rx="2" fill="#111" transform="translate(0 0)"/><path d="M14 44h20" stroke="#c8a24a" stroke-width="2"/></svg>
            </div>
            <div class="center"></div>
          </div>
        </div>
        <div class="qibla-info">
          <b class="num">${Math.round(q)}°</b> <span class="muted">${tx('von Norden')}</span>
          <div class="small muted" id="compass-hint">${tx('Tippe auf „Kompass starten“ und halte das iPhone flach.')}</div>
          <button class="pill-btn" style="margin-top:12px" data-act="compass">${tx('Kompass starten')}</button>
        </div>
      </div>
      <div style="display:flex;gap:10px;margin-top:14px">
        <button class="pill-btn ghost" data-act="locate">${I.loc} ${tx('Standort aktualisieren')}</button>
      </div>
      <p class="small err" id="loc-err"></p>
      <p class="hint">${P.PRAYERS.some(([k]) => +(settings.adj?.[k] || 0)) ? tx('Die Zeiten werden nach der Methode „{m}“ berechnet, mit deinen Korrekturen.', { m: h(method) }) : tx('Die Zeiten werden nach der Methode „{m}“ berechnet.', { m: h(method) })} ${tx('Weicht deine Moschee ab, tippe oben rechts auf die Methode und pass die Minuten an.')}</p>
    </main>`;
  const tick = () => {
    const cd = document.getElementById('countdown');
    if (!cd) return;
    const ms = nx.at - Date.now();
    if (ms <= 0) return render(true);
    const hh = Math.floor(ms / 3600000), mm = Math.floor(ms / 60000) % 60, ss = Math.floor(ms / 1000) % 60;
    cd.textContent = `${hh}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
  };
  tick();
  const iv = setInterval(tick, 1000);
  cleanup.push(() => clearInterval(iv));
  if (compassOn) attachCompass();
}

let compassOn = false;
function onOrient(e) {
  let hd = null;
  if (typeof e.webkitCompassHeading === 'number') hd = e.webkitCompassHeading;
  else if (e.absolute && typeof e.alpha === 'number') hd = 360 - e.alpha;
  if (hd === null) return;
  heading = hd;
  const q = P.qibla();
  const dial = document.getElementById('dial');
  if (!dial) return;
  dial.style.transform = `rotate(${-hd}deg)`;
  document.getElementById('needle').style.transform = `rotate(${q - hd}deg)`;
  const diff = Math.abs(((q - hd + 540) % 360) - 180);
  document.getElementById('compass').classList.toggle('aligned', diff < 5);
  document.getElementById('compass-hint').textContent = diff < 5 ? tx('Du schaust Richtung Qibla ✓') : (((q - hd + 360) % 360) < 180 ? tx('Dreh dich {d}° nach rechts.', { d: Math.round(diff) }) : tx('Dreh dich {d}° nach links.', { d: Math.round(diff) }));
}
function attachCompass() {
  const ev = 'ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation';
  window.addEventListener(ev, onOrient);
  cleanup.push(() => window.removeEventListener(ev, onOrient));
}
async function startCompass() {
  try {
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
      const r = await DeviceOrientationEvent.requestPermission();
      if (r !== 'granted') return toast(tx('Kompass nicht erlaubt'));
    }
  } catch { return toast(tx('Kompass nicht verfügbar')); }
  compassOn = true;
  attachCompass();
  setTimeout(() => { if (heading === null) { const el = document.getElementById('compass-hint'); if (el) el.textContent = tx('Kein Kompass gefunden. Auf dem iPhone funktioniert er, am Computer nicht.'); } }, 2500);
}

// ---------- Moscheen ----------
let mosqueCache = null;
function renderMosques() {
  const loc = settings.loc;
  app.innerHTML = `
    <main class="screen">
      <h1 class="title">${tx('Moscheen')}</h1>
      ${loc ? `<p class="sub-title">${tx('in der Nähe von {p}', { p: h(loc.name || `${loc.lat}, ${loc.lng}`) })}</p>` : ''}
      <div id="m-list" style="margin-top:14px">${loc ? `<div class="loading">${tx('Suche Moscheen …')}</div>` : `
        <div class="card empty">${I.mosque}<h2>${tx('Moscheen in deiner Nähe')}</h2><p class="muted">${tx('Weltweit, egal wo du gerade bist. Dafür braucht die App deinen Standort.')}</p><button class="pill-btn" data-act="locate">${I.loc} ${tx('Standort verwenden')}</button><p class="small err" id="loc-err"></p></div>`}</div>
      ${loc ? `<button class="pill-btn ghost" style="margin-top:14px" data-act="locate-mosques">${I.loc} ${tx('Standort aktualisieren')}</button><p class="small err" id="loc-err"></p>` : ''}
      <p class="hint" id="m-src">${tx('Moschee-Daten: Overture Maps Foundation. Kleinere Moscheen und Gebetsräume fehlen manchmal. Tippe auf eine Moschee für die Route.')}</p>
    </main>`;
  if (!loc) return;
  const myRoute = location.hash;
  const key = `${loc.lat},${loc.lng}`;
  const data = mosqueCache?.key === key ? Promise.resolve(mosqueCache.data) : M.nearby(loc).then(d => (mosqueCache = { key, data: d }, d));
  data.then(d => {
    if (location.hash !== myRoute || !document.getElementById('m-list')) return;
    const list = d.list.slice(0, 40);
    const far = d.radius > 50000;
    document.getElementById('m-list').innerHTML = list.length ? `
      <div class="section-h" style="margin-top:4px">${far ? tx('Keine Moschee im Umkreis von 50 km. Die nächsten:') : tx('{n} im Umkreis von {r} km', { n: list.length, r: d.radius / 1000 })}</div>
      <div class="list">${list.map((m, i) => `
        <button class="row mosque" data-mosque="${i}">
          <div class="badge"><span>${i + 1}</span></div>
          <div class="grow"><div class="name">${h(m.name)}</div><div class="addr">${h(m.addr || m.nameAr || tx('Adresse unbekannt'))}</div></div>
          <span class="dist">${M.fmtDist(m.dist)}</span>
        </button>`).join('')}</div>` : `<div class="card empty muted">${tx('Im Umkreis von 300 km ist keine Moschee eingetragen.')}</div>`;
    document.getElementById('m-list').onclick = e => {
      const b = e.target.closest('[data-mosque]');
      if (b) mosqueSheet(list[+b.dataset.mosque]);
    };
  }).catch(err => {
    console.error('Moscheen', err);
    if (location.hash !== myRoute) return;
    document.getElementById('m-list').innerHTML = `<div class="card empty"><p>${tx('Die Suche hat nicht geklappt.')}</p><p class="small muted">${navigator.onLine ? tx('Die Moschee-Daten konnten nicht geladen werden. Bitte gleich nochmal versuchen.') : tx('Kein Internet. Gespeicherte Gegenden gehen auch offline.')}</p><button class="pill-btn" data-act="reload">${tx('Nochmal')}</button></div>`;
  });
}

function mosqueSheet(m) {
  openSheet(m.name, `
    <div class="card">
      ${m.nameAr ? `<div style="font-family:'Amiri Quran',serif;font-size:22px;direction:rtl;color:var(--accent-ink)">${h(m.nameAr)}</div>` : ''}
      <div class="dist" style="font-size:20px">${tx('{d} entfernt', { d: M.fmtDist(m.dist) })}</div>
      ${m.addr ? `<p style="margin:8px 0 0">${h(m.addr)}</p>` : ''}
      ${m.phone ? `<p style="margin:8px 0 0"><a href="tel:${h(m.phone.replace(/\s/g, ''))}">${h(m.phone)}</a></p>` : ''}
      ${m.web && /^https?:\/\//.test(m.web) ? `<p style="margin:8px 0 0"><a href="${h(m.web)}" target="_blank" rel="noopener">${tx('Webseite')}</a></p>` : ''}
    </div>
    <div style="display:grid;gap:10px;margin-top:14px">
      <a class="pill-btn" style="justify-content:center;text-decoration:none" href="${M.appleMaps(m)}" target="_blank" rel="noopener">${tx('Route mit Apple Karten')}</a>
      <a class="pill-btn ghost" style="justify-content:center;text-decoration:none" href="${M.googleMaps(m)}" target="_blank" rel="noopener">${tx('Route mit Google Maps')}</a>
    </div>`);
}

// ---------- Mehr ----------
function renderMore() {
  const info = Q.editionInfo(settings.edition);
  const ln = info ? Q.langName({ c: info.code, l: info.lang }).de : '–';
  const rec = (Q.RECITERS.find(r => r[0] === settings.reciter) || Q.RECITERS[0])[1];
  const method = (P.METHODS.find(m => m[0] === settings.method) || P.METHODS[0])[1];
  app.innerHTML = `
    <main class="screen">
      <h1 class="title">${tx('Mehr')}</h1>
      <div class="share-card">
        <div class="hadith-ar" lang="ar">مَنْ دَلَّ عَلَى خَيْرٍ فَلَهُ مِثْلُ أَجْرِ فَاعِلِهِ</div>
        <div class="hadith-la">Man dalla ʿalā khayrin fa-lahū mithlu ajri fāʿilih.</div>
        <div class="hadith-tl">${tx('„Wer zu etwas Gutem hinführt, erhält den gleichen Lohn wie der, der es tut.“')}</div>
        <div class="hadith-src">Sahih Muslim 1893</div>
        <button class="pill-btn" data-act="share-app">${I.share} ${tx('HikmAya teilen')}</button>
      </div>
      <div class="section-h">${tx('Rückblick')}</div>
      <div class="list"><button class="set" data-act="recap-year"><span style="font-size:20px;width:22px;text-align:center" aria-hidden="true">🎁</span><div class="grow">${tx('Mein {y} mit HikmAya', { y: RM.now().getFullYear() })}<div class="small muted">${tx('Deine Zahlen als Bild zum Teilen')}</div></div></button></div>
      <div class="section-h">${tx('Sprache &amp; Darstellung')}</div>
      <div class="list"><button class="set" data-act="ui-lang">${I.globe}<div class="grow">Language · Sprache · Dil</div><span class="val">${h(LG.LANGS.find(l => l[0] === LG.lang())[1])}</span></button></div>
      <div style="height:8px"></div>
      <div class="list"><button class="set" data-act="appearance">${I.moon}<div class="grow">${tx('Hell, Dunkel &amp; Farbe')}</div><span class="val">${h(tx(TH.MODES.find(m => m[0] === (settings.themeMode || 'system'))[1]))}</span></button></div>
      <div class="section-h">${tx('Lesen')}</div>
      <div class="list">
        <button class="set" data-act="pick-lang">${I.globe}<div class="grow">${tx('Sprache der Übersetzung')}</div><span class="val">${h(ln)}</span></button>
        <label class="set"><span class="grow">${tx('Lautschrift anzeigen')}</span><input type="checkbox" class="switch" data-set="showTranslit" ${settings.showTranslit ? 'checked' : ''}></label>
        <label class="set"><span class="grow">${tx('Übersetzung anzeigen')}</span><input type="checkbox" class="switch" data-set="showTrans" ${settings.showTrans ? 'checked' : ''}></label>
        <div class="set" style="display:block"><div style="display:flex;justify-content:space-between"><span>${tx('Arabische Schriftgröße')}</span><span class="muted" id="ar-val">${settings.arSize}</span></div><input type="range" min="22" max="48" step="1" value="${settings.arSize}" id="ar-size"><div class="v-ar" id="ar-prev" style="margin:0">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div></div>
      </div>
      <div class="section-h">${tx('Hören')}</div>
      <div class="list"><button class="set" data-act="pick-reciter">${I.head}<div class="grow">${tx('Rezitator')}</div><span class="val">${h(rec)}</span></button></div>
      <div class="section-h">${tx('Gebet')}</div>
      <div class="list"><button class="set" data-act="prayer-settings">${I.moon}<div class="grow">${tx('Berechnung')}</div><span class="val">${h(tx(method))} · ${settings.madhab === 'Hanafi' ? 'Hanafi' : tx('Standard')}</span></button></div>
      <div class="section-h">${tx('Offline')}</div>
      <div class="list"><button class="set" data-act="offline">${I.cloud}<div class="grow">${tx('Quran offline speichern')}<div class="small muted" id="off-txt">${tx('Arabisch, Lautschrift und {l} für alle 114 Suren', { l: h(ln) })}</div></div></button></div>
      ${FEEDBACK_KEY ? `<div class="section-h">${tx('Deine Meinung')}</div>
      <div class="list"><button class="set" data-act="feedback"><span style="font-size:20px;width:22px;text-align:center" aria-hidden="true">💡</span><div class="grow">${tx('Verbesserung vorschlagen')}<div class="small muted">${tx('Wünsche, Ideen und Fehler anonym schicken')}</div></div></button></div>` : ''}
      <div class="section-h">${tx('Über die App')}</div>
      <div class="list"><button class="set" data-act="about">${I.info}<div class="grow">${tx('Quellen &amp; Datenschutz')}</div></button></div>
      <p class="hint" style="text-align:center">HikmAya · Version 1<br>${tx('Der Name verbindet Hikma (Weisheit) und Aya (Vers): die Weisheit der Verse des Qurans.')}</p>
    </main>`;
  const r = document.getElementById('ar-size');
  r.addEventListener('input', () => {
    settings.arSize = +r.value;
    document.documentElement.style.setProperty('--ar-size', r.value + 'px');
    document.getElementById('ar-val').textContent = r.value;
    save();
  });
}

function langSheet() {
  const all = Q.languages().map(l => ({ ...l, n: Q.langName(l) })).sort((a, b) => a.n.de.localeCompare(b.n.de, LG.lang()));
  const curInfo = Q.editionInfo(settings.edition);
  const top = ['de', 'en', 'tr', 'fr', 'bs', 'sq', 'ur', 'id'];
  const rowHtml = l => `<button class="check-row" data-lang="${h(l.c)}|${h(l.l)}"><span class="tick">${curInfo?.lang === l.l ? '✓' : ''}</span><div class="grow"><div>${h(l.n.de)}</div>${l.n.self ? `<div class="small muted">${h(l.n.self)}</div>` : ''}</div><span class="small muted">${l.e.length > 1 ? tx('{n} Übersetzungen', { n: l.e.length }) : ''}</span></button>`;
  openSheet(tx('Sprache ({n})', { n: all.length }), `
    <label class="search">${I.search}<input id="lq" type="search" placeholder="${tx('Sprache suchen')}" autocomplete="off"></label>
    <div id="lang-list"></div>`, sheet => {
    const box = sheet.querySelector('#lang-list');
    const fill = q => {
      const nq = norm(q);
      const f = all.filter(l => !q || norm(l.n.de).includes(nq) || norm(l.n.self).includes(nq) || norm(l.l).includes(nq));
      const pop = q ? [] : f.filter(l => top.includes(l.c));
      box.innerHTML = (pop.length ? `<div class="section-h" style="margin-top:4px">${tx('Häufig')}</div><div class="list">${pop.map(rowHtml).join('')}</div><div class="section-h">${tx('Alle Sprachen')}</div>` : '') + `<div class="list">${f.map(rowHtml).join('') || `<div class="empty muted">${tx('Nichts gefunden.')}</div>`}</div>`;
    };
    fill('');
    sheet.querySelector('#lq').addEventListener('input', e => fill(e.target.value));
    box.addEventListener('click', e => {
      const b = e.target.closest('[data-lang]');
      if (!b) return;
      const l = all.find(x => x.l === b.dataset.lang.split('|')[1]);
      if (l.e.length === 1) return setEdition(l.e[0].id);
      editionSheet(l);
    });
  });
}
function editionSheet(l) {
  openSheet(Q.langName(l).de, `<p class="hint" style="margin-top:0">${tx('Wähle eine Übersetzung:')}</p><div class="list">${l.e.map(e => `<button class="check-row" data-ed="${h(e.id)}"><span class="tick">${settings.edition === e.id ? '✓' : ''}</span><div class="grow">${h(e.a)}</div></button>`).join('')}</div>`, sheet => {
    sheet.addEventListener('click', e => { const b = e.target.closest('[data-ed]'); if (b) setEdition(b.dataset.ed); });
  });
}
function setEdition(id) {
  settings.edition = id;
  settings.editionPicked = true;
  settings.showTrans = true;
  save();
  closeSheet();
  toast(tx('Übersetzung geändert'));
  render();
}

function reciterSheet() {
  openSheet(tx('Rezitator'), `<div class="list">${Q.RECITERS.map(([id, n]) => `<button class="check-row" data-rec="${id}"><span class="tick">${settings.reciter === id ? '✓' : ''}</span><div class="grow">${h(n)}</div><span class="v-act" data-try="${id}" aria-label="${tx('Probe hören')}">${I.play}</span></button>`).join('')}</div><p class="hint">${tx('▶ spielt eine kurze Probe (Sure 112).')}</p>`, sheet => {
    sheet.addEventListener('click', e => {
      const t = e.target.closest('[data-try]');
      if (t) { e.stopPropagation(); settings.reciter = t.dataset.try; save(); A.play(112, 1); return; }
      const b = e.target.closest('[data-rec]');
      if (!b) return;
      settings.reciter = b.dataset.rec;
      save();
      if (A.state.s) A.play(A.state.s, A.state.basmala ? 1 : A.state.v);
      closeSheet();
      render();
      toast(tx('Rezitator geändert'));
    });
  });
}

function prayerSettingsSheet() {
  const adjRow = ([k, de]) => {
    const a = +(settings.adj?.[k] || 0);
    const t = P.times();
    return `<div class="adj-row" data-adj-row="${k}">
      <div class="grow"><div>${tx(de)}</div><div class="small muted">${t ? tx('{t} Uhr', { t: fmtTime(t[k]) }) : ''}</div></div>
      <button class="adj-btn" data-adj="${k}|-1" aria-label="${tx('{p} eine Minute früher', { p: tx(de) })}">−</button>
      <span class="adj-val num">${a > 0 ? '+' : ''}${a} min</span>
      <button class="adj-btn" data-adj="${k}|1" aria-label="${tx('{p} eine Minute später', { p: tx(de) })}">+</button>
    </div>`;
  };
  const hasAdj = P.PRAYERS.some(([k]) => +(settings.adj?.[k] || 0));
  openSheet(tx('Berechnung'), `
    <div class="section-h" style="margin-top:0">${tx('Methode')}</div>
    <div class="list">${P.METHODS.map(([id, n]) => `<button class="check-row" data-method="${id}"><span class="tick">${settings.method === id ? '✓' : ''}</span><div class="grow">${h(tx(n))}</div></button>`).join('')}</div>
    <p class="hint">${tx('Viele türkische Moscheen in Deutschland (z. B. DITIB) richten sich nach Diyanet. Andere nutzen eigene Pläne. Vergleiche mit dem Aushang deiner Moschee.')}</p>
    <div class="section-h">${tx('Asr-Zeit')}</div>
    <div class="seg"><button data-madhab="Shafi" class="${settings.madhab !== 'Hanafi' ? 'on' : ''}">${tx('Standard')}</button><button data-madhab="Hanafi" class="${settings.madhab === 'Hanafi' ? 'on' : ''}">Hanafi</button></div>
    <div class="section-h">${tx('An deine Moschee anpassen')}</div>
    <p class="hint" style="margin-top:-4px">${tx('Leg den Gebetsplan deiner Moschee daneben und verschieb jedes Gebet um ein paar Minuten, bis es passt.')}</p>
    <div class="list" id="adj-list">${P.PRAYERS.map(adjRow).join('')}</div>
    ${hasAdj ? `<button class="pill-btn ghost" style="margin-top:10px" data-adj-reset="1">${tx('Korrekturen zurücksetzen')}</button>` : ''}
    <div class="section-h">${tx('Sommer im Norden')}</div>
    <p class="hint" style="margin-top:-4px">${tx('In Deutschland wird es im Sommer nachts kaum richtig dunkel. Dann lassen sich Fadschr und Ischa nicht normal berechnen, und man braucht eine Ersatzregel.')}</p>
    <div class="list">${P.HLR.map(([id, n, d]) => `<button class="check-row" data-hlr="${id}"><span class="tick">${(settings.hlr || 'auto') === id ? '✓' : ''}</span><div class="grow"><div>${h(tx(n))}</div><div class="small muted">${h(tx(d))}</div></div></button>`).join('')}</div>`, sheet => {
    sheet.addEventListener('click', e => {
      const adj = e.target.closest('[data-adj]');
      if (adj) {
        const [k, d] = adj.dataset.adj.split('|');
        settings.adj = { ...(settings.adj || {}) };
        settings.adj[k] = Math.max(-60, Math.min(60, +(settings.adj[k] || 0) + +d));
        save();
        for (const row of sheet.querySelectorAll('[data-adj-row]')) row.outerHTML = adjRow(P.PRAYERS.find(p => p[0] === row.dataset.adjRow));
        if (route.tab === 'prayer' && !route.learn && !route.ramadan && !route.path && !route.names && !route.duas) render(true);
        return;
      }
      const m = e.target.closest('[data-method]');
      const md = e.target.closest('[data-madhab]');
      const hl = e.target.closest('[data-hlr]');
      const rs = e.target.closest('[data-adj-reset]');
      if (!m && !md && !hl && !rs) return;
      if (m) settings.method = m.dataset.method;
      if (md) settings.madhab = md.dataset.madhab;
      if (hl) settings.hlr = hl.dataset.hlr;
      if (rs) settings.adj = {};
      save();
      const y = sheet.scrollTop;
      closeSheet();
      render();
      prayerSettingsSheet();
      const ns = document.querySelector('.sheet');
      if (ns) ns.scrollTop = y;
    });
  });
}

async function offlineDownload(btn) {
  const eds = [Q.ARABIC, Q.TRANSLIT];
  if (Q.editionInfo(settings.edition)) eds.push(settings.edition);
  const txt = document.getElementById('off-txt');
  btn.disabled = true;
  try {
    await Q.downloadAll(eds, (d, t) => { if (txt) txt.textContent = tx('Lade … {p} %', { p: Math.round(d / t * 100) }); });
    if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});
    if (txt) txt.textContent = tx('Gespeichert ✓ – Lesen geht jetzt auch ohne Internet');
    toast(tx('Quran offline gespeichert'));
  } catch {
    if (txt) txt.textContent = tx('Abgebrochen. Internet prüfen und nochmal tippen.');
  }
  btn.disabled = false;
}

function aboutSheet() {
  const info = Q.editionInfo(settings.edition);
  openSheet(tx('Quellen & Datenschutz'), `
    <div class="card stack small">
      <div><b>${tx('Arabischer Quran-Text:')}</b> ${tx('Tanzil Quran Text (Uthmani, Version 1.1), © 2007–2021 Tanzil Project, Lizenz: Creative Commons Attribution 3.0. Der Text wird unverändert verwendet. Updates und Original:')} <a href="https://tanzil.net" target="_blank" rel="noopener">tanzil.net</a></div>
      <div><b>${tx('Lautschrift:')}</b> ${tx('wird von HikmAya automatisch aus dem arabischen Text erzeugt. Sie ist eine Lesehilfe und ersetzt nicht das Lernen der arabischen Aussprache.')}</div>
      <div><b>${tx('Übersetzungen:')}</b> <a href="https://quranenc.com" target="_blank" rel="noopener">QuranEnc.com</a> ${tx('(Encyclopedia of the Translations of the Meanings of the Noble Quran), unverändert, mit Fußnoten.')}${info ? ' ' + tx('Aktuell: {a}, Version {v}.', { a: h(info.a), v: h(info.v) }) : ''} ${tx('Hinweise zu einer Übersetzung bitte direkt an QuranEnc.com.')}</div>
      <div><b>${tx('Rezitation:')}</b> ${tx('Audio von everyayah.com. Die Rechte an den Aufnahmen liegen bei den Rezitatoren.')} Quran data provided by Quran Foundation (<a href="https://quran.foundation" target="_blank" rel="noopener">quran.foundation</a>).</div>
      <div><b>${tx('Buch-Ansicht:')}</b> ${tx('Seitenaufteilung nach Tanzil Quran Metadata (tanzil.net), Lizenz: Creative Commons Attribution 3.0. Tajwīd-Farben nach')} <a href="https://github.com/cpfair/quran-tajweed" target="_blank" rel="noopener">quran-tajweed</a> (Collin Fair), ${tx('Lizenz:')} CC BY 4.0, ${tx('von HikmAya auf den Tanzil-Text 1.1 umgerechnet.')}</div>
      <div><b>${tx('Gebetszeiten:')}</b> ${tx('berechnet mit adhan-js (MIT-Lizenz), direkt auf dem iPhone.')}</div>
      <div><b>${tx('3D-Figur:')}</b> ${tx('selbst gebaut, gezeichnet mit three.js (MIT-Lizenz).')}</div>
      <div><b>${tx('Moscheen:')}</b> Overture Maps Foundation (<a href="https://overturemaps.org" target="_blank" rel="noopener">overturemaps.org</a>), ${tx('Lizenz:')} CDLA Permissive 2.0. <b>${tx('Städte:')}</b> GeoNames (<a href="https://www.geonames.org" target="_blank" rel="noopener">geonames.org</a>), ${tx('Lizenz:')} CC BY 4.0. ${tx('Monatlich aktualisiert.')}</div>
      <div><b>${tx('Schrift:')}</b> Amiri Quran (SIL Open Font License).</div>
    </div>
    <div class="section-h">${tx('Datenschutz')}</div>
    <div class="card stack small">
      <div>${tx('Kein Konto, keine Werbung, kein Tracking. Lesezeichen und Einstellungen bleiben nur auf deinem iPhone.')}</div>
      <div>${tx('Übersetzungen werden von QuranEnc.com geladen, Rezitationen von everyayah.com.')}</div>
      <div>${tx('Dein Standort verlässt das iPhone nicht. Für Moscheen und den Ortsnamen lädt die App nur grobe Kartenausschnitte von rund 50 × 50 km von ihrer eigenen Adresse (ayat-quran.github.io) und rechnet die Entfernungen auf dem Gerät aus.')}</div>
      <div>${tx('Für den Rückblick zählt die App, wie viele Verse du liest und anhörst. Diese Zahlen liegen nur auf deinem Gerät und werden nirgendwohin gesendet. Sie verlassen das Handy nur, wenn du selbst ein Rückblick-Bild teilst.')}</div>
      <div>${tx('Routen öffnest du selbst in Apple Karten oder Google Maps. Erst dann gehen das Ziel und dein Standort an den jeweiligen Anbieter.')}</div>
      <div>${tx('Die App liegt bei GitHub Pages (GitHub Inc., USA). Beim Aufruf speichert GitHub technisch nötige Daten wie deine IP-Adresse.')}</div>
      <div>${tx('Die Gebetszeiten werden ohne Internet berechnet.')}</div>
      ${FEEDBACK_KEY ? `<div>${tx('Vorschläge gehen über den Dienst Web3Forms (Web3Creative, Indien) per E-Mail an uns: dein Text, die App-Sprache, bei Fehlern der Gerätetyp und deine E-Mail-Adresse, falls du sie angibst. Wir nutzen sie nur, um dir zu antworten. Web3Forms kann dabei auch deine IP-Adresse speichern.')}</div>` : ''}
    </div>`);
}

// ---------- Verbesserungsvorschläge ----------
// Web3Forms leitet die Vorschläge als E-Mail weiter. Der Schlüssel darf öffentlich sein, die Zieladresse kennt nur
// der Dienst. Leerer Schlüssel = Eintrag ausgeblendet.
const FEEDBACK_KEY = '0857c9ec-b790-48a7-9fb0-3e50452da8a0';
// Betreff immer auf Deutsch, damit sich die Mails im Postfach sortieren lassen
const FEEDBACK_KINDS = [['Idee', '💡'], ['Fehler', '🐞'], ['Übersetzung', '🌍'], ['Sonstiges', '💬']];
async function sendFeedback(kind, text, mail) {
  const r = await fetch('https://api.web3forms.com/submit', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, signal: AbortSignal.timeout(15000),
    // Gerätetyp nur bei Fehlern, dort hilft er bei der Suche; email = Antwortadresse, nur wenn angegeben
    body: JSON.stringify({ access_key: FEEDBACK_KEY, subject: `HikmAya: ${kind}`, from_name: 'HikmAya App', Art: kind, Vorschlag: text, ...(mail ? { email: mail } : {}), 'App-Sprache': LG.lang(), ...(kind === 'Fehler' ? { Gerät: navigator.userAgent } : {}) })
  });
  if (!r.ok || !(await r.json()).success) throw new Error('feedback ' + r.status);
}
function feedbackSheet() {
  let kind = 'Idee', busy = false;
  openSheet(tx('Verbesserung vorschlagen'), `
    <p class="small muted" style="margin:0 4px 12px">${tx('Was fehlt dir, was stört dich? Jeder Vorschlag wird gelesen.')}</p>
    <div class="lang-chips" style="flex-wrap:wrap">${FEEDBACK_KINDS.map(([k, e]) => `<button data-fb-kind="${k}" aria-pressed="${k === kind}" class="${k === kind ? 'on' : ''}">${e} ${tx(k)}</button>`).join('')}</div>
    <textarea class="fb-text" id="fb-text" rows="6" maxlength="3000" placeholder="${tx('Schreib hier deinen Vorschlag …')}" aria-label="${tx('Dein Vorschlag')}"></textarea>
    <input class="fb-text" id="fb-mail" type="email" inputmode="email" autocomplete="email" autocapitalize="off" maxlength="200" placeholder="${tx('Deine E-Mail (freiwillig, für eine Antwort)')}" aria-label="${tx('Deine E-Mail (freiwillig, für eine Antwort)')}">
    <button class="pill-btn" style="width:100%;justify-content:center;margin-top:12px" data-fb-send>${tx('Anonym senden')}</button>
    <p class="hint" data-fb-device hidden>${tx('Bei Fehlern schickt die App den Gerätetyp mit, damit wir den Fehler finden.')}</p>
    <p class="hint">${tx('Ohne E-Mail-Adresse bleibt dein Vorschlag anonym. Mit Adresse können wir dir antworten.')}</p>`, sheet => {
    const box = sheet.querySelector('#fb-text'), mail = sheet.querySelector('#fb-mail'), send = sheet.querySelector('[data-fb-send]');
    const label = () => { send.textContent = mail.value.trim() ? tx('Senden') : tx('Anonym senden'); };
    mail.addEventListener('input', label);
    box.value = settings.feedbackDraft || '';
    // Entwurf behalten, falls man das Fenster schließt oder das Senden scheitert
    box.addEventListener('input', () => { settings.feedbackDraft = box.value; save(); });
    sheet.addEventListener('click', async e => {
      const k = e.target.closest('[data-fb-kind]'), btn = e.target.closest('[data-fb-send]');
      if (k) {
        kind = k.dataset.fbKind;
        for (const x of sheet.querySelectorAll('[data-fb-kind]')) { x.classList.toggle('on', x === k); x.setAttribute('aria-pressed', x === k); }
        sheet.querySelector('[data-fb-device]').hidden = kind !== 'Fehler';
      }
      if (!btn || busy) return;
      const text = box.value.trim();
      if (!text) { toast(tx('Bitte schreib zuerst etwas.')); return box.focus(); }
      if (!mail.checkValidity()) { toast(tx('Bitte prüf deine E-Mail-Adresse.')); return mail.focus(); }
      busy = true; btn.disabled = true; btn.textContent = tx('Wird gesendet …');
      try {
        await sendFeedback(kind, text, mail.value.trim());
        delete settings.feedbackDraft; save();
        if (sheet.isConnected) closeSheet();
        toast(tx('Danke! Dein Vorschlag ist angekommen.'));
      } catch {
        toast(tx('Senden hat nicht geklappt. Dein Text bleibt gespeichert, versuch es später noch einmal.'));
      }
      busy = false; btn.disabled = false; label();
    });
  });
}

// ---------- Rückblick ----------
function recapSheet(kind) {
  const data = RC.build(kind);
  if (data.stats.length < 2) {
    return openSheet(tx('Rückblick'), `<div class="card empty"><p>${tx('Noch zu wenig für einen Rückblick.')}</p><p class="small muted">${kind === 'ramadan' ? tx('Die App zählt mit, wenn du Verse liest, anhörst oder den Vers des Tages ansiehst, und wenn du Fastentage und Juz abhakst. Alles bleibt auf deinem Handy.') : tx('Die App zählt mit, wenn du Verse liest, anhörst oder den Vers des Tages ansiehst. Alles bleibt auf deinem Handy.')}</p></div>`);
  }
  let theme = CD.THEMES.some(t => t.id === settings.cardTheme) ? settings.cardTheme : 'gold';
  openSheet(kind === 'ramadan' ? tx('Mein Ramadan') : tx('Mein Jahr'), `
    <div class="card-prev"><div class="loading">${tx('Bild wird erstellt …')}</div></div>
    <div class="theme-row">${CD.THEMES.map(t => `<button class="theme-dot ${t.id === theme ? 'on' : ''}" data-rtheme="${t.id}" style="background:linear-gradient(135deg,${t.bg[0]},${t.bg[1]})" aria-label="${tx('Farbe {c}', { c: h(tx(t.name)) })}"><span style="background:${t.ar}"></span></button>`).join('')}</div>
    <button class="pill-btn" style="width:100%;justify-content:center;margin-top:12px" data-recap-share>${tx('Teilen')}</button>
    <p class="hint">${tx('Die Zahlen hat nur dein Handy gezählt. Niemand außer dir sieht sie, bis du das Bild teilst.')}</p>`, async sheet => {
    let canvas = null;
    const prev = sheet.querySelector('.card-prev');
    const paint = async () => {
      canvas = await RC.draw(data, theme);
      if (!prev.isConnected) return;
      prev.innerHTML = `<img alt="${tx('Vorschau des Rückblicks')}" src="${canvas.toDataURL('image/jpeg', 0.85)}">`;
    };
    paint();
    sheet.addEventListener('click', async e => {
      const t = e.target.closest('[data-rtheme]');
      if (t) {
        theme = t.dataset.rtheme;
        settings.cardTheme = theme; save();
        sheet.querySelectorAll('[data-rtheme]').forEach(b => b.classList.toggle('on', b === t));
        return paint();
      }
      if (e.target.closest('[data-recap-share]') && canvas) {
        const r = await CD.share(canvas, 'rueckblick', data.title.replace(/\D/g, ''));
        if (r === 'downloaded') toast(tx('Bild gespeichert'));
        else if (r === 'failed') toast(tx('Teilen nicht möglich'));
      }
    });
  });
}

// ---------- Sprache der App ----------
function uiLangSheet() {
  openSheet('Language · Sprache · Dil', `
    <div class="list">${LG.LANGS.map(([id, n]) => `<button class="check-row" data-uilang="${id}"><span class="tick">${LG.lang() === id ? '✓' : ''}</span><div class="grow">${h(n)}</div></button>`).join('')}</div>
    <p class="hint">${tx('Die Übersetzung des Quran passt sich an, solange du keine eigene gewählt hast.')}</p>`, sheet => {
    sheet.addEventListener('click', e => {
      const b = e.target.closest('[data-uilang]');
      if (!b) return;
      const wasRtl = LG.isRtl();
      LG.setLang(b.dataset.uilang);
      // Wechsel der Schreibrichtung: Seite neu laden, sonst bleibt das Layout halb gespiegelt
      if (wasRtl !== LG.isRtl()) return location.reload();
      closeSheet();
      render();
      renderPlayer();
    });
  });
}

// ---------- Darstellung ----------
function appearanceSheet() {
  const mode = settings.themeMode || 'system';
  const accent = settings.accent || 'gold';
  const showTimes = mode === 'time' || TH.usesFallback();
  openSheet(tx('Darstellung'), `
    <div class="section-h" style="margin-top:0">${tx('Modus')}</div>
    <div class="list">${TH.MODES.map(([id, n, d]) => `<button class="check-row" data-tmode="${id}"><span class="tick">${mode === id ? '✓' : ''}</span><div class="grow"><div>${h(tx(n))}</div><div class="small muted">${h(tx(d))}</div></div></button>`).join('')}</div>
    ${mode === 'prayer' && settings.loc ? (() => { const t = P.times(); return t ? `<p class="hint">${tx('Heute dunkel ab {a} Uhr (Maghrib) bis {b} Uhr (Fadschr). Die Zeiten folgen deinen Gebetszeiten.', { a: fmtTime(t.maghrib), b: fmtTime(t.fajr) })}</p>` : ''; })() : ''}
    ${TH.usesFallback() ? `<p class="hint">${tx('Für die Gebetszeiten fehlt dein Standort. Bis du ihn im Tab Gebet freigibst, gelten diese Uhrzeiten:')}</p>` : ''}
    ${showTimes ? `<div class="time-row">
      <label>${tx('Dunkel ab')}<input type="time" data-dark="darkFrom" value="${h(settings.darkFrom || '21:00')}"></label>
      <label>${tx('Hell ab')}<input type="time" data-dark="darkTo" value="${h(settings.darkTo || '06:00')}"></label>
    </div>` : ''}
    <div class="section-h">${tx('Farbe')}</div>
    <div class="theme-row">${TH.ACCENTS.map(([id, n, c]) => `<button class="theme-dot ${accent === id ? 'on' : ''}" data-accent="${id}" aria-label="${h(tx(n))}" style="background:${c}"></button>`).join('')}</div>
    <p class="hint" style="text-align:center">${h(tx(TH.ACCENTS.find(a => a[0] === accent)[1]))} · ${tx('färbt Knöpfe, Markierungen und Fortschritt')}</p>`, sheet => {
    sheet.addEventListener('click', e => {
      const m = e.target.closest('[data-tmode]');
      const a = e.target.closest('[data-accent]');
      if (!m && !a) return;
      if (m) TH.set('themeMode', m.dataset.tmode);
      if (a) TH.set('accent', a.dataset.accent);
      const y = sheet.scrollTop;
      render(true);
      appearanceSheet();
      sheetRoot.querySelector('.sheet').scrollTop = y;
    });
    sheet.addEventListener('change', e => {
      const k = e.target.dataset?.dark;
      if (k && e.target.value) TH.set(k, e.target.value);
    });
  });
}

// ---------- Sheets ----------
function openSheet(title, body, onMount) {
  sheetRoot.innerHTML = `<div class="overlay"><div class="sheet" role="dialog" aria-modal="true" aria-label="${h(title)}"><div class="grip"></div><div class="sheet-head"><h2>${h(title)}</h2><button data-close>${tx('Fertig')}</button></div>${body}</div></div>`;
  const ov = sheetRoot.firstElementChild;
  ov.addEventListener('click', e => { if (e.target === ov || e.target.closest('[data-close]')) closeSheet(); });
  onMount?.(ov.querySelector('.sheet'));
}
function closeSheet() { sheetRoot.innerHTML = ''; }

function readerSettingsSheet() {
  openSheet(tx('Anzeige'), `
    <div class="list">
      <button class="set" data-act="pick-lang">${I.globe}<div class="grow">${tx('Sprache der Übersetzung')}</div><span class="val">${h((() => { const i = Q.editionInfo(settings.edition); return i ? Q.langName({ c: i.code, l: i.lang }).de : '–'; })())}</span></button>
      <label class="set"><span class="grow">${tx('Lautschrift')}</span><input type="checkbox" class="switch" data-set="showTranslit" ${settings.showTranslit ? 'checked' : ''}></label>
      <label class="set"><span class="grow">${tx('Übersetzung')}</span><input type="checkbox" class="switch" data-set="showTrans" ${settings.showTrans ? 'checked' : ''}></label>
      <div class="set" style="display:block"><span>${tx('Arabische Schriftgröße')}</span><input type="range" min="22" max="48" value="${settings.arSize}" id="ar-size2"></div>
    </div>`, sheet => {
    sheet.querySelector('#ar-size2').addEventListener('input', e => {
      settings.arSize = +e.target.value;
      document.documentElement.style.setProperty('--ar-size', e.target.value + 'px');
      save();
    });
  });
}

// ---------- Standort ----------
async function doLocate(then) {
  const err = document.getElementById('loc-err');
  if (err) err.textContent = '';
  toast(tx('Suche Standort …'));
  try {
    await P.locate();
    mosqueCache = null;
    render();
    then?.();
  } catch (e) {
    const el = document.getElementById('loc-err');
    if (el) el.textContent = tx(e.message);
    else toast(tx(e.message));
  }
}

// ---------- Klicks ----------
document.addEventListener('click', async e => {
  const g = e.target.closest('[data-go]');
  if (g && !g.closest('.sheet')) { e.preventDefault(); return go(g.dataset.go); }
  if (g) { closeSheet(); return go(g.dataset.go); }
  const rv = e.target.closest('[data-reveal].hidden');
  if (rv) return rv.classList.remove('hidden');
  const b = e.target.closest('button, [data-act]');
  if (!b) return;
  const d = b.dataset;
  if (route.path && PT.click(d, b)) return;
  if (route.ramadan && RM.click(d)) { const y = scrollY; render(); return window.scrollTo(0, y); }
  if (d.list) { settings.listMode = d.list; save(); return renderHome(); }
  if (d.learnLang) { LR.setLearnLang(d.learnLang); const y = scrollY; LR.renderLearn(app, d.learnLang, I.play, I.book, route.ghusl && 'ghusl'); return window.scrollTo(0, y); }
  if (d.learnPlay) { const n = +d.learnPlay; return A.state.s === n ? A.toggle() : A.play(n, 1); }
  if (d.play) return A.play(route.s, +d.play);
  if (d.moPlay) { const [ms, mf, mt] = d.moPlay.split('|').map(Number); return A.playRange(ms, mf, mt); }
  if (d.mark) return toggleMark(route.s, +d.mark, b);
  if (d.share) return shareChoice(route.s, +d.share);
  if (d.card) { const [cs, cv] = d.card.split('|').map(Number); closeSheet(); return cardSheet(cs, cv); }
  if (d.shareText) { const [cs, cv] = d.shareText.split('|').map(Number); closeSheet(); return shareVerse(cs, cv); }
  if (d.plPlay) return PL.playOrToggle(d.plPlay);
  if (plClick && plClick(d, d.act)) return;
  if (d.act === 'pl-new') return go('#/playlist/' + PL.create().id);
  if (d.listen) { const n = +d.listen; return A.state.s === n ? A.toggle() : A.play(n, 1); }
  if (d.rep) return A.setRepeat(d.rep);
  if (d.pl) return ({ prev: A.prev, next: A.next, toggle: A.toggle, stop: A.stop })[d.pl]();
  if (b.id === 'play-surah') return A.state.s === route.s ? A.toggle() : A.play(route.s, 1);
  switch (d.act) {
    case 'back': return history.length > 1 ? history.back() : go('#/read');
    case 'reload': return render();
    case 'reader-settings': return readerSettingsSheet();
    case 'pick-lang': return langSheet();
    case 'pick-reciter': return reciterSheet();
    case 'prayer-settings': return prayerSettingsSheet();
    case 'appearance': return appearanceSheet();
    case 'ui-lang': return uiLangSheet();
    case 'recap-year': return recapSheet('year');
    case 'recap-ramadan': return recapSheet('ramadan');
    case 'locate': return doLocate();
    case 'locate-mosques': mosqueCache = null; return doLocate();
    case 'compass': return startCompass();
    case 'offline': return offlineDownload(b);
    case 'about': return aboutSheet();
    case 'feedback': return feedbackSheet();
    case 'share-app': return shareApp();
    case 'all-marks': return openSheet(tx('Lesezeichen'), `<div class="list">${settings.bookmarks.map(m => `<button class="row" data-go="#/s/${m.s}/${m.v}"><div class="grow"><div class="name">${h(Q.surah(m.s).name)} ${m.s}:${m.v}</div><div class="small muted">${h(Q.surah(m.s).de)}</div></div><span class="chev">${I.right}</span></button>`).join('')}</div>`);
  }
});
document.addEventListener('change', e => {
  if (e.target.dataset?.pathHide !== undefined) {
    settings.pathHide = e.target.checked;
    save();
    for (const el of app.querySelectorAll('[data-reveal]')) el.classList.toggle('hidden', settings.pathHide);
    return;
  }
  const k = e.target.dataset?.set;
  if (!k) return;
  settings[k] = e.target.checked;
  save();
  if (route.s) render(true);
});

// ---------- Start ----------
LG.init();
TH.start();
document.documentElement.style.setProperty('--ar-size', settings.arSize + 'px');
for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(ev, e => e.preventDefault(), { passive: false });
document.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });

Q.loadMeta().then(() => { render(); renderPlayer(); }).catch(() => {
  app.innerHTML = `<main class="screen"><div class="card empty"><p>${tx('Die App konnte nicht starten. Bitte mit Internet neu öffnen.')}</p></div></main>`;
});
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
