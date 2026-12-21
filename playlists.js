// Eigene Playlists: Suren in beliebiger Reihenfolge, jede mit eigenem Rezitator.
// Gespeichert nur auf dem Gerät (settings.playlists). Abgespielt über audio.js; im Auto zeigt
// CarPlay bzw. Android Auto Titel, Rezitator und Vor/Zurück über die Media-Session des Browsers.
import { settings, save, surah, surahs, RECITERS } from './quran.js';
import * as A from './audio.js';
import { tx } from './i18n.js';

const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const recName = id => (RECITERS.find(r => r[0] === id) || RECITERS[0])[1];
export const lists = () => (settings.playlists = settings.playlists || []);
export const get = id => lists().find(p => p.id === id);
const playingList = id => A.state.pl && A.state.pl.id === id;

const ICON = {
  car: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 16V11l2-5h10l2 5v5"/><path d="M3 11h18v5H3z"/><circle cx="7.5" cy="16.5" r="1.5"/><circle cx="16.5" cy="16.5" r="1.5"/></svg>',
  up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 15 6-6 6 6"/></svg>',
  down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 6h11M4 12h11M4 18h7"/><path d="M17 14v6l4-3z" fill="currentColor"/></svg>'
};

// Abschnitt im Tab „Hören“
export function section(I) {
  const L = lists();
  return `
    <div class="section-h">${tx('Meine Playlists')}</div>
    ${L.length ? `<div class="list">${L.map(p => `
      <div class="row pl-row ${playingList(p.id) ? 'playing' : ''}">
        <button class="grow pl-open" data-go="#/playlist/${p.id}">
          <div class="badge"><span>${ICON.list}</span></div>
          <div class="grow"><div class="name">${h(p.name)}</div><div class="small muted">${h(summary(p))}</div></div>
        </button>
        <button class="v-act" data-pl-play="${p.id}" aria-label="${tx('Abspielen')}">${playingList(p.id) && A.state.playing ? I.pause : I.play}</button>
      </div>`).join('')}</div>` : `<p class="hint" style="margin:0 6px 10px">${tx('Stell dir deine eigene Reihenfolge zusammen, z. B. Al-Kahf von Alafasy und danach Ya-Sin von Abdul Basit.')}</p>`}
    <button class="pill-btn ghost wide" data-act="pl-new">＋ ${tx('Neue Playlist')}</button>
    ${carHint()}`;
}
const summary = p => {
  if (!p.items.length) return tx('Noch leer');
  const n = p.items.length === 1 ? tx('1 Sure') : tx('{n} Suren', { n: p.items.length });
  const voices = [...new Set(p.items.map(x => recName(x.r)))];
  return `${n} · ${voices.length === 1 ? voices[0] : tx('{n} Stimmen', { n: voices.length })}`;
};
const carHint = () => `
  <div class="card car-hint">
    <div class="car-ico">${ICON.car}</div>
    <div class="grow"><b>${tx('Im Auto hören')}</b>
      <p>${tx('iPhone mit CarPlay verbinden (Android: Android Auto) und hier eine Playlist starten. Sure, Rezitator und Vor/Zurück erscheinen auf dem Autodisplay; „Weiter“ springt zur nächsten Sure.')}</p></div>
  </div>`;

