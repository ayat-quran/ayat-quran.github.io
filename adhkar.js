// Die 99 Namen Allahs und Duas für den Alltag: Arabisch, Lautschrift und Bedeutung in der Sprache der App.
import * as Q from './quran.js';
import * as A from './audio.js';
import { tx } from './i18n.js';
import { NAMES } from './names-data.js';
import { CATS, DUAS } from './duas-data.js';

const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const COL = { de: 2, en: 3, tr: 4 }; // Spalte der Bedeutung in NAMES
// Suche ohne Akzente und Sonderzeichen der Lautschrift, damit „rahman“ auch „Ar-Raḥmān“ findet
const plain = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u064b-\u065f\u0670ʿʾ‘’'\-]/g, '').replace(/ـ/g, '');

const head = (title, sub) => `
  <header class="reader-head">
    <button class="icon-btn" data-act="back" aria-label="${tx('Zurück')}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 5-7 7 7 7"/></svg></button>
    <div class="t"><b>${h(title)}</b><span>${h(sub)}</span></div>
    <span style="width:40px"></span>
  </header>`;

// Eigene Aufnahmen (Computerstimme). Bei Duas gibt es den Knopf nur für die Nummern in DUA_OK, deren Aufnahme geprüft ist.
const DUA_OK = [0, 1, 2, 4, 5, 6, 8, 9, 10, 11, 12, 13, 14, 15, 16, 18, 19, 21, 22, 24, 25, 26];
export const nameClip = i => `audio/names/${i}.mp3`;
export const duaClip = i => (DUA_OK.includes(i) ? `audio/duas/${i}.mp3` : '');
const PLAY = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15a1 1 0 0 0 1.5.9l12-7.5a1 1 0 0 0 0-1.8l-12-7.5A1 1 0 0 0 7 4.5z"/></svg>';
const STOP = '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2.5"/></svg>';

// Gibt eine Aufräum-Funktion zurück (Ton aus beim Verlassen)
export function renderNames(app) {
  const L = Q.uiLang();
  app.innerHTML = `${head(tx('Die 99 Namen Allahs'), tx('Mit Bedeutung und Lautschrift'))}
    <main class="screen" style="padding-top:12px">
      <div class="card names-intro">
        <div class="say-ar" lang="ar">إِنَّ لِلَّهِ تِسْعَةً وَتِسْعِينَ اسْمًا، مِائَةً إِلَّا وَاحِدًا، مَنْ أَحْصَاهَا دَخَلَ الْجَنَّةَ</div>
        ${L === 'ar' ? '' : `<div class="say-tl">${tx('„Allah hat neunundneunzig Namen, hundert weniger einen. Wer sie sich zu eigen macht, kommt ins Paradies.“')}</div>`}
        <div class="small muted" style="margin-top:6px">Sahih al-Bukhari 2736 · Sahih Muslim 2677</div>
      </div>
      <label class="search" style="margin-top:14px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input class="names-search" type="search" placeholder="${h(tx('Suchen'))}" autocomplete="off"></label>
      <div class="names-list">${NAMES.map((n, i) => `
        <div class="name-row" data-q="${h(plain([n[1], n[2], n[3], n[4], n[0]].join(' ')))}">
          <span class="name-no num">${i + 1}</span>
          <div class="grow">
            ${L === 'ar' ? '' : `<b>${h(n[1])}</b><span>${h(n[COL[L]])}</span>`}
          </div>
          <div class="name-ar" lang="ar">${n[0]}</div>
          <button class="v-act name-play" data-name="${i}" aria-label="${h(tx('Anhören'))}: ${h(L === 'ar' ? n[0] : n[1])}">${PLAY}</button>
        </div>`).join('')}</div>
      <p class="hint names-empty" hidden>${tx('Kein Treffer')}</p>
      <p class="hint">${tx('Die Liste folgt der bekannten Überlieferung bei at-Tirmidhi (3507). Gelehrte nennen zum Teil andere Namen; die kurzen Bedeutungen sind nur eine Annäherung.')}</p>
      <p class="hint">${tx('Die Namen spricht eine Computerstimme. Die genaue Aussprache lernst du am besten bei jemandem, der sie sicher beherrscht.')}</p>
    </main>`;
  const input = app.querySelector('.names-search'), rows = [...app.querySelectorAll('.name-row')], empty = app.querySelector('.names-empty');
  input.addEventListener('input', () => {
    const q = plain(input.value.trim());
    let any = false;
    for (const r of rows) { const on = !q || r.dataset.q.includes(q); r.hidden = !on; any = any || on; }
    empty.hidden = any;
  });

  // Aufnahmen der Namen: eine kleine Datei je Name, immer nur eine zur gleichen Zeit
  const el = new Audio();
  let on = null;
  const mark = b => {
    if (on) { on.innerHTML = PLAY; on.closest('.name-row').classList.remove('playing'); }
    on = b;
    if (b) { b.innerHTML = STOP; b.closest('.name-row').classList.add('playing'); }
  };
  const say = b => {
    if (on === b) { el.pause(); return mark(null); }
    if (A.state.playing) A.toggle();
    mark(b);
    el.src = nameClip(+b.dataset.name);
    el.play().catch(e => {
      if (e.name === 'AbortError' || on !== b) return; // schon der nächste Name angetippt
      mark(null);
      const t = document.getElementById('toast');
      t.textContent = tx(navigator.onLine ? 'Audio konnte nicht geladen werden.' : 'Kein Internet – Audio braucht eine Verbindung.');
      t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 2200);
    });
  };
  el.addEventListener('ended', () => mark(null));
  app.querySelector('.names-list').addEventListener('click', e => { const b = e.target.closest('.name-row')?.querySelector('.name-play'); if (b) say(b); });
  return () => { el.pause(); el.removeAttribute('src'); };
}