// Seite einer Playlist: Name, Suren mit Stimme, sortieren, abspielen
export function renderEditor(app, id, I, openSheet, closeSheet) {
  const p = get(id);
  if (!p) { location.hash = '#/listen'; return; }
  const on = playingList(p.id);
  app.innerHTML = `
    <header class="reader-head">
      <button class="icon-btn" data-act="back" aria-label="${tx('Zurück')}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 5-7 7 7 7"/></svg></button>
      <div class="t"><b>${h(p.name)}</b><span>${h(summary(p))}</span></div>
      <span style="width:40px"></span>
    </header>
    <main class="screen" style="padding-top:12px">
      <label class="pl-name"><span class="small muted">${tx('Name')}</span><input id="pl-name" maxlength="40" value="${h(p.name)}" autocomplete="off"></label>
      <div class="pl-actions">
        <button class="pill-btn" data-pl-play="${p.id}" ${p.items.length ? '' : 'disabled'}>${on && A.state.playing ? I.pause + ' ' + tx('Pause') : I.play + ' ' + tx('Abspielen')}</button>
        <button class="pill-btn ghost" data-act="pl-add">＋ ${tx('Sure hinzufügen')}</button>
      </div>
      <div class="list pl-items">${p.items.map((it, i) => {
        const su = surah(it.s), cur = on && A.state.pl.i === i;
        return `
        <div class="row pl-item ${cur ? 'playing' : ''}">
          <button class="badge" data-pl-from="${i}" aria-label="${tx('Ab hier abspielen')}"><span>${cur && A.state.playing ? I.pause : i + 1}</span></button>
          <div class="grow">
            <div class="name">${h(su.name)} <span class="small muted">· ${h(su.de)}</span></div>
            <button class="rec-chip" data-pl-rec="${i}">${I.head} ${h(recName(it.r))}</button>
          </div>
          <div class="pl-move">
            <button data-pl-up="${i}" ${i ? '' : 'disabled'} aria-label="${tx('Nach oben')}">${ICON.up}</button>
            <button data-pl-down="${i}" ${i < p.items.length - 1 ? '' : 'disabled'} aria-label="${tx('Nach unten')}">${ICON.down}</button>
            <button data-pl-del="${i}" aria-label="${tx('Entfernen')}">${ICON.x}</button>
          </div>
        </div>`;
      }).join('')}</div>
      ${p.items.length ? '' : `<p class="hint">${tx('Noch keine Sure. Tippe auf „Sure hinzufügen“.')}</p>`}
      ${carHint()}
      <button class="pill-btn ghost wide danger" data-act="pl-remove">${tx('Playlist löschen')}</button>
      <p class="hint">${tx('Audio braucht Internet. Bei gesperrtem Bildschirm kann iOS die Wiedergabe nach einem Vers anhalten. Dann einfach im Sperrbildschirm auf Play tippen.')}</p>
    </main>`;
  const inp = app.querySelector('#pl-name');
  inp.addEventListener('change', () => { p.name = inp.value.trim() || p.name; save(); renderEditor(app, id, I, openSheet, closeSheet); });

  // Klicks auf dieser Seite; gibt true zurück, wenn erledigt
  return (d, act) => {
    const keep = () => { save(); syncPlaying(p); const y = scrollY; renderEditor(app, id, I, openSheet, closeSheet); scrollTo(0, y); return true; };
    if (d.plFrom != null) { const i = +d.plFrom; if (on && A.state.pl.i === i) A.toggle(); else A.playList(p, i); return true; }
    if (d.plUp != null) { const i = +d.plUp; [p.items[i - 1], p.items[i]] = [p.items[i], p.items[i - 1]]; return keep(); }
    if (d.plDown != null) { const i = +d.plDown; [p.items[i + 1], p.items[i]] = [p.items[i], p.items[i + 1]]; return keep(); }
    if (d.plDel != null) { p.items.splice(+d.plDel, 1); return keep(); }
    if (d.plRec != null) { reciterSheet(+d.plRec); return true; }
    if (act === 'pl-add') { addSheet(); return true; }
    if (act === 'pl-remove') {
      if (!confirm(tx('Playlist „{n}“ löschen?', { n: p.name }))) return true;
      if (on) A.stop();
      settings.playlists = lists().filter(x => x.id !== p.id); save();
      location.hash = '#/listen'; return true;
    }
    return false;
  };

  function reciterSheet(i) {
    openSheet(tx('Rezitator'), `<div class="list">${RECITERS.map(([rid, n]) => `<button class="check-row" data-pick-rec="${rid}"><span class="tick">${(p.items[i].r || settings.reciter) === rid ? '✓' : ''}</span><div class="grow">${h(n)}</div></button>`).join('')}</div>`, sheet => {
      sheet.addEventListener('click', e => {
        const b = e.target.closest('[data-pick-rec]'); if (!b) return;
        p.items[i].r = b.dataset.pickRec; p.lastRec = p.items[i].r; save(); closeSheet(); syncPlaying(p);
        renderEditor(app, id, I, openSheet, closeSheet);
      });
    });
  }
  function addSheet() {
    const all = surahs();
    openSheet(tx('Sure hinzufügen'), `
      <input class="search" id="pl-q" placeholder="${tx('Sure suchen')}" autocomplete="off">
      <div class="list" id="pl-list">${all.map(s => `<button class="row" data-add-s="${s.n}" data-q="${h((s.n + ' ' + s.name + ' ' + s.de + ' ' + s.en).toLowerCase())}"><div class="badge"><span>${s.n}</span></div><div class="grow"><div class="name">${h(s.name)}</div><div class="small muted">${h(s.de)}</div></div><span class="plus">＋</span></button>`).join('')}</div>`, sheet => {
      const q = sheet.querySelector('#pl-q');
      q.addEventListener('input', () => { const v = q.value.trim().toLowerCase(); sheet.querySelectorAll('[data-add-s]').forEach(b => { b.hidden = v && !b.dataset.q.includes(v); }); });
      sheet.addEventListener('click', e => {
        const b = e.target.closest('[data-add-s]'); if (!b) return;
        p.items.push({ s: +b.dataset.addS, r: p.lastRec || settings.reciter }); save();
        b.classList.add('added'); b.querySelector('.plus').textContent = '✓';
        renderEditor(app, id, I, openSheet, closeSheet);
      });
    });
  }
}
// Läuft diese Playlist gerade, übernimmt der Player die geänderte Liste (ohne neu zu starten)
function syncPlaying(p) {
  if (!playingList(p.id)) return;
  const cur = A.state.pl.items[A.state.pl.i];
  A.state.pl.items = p.items.map(x => ({ ...x }));
  A.state.pl.name = p.name;
  const i = p.items.findIndex(x => x.s === cur.s);
  A.state.pl.i = i < 0 ? Math.min(A.state.pl.i, p.items.length - 1) : i;
}

export function create() {
  const n = lists().length + 1;
  const p = { id: Date.now().toString(36), name: n === 1 ? tx('Meine Playlist') : tx('Playlist {n}', { n }), items: [] };
  lists().push(p); save();
  return p;
}
export function playOrToggle(id) {
  const p = get(id);
  if (!p || !p.items.length) return;
  if (playingList(id)) A.toggle(); else A.playList(p, 0);
}