let cat = 'all';
export function renderDuas(app) {
  const L = Q.uiLang();
  const card = (d, i) => `
    <article class="card dua" data-c="${d.c}">
      <div class="dua-head"><h3>${h(d.t[L] || d.t.en)}</h3>${d.n ? `<span class="tag">${d.n}×</span>` : ''}</div>
      <div class="say-ar" lang="ar" data-dua="${i}">${d.ar}</div>
      ${L === 'ar' ? '' : `<div class="say-la">${h(d.la)}</div><div class="say-tl">${h(d.m[L] || d.m.en)}</div>`}
      ${d.note ? `<div class="small muted dua-note">${h(d.note[L] || d.note.en)}</div>` : ''}
      <div class="dua-src">${tx('Quelle')}: ${h(d.src)}</div>
    </article>`;
  app.innerHTML = `${head(tx('Duas für den Alltag'), tx('Beim Verlassen des Hauses, Essen, Schlafen und mehr'))}
    <main class="screen" style="padding-top:12px">
      <div class="lang-chips dua-cats">
        <button data-cat="all" class="${cat === 'all' ? 'on' : ''}">${tx('Alle')}</button>
        ${CATS.map(([k, n]) => `<button data-cat="${k}" class="${cat === k ? 'on' : ''}">${h(n[L] || n.en)}</button>`).join('')}
      </div>
      <div class="duas">${DUAS.map(card).join('')}</div>
      <p class="hint">${tx('Die Übersetzungen der Duas sind sinngemäß. Lerne den arabischen Wortlaut am besten mit jemandem, der ihn gut aussprechen kann.')}</p>
    </main>`;
  const filter = () => {
    for (const b of app.querySelectorAll('[data-cat]')) b.classList.toggle('on', b.dataset.cat === cat);
    for (const a of app.querySelectorAll('.dua')) a.hidden = cat !== 'all' && a.dataset.c !== cat;
  };
  app.querySelector('.dua-cats').addEventListener('click', e => {
    const b = e.target.closest('[data-cat]');
    if (!b) return;
    cat = b.dataset.cat; filter();
  });
  filter();
  fillQuran(app);
}

// Duas aus dem Quran: Wortlaut aus dem Tanzil-Text der App, ab dem Wort, mit dem das Bittgebet beginnt
export async function duaVerses(d) {
  const [s, a, b] = d.q;
  const ar = await Q.chapter(Q.ARABIC, s);
  const parts = [];
  for (let v = a; v <= b; v++) {
    let t = ar[v - 1];
    if (v === a && d.from) {
      // Wort ohne Vokalzeichen vergleichen: die Reihenfolge der Zeichen (z. B. Schadda und Fatha) kann abweichen
      const bare = w => w.replace(/[\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g, '').replace(/[\u0622\u0671]/g, '\u0627');
      const words = t.split(' '), k = words.findIndex(w => bare(w) === bare(d.from));
      if (k > 0) t = words.slice(k).join(' ');
    }
    parts.push(`${h(t)} <span class="v-end">﴿${Q.arNum(v)}﴾</span>`);
  }
  return parts.join(' ');
}
async function fillQuran(app) {
  for (const [i, d] of DUAS.entries()) {
    if (!d.q) continue;
    try {
      const html = await duaVerses(d);
      const el = app.querySelector(`[data-dua="${i}"]`);
      if (!el || !el.isConnected) return;
      el.innerHTML = html;
    } catch { /* offline: der eingebaute Wortlaut bleibt stehen */ }
  }
}
