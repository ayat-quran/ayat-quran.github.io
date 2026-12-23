// Buch-Ansicht: der ganze Quran Seite für Seite wie im Medina-Mushaf.
// - Seitenaufteilung (604 Seiten): Tanzil Quran Metadata, CC BY 3.0 (data/pages.json)
// - Zeilen brechen nach Bildschirmbreite um (keine Druck-Zeilen)
// - Tajwīd-Farben: quran-tajweed von cpfair, CC BY 4.0 (data/tajweed.json, Stellen auf unseren Tanzil-Text umgerechnet)
// Es sind immer nur ein paar Seiten im Dokument; beim Scrollen kommen weitere dazu.
import * as Q from './quran.js';
import * as A from './audio.js';
import { tx } from './i18n.js';

const { settings, save } = Q;
const h = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const BASMALA = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';
const PAGES = 604;

let pagesP = null, tjP = null;
const loadPages = () => (pagesP ||= fetch('data/pages.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { pagesP = null; throw e; }));
const loadTj = () => (tjP ||= fetch('data/tajweed.json').then(r => r.json()).then(d => {
  // Schlüssel "s:v" -> Kodierung; Reihenfolge wie im Text
  const m = new Map(); let i = 0;
  for (const su of Q.surahs()) for (let v = 1; v <= su.verses; v++) m.set(su.n + ':' + v, d.v[i++]);
  return m;
}).catch(e => { tjP = null; throw e; }));

// Regel -> Farbgruppe (Reihenfolge wie rules in data/tajweed.json).
// n = durch die Nase, s = nicht gesprochen/verschmolzen, m4/m6 = lange Madd, q = Qalqala; Madd mit 2 Längen bleibt ungefärbt
const GROUP = ['n', 'n', 's', 's', 's', 'n', 'n', 'n', 'n', '', 'm4', 'm6', 'm4', 'm6', 'q', 's', 's', 's'];
export const LEGEND = [
  ['n', 'Durch die Nase (Ghunna, Ikhfā’, Iqlāb, Idghām mit Ghunna)'],
  ['q', 'Qalqala: Buchstabe kurz nachklingen lassen'],
  ['m4', 'Madd: 2, 4 oder 6 Längen ziehen'],
  ['m6', 'Madd: Pflicht, 4 bis 6 Längen'],
  ['s', 'Nicht ausgesprochen oder verschmolzen'],
];

function colorize(t, code, shift) {
  if (!code) return h(t);
  const ann = [];
  for (const part of code.split(';')) {
    const [r, s, l] = part.split(',').map(Number), g = GROUP[r];
    if (!g) continue;
    const a = s - shift, b = a + l;
    if (a >= 0 && b <= t.length) ann.push([a, b, g]);
  }
  ann.sort((x, y) => x[0] - y[0]);
  let out = '', i = 0;
  for (const [a, b, g] of ann) {
    if (a < i) continue;
    out += h(t.slice(i, a)) + `<span class="tj-${g}">${h(t.slice(a, b))}</span>`;
    i = b;
  }
  return out + h(t.slice(i));
}

// Verse einer Seite: von pages[p-1] bis vor pages[p]
function versesOf(pages, p) {
  const out = [];
  let [s, v] = pages[p - 1];
  const [es, ev] = p < PAGES ? pages[p] : [115, 1];
  while (s < es || (s === es && v < ev)) {
    out.push([s, v]);
    if (v < Q.surah(s).verses) v++; else { s++; v = 1; }
  }
  return out;
}
export function pageOf(pages, s, v) {
  let lo = 0, hi = PAGES - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1, [ms, mv] = pages[mid];
    if (ms < s || (ms === s && mv <= v)) lo = mid; else hi = mid - 1;
  }
  return lo + 1;
}
const juzOf = (s, v) => {
  const J = Q.juzStarts();
  let j = 1;
  J.forEach(([js, jv], i) => { if (js < s || (js === s && jv <= v)) j = i + 1; });
  return j;
};

const ICON = {
  auto: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m7 5 5 5 5-5M7 13l5 5 5-5"/></svg>',
  trans: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h8M3 10h8M3 14h6"/><path d="M12 4v16"/><path d="M20 8c0-1.7-1.3-3-3-3s-2.5 1.2-2.5 2.5c0 2.5 4.5 2 4.5 5 0 1.7-1.5 3-3.5 3"/></svg>',
  dots: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
};

// Öffnet die Buch-Ansicht. Gibt eine Aufräum-Funktion zurück.
export function render(app, startPage, ui) {
  const { I, openSheet, closeSheet, toast, cardSheet, shareVerse } = ui;
  document.body.classList.add('mushaf-on');
  settings.mushafTajweed ??= true;
  settings.mushafSize ||= 28;
  settings.mushafMarks ||= [];
  let page = Math.min(PAGES, Math.max(1, startPage || settings.mushafPage || 1));
  let first = 0, last = 0, busy = false, alive = true, pages = null, tjMap = null, autoSpeed = 0, autoRaf = 0, saveT = 0;
  // Lautschrift gehört zur Übersetzung dazu; auf Arabisch erst, wenn man sie einschaltet
  const showLa = () => settings.mushafLa ?? Q.uiLang() !== 'ar';
  let topVerse = null; // oberster sichtbarer Vers [s, v]

  app.innerHTML = `
    <header class="reader-head m-head">
      <button class="icon-btn" data-m="back" aria-label="${tx('Zurück')}">${I.back}</button>
      <button class="m-pill" data-m="juz"><span id="m-juz">${tx('Juz')}</span></button>
      <button class="m-num" data-m="page" id="m-page" aria-label="${tx('Gehe zu Seite')}">${page}</button>
      <button class="m-pill" data-m="sura"><span id="m-sura"></span></button>
    </header>
    <main class="m-wrap" style="--m-size:${settings.mushafSize}px">
      <div id="m-pages"><div class="loading">${tx('Lädt …')}</div></div>
    </main>
    <nav class="m-bar" id="m-bar"></nav>`;
  const box = app.querySelector('#m-pages');
  const bar = app.querySelector('#m-bar');

  const paintBar = () => {
    const playing = A.state.playing && A.state.cont;
    const marked = settings.mushafMarks.includes(page);
    const b = (k, ic, l, on) => `<button data-m="${k}" class="${on ? 'on' : ''}"><span class="ic">${ic}</span>${l}</button>`;
    bar.innerHTML = b('play', playing ? I.pause : I.play, playing ? tx('Pause') : tx('Abspielen'), playing)
      + b('mark', marked ? I.markOn : I.mark, tx('Lesezeichen'), marked)
      + b('auto', ICON.auto, autoSpeed ? `${tx('Auto-Scroll')} ${autoSpeed}×` : tx('Auto-Scroll'), autoSpeed)
      + b('share', I.share, tx('Teilen'))
      + b('trans', ICON.trans, tx('Übersetzung'), settings.mushafTr)
      + b('more', ICON.dots, tx('Mehr'));
  };

  async function pageHTML(p) {
    const list = versesOf(pages, p);
    const suras = [...new Set(list.map(x => x[0]))];
    const ed = settings.edition, info = settings.mushafTr ? Q.editionInfo(ed) : null;
    const [ar, raw, tr, fn, la] = await Promise.all([
      Promise.all(suras.map(s => Q.chapter(Q.ARABIC, s))),
      Promise.all(suras.map(s => Q.arabicRaw(s))),
      info ? Promise.all(suras.map(s => Q.chapter(ed, s).catch(() => null))) : null,
      info ? Promise.all(suras.map(s => Q.notes(ed, s).catch(() => null))) : null,
      settings.mushafTr && showLa() ? Promise.all(suras.map(s => Q.chapter(Q.TRANSLIT, s))) : null,
    ]);
    const dir = info?.d === 'rtl' ? 'rtl' : 'ltr';
    let html = '', run = '';
    const flush = () => { if (run) { html += `<div class="m-text" lang="ar" dir="rtl">${run}</div>`; run = ''; } };
    for (const [s, v] of list) {
      const k = suras.indexOf(s), t = ar[k][v - 1];
      if (v === 1) {
        flush();
        const su = Q.surah(s);
        html += `<div class="m-sura" id="m-s${s}"><span lang="ar">${h(su.ar)}</span><small>${h(su.name)} · ${su.verses}</small></div>`;
        if (s !== 1 && s !== 9) html += `<div class="m-basm" lang="ar">${BASMALA}</div>`;
      }
      const shift = raw[k][v - 1].length - t.length;
      const body = settings.mushafTajweed && tjMap ? colorize(t, tjMap.get(s + ':' + v), shift) : h(t);
      run += `<span class="m-v${A.state.s === s && A.state.v === v && !A.state.basmala ? ' m-active' : ''}" data-k="${s}:${v}">${body}<span class="m-end">﴿${Q.arNum(v)}﴾</span></span> `;
      const lt = la?.[k]?.[v - 1], tt = tr?.[k]?.[v - 1];
      if (lt || tt) {
        flush();
        html += `<div class="m-tr">${lt ? `<div class="m-la" dir="ltr"><b>${s}:${v}</b> ${h(lt)}</div>` : ''}${tt ? `<div dir="${dir}">${lt ? '' : `<b>${s}:${v}</b> `}${h(tt)}</div>` : ''}${tt && fn?.[k]?.[v - 1] ? `<div class="m-fn" dir="${dir}">${h(fn[k][v - 1])}</div>` : ''}</div>`;
      }
    }
    flush();
    return `<section class="m-page" data-p="${p}">${html}<div class="m-foot"><span>${p}</span></div></section>`;
  }

  const sec = p => box.querySelector(`.m-page[data-p="${p}"]`);
  const headH = () => app.querySelector('.m-head').getBoundingClientRect().bottom;

  async function add(p, top) {
    const html = await pageHTML(p);
    if (!alive) return;
    const tmp = document.createElement('div');
    tmp.innerHTML = html;
    const el = tmp.firstElementChild;
    if (top) {
      // Ein Element im Bild als Anker merken und nach dem Einfügen genau dorthin zurück.
      // So stimmt es, egal ob der Browser selbst schon nachkorrigiert (Chrome) oder nicht (iPhone).
      const y = headH();
      const anchor = [...box.querySelectorAll('.m-sura, .m-v, .m-page')].find(x => x.getBoundingClientRect().bottom > y) || box.firstElementChild;
      const before = anchor.getBoundingClientRect().top;
      box.prepend(el);
      const d = anchor.getBoundingClientRect().top - before;
      if (Math.abs(d) > .5) window.scrollBy(0, d);
      first = p;
    } else { box.append(el); last = p; }
  }
  // Seiten weit weg vom Bild entfernen, damit das Dokument klein bleibt
  function trim() {
    while (last - first > 8) {
      const a = sec(first).getBoundingClientRect(), b = sec(last).getBoundingClientRect();
      if (-a.bottom > b.top - innerHeight) { const hgt = sec(first).offsetHeight; sec(first).remove(); first++; window.scrollBy(0, -hgt); }
      else { sec(last).remove(); last--; }
    }
  }
  async function fill() {
    if (busy || !alive || !first) return;
    busy = true;
    try {
      const doc = document.documentElement;
      if (last < PAGES && scrollY + innerHeight > doc.scrollHeight - innerHeight * 1.5) await add(last + 1, false);
      else if (first > 1 && scrollY < innerHeight * 1.2) await add(first - 1, true);
      else { busy = false; trim(); return; }
    } catch { /* nächster Versuch beim Scrollen */ }
    busy = false;
    fill();
  }

  // Seite p (optional Vers s:v) anzeigen
  async function jump(p, s, v) {
    page = p;
    busy = true;
    box.innerHTML = `<div class="loading">${tx('Lädt …')}</div>`;
    try {
      const html = await pageHTML(p);
      if (!alive) return;
      box.innerHTML = html;
      first = last = p;
      if (p < PAGES) await add(p + 1, false);
      // Sure-Anfang: Kopf der Sure mit Basmala ganz oben zeigen, sonst den Vers
      const target = (s && v === 1 && box.querySelector(`#m-s${s}`)) || (s && v && box.querySelector(`[data-k="${s}:${v}"]`)) || sec(p);
      const off = s && v > 1 ? 40 : 6;
      window.scrollTo(0, target.getBoundingClientRect().top + scrollY - headH() - off);
      // Seite davor erst danach einfügen; busy bleibt an, damit beim Scrollen nichts dazwischenfunkt
      if (p > 1) await add(p - 1, true);
    } catch {
      box.innerHTML = `<div class="card empty"><p>${tx('Die Seite konnte nicht geladen werden.')}</p><button class="pill-btn" data-m="retry">${tx('Nochmal')}</button></div>`;
    }
    busy = false;
    onScroll();
  }

  // Kopfzeile und Lesestand nach der Seite oben im Bild
  let raf = 0;
  function onScroll() {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      if (!alive) return;
      const y = headH() + 8;
      for (const el of box.querySelectorAll('.m-page')) {
        const r = el.getBoundingClientRect();
        if (r.top <= y && r.bottom > y) {
          const p = +el.dataset.p;
          const vEl = [...el.querySelectorAll('.m-v')].find(x => x.getBoundingClientRect().bottom > y) || el.querySelector('.m-v');
          const [s, v] = (vEl?.dataset.k || '1:1').split(':').map(Number);
          topVerse = [s, v];
          app.querySelector('#m-juz').textContent = `${tx('Juz')} ${juzOf(s, v)}`;
          app.querySelector('#m-sura').textContent = Q.surah(s).name;
          if (p !== page) { page = p; paintBar(); }
          app.querySelector('#m-page').textContent = p;
          clearTimeout(saveT);
          saveT = setTimeout(() => { settings.mushafPage = page; save(); }, 500);
          break;
        }
      }
      fill();
    });
  }

  // Beim Abspielen: Vers hervorheben, mitscrollen, bei Bedarf zur Seite springen
  const onAudio = st => {
    paintBar();
    if (!st.s || st.basmala || !pages) return;
    const el = box.querySelector(`[data-k="${st.s}:${st.v}"]`);
    for (const o of box.querySelectorAll('.m-active')) if (o !== el) o.classList.remove('m-active');
    if (!st.cont) return;
    if (!el) { if (!busy) jump(pageOf(pages, st.s, st.v), st.s, st.v); return; }
    if (!el.classList.contains('m-active')) {
      el.classList.add('m-active');
      const r = el.getBoundingClientRect();
      if (r.top < headH() + 10 || r.bottom > innerHeight - 170) window.scrollTo({ top: r.top + scrollY - headH() - 60, behavior: 'smooth' });
    }
  };
  A.onChange(onAudio);

  function setAuto(n) {
    autoSpeed = n;
    cancelAnimationFrame(autoRaf);
    paintBar();
    if (!n) return;
    let t0 = performance.now(), acc = 0;
    const step = now => {
      if (!alive || !autoSpeed) return;
      acc += (now - t0) / 1000 * [0, 14, 26, 42][autoSpeed]; t0 = now;
      if (acc >= 1) { const d = Math.floor(acc); acc -= d; window.scrollBy(0, d); }
      autoRaf = requestAnimationFrame(step);
    };
    autoRaf = requestAnimationFrame(step);
  }

  const firstOfPage = () => versesOf(pages, page)[0];
  // Teilen: Vers der Seite aussuchen, dann als Bild oder Text (wie im Leser), oder die ganze Seite als Text
  async function shareSheet() {
    const p = page, list = versesOf(pages, p);
    let texts;
    try { texts = new Map(await Promise.all([...new Set(list.map(x => x[0]))].map(async s => [s, await Q.chapter(Q.ARABIC, s)]))); } catch { return toast?.(tx('Die Seite konnte nicht geladen werden.')); }
    const has = r => r && list.some(([s, v]) => s === r[0] && v === r[1]);
    const playing = A.state.playing && !A.state.basmala ? [A.state.s, A.state.v] : null;
    let cur = has(playing) ? playing : has(topVerse) ? topVerse : list[0];
    openSheet(tx('Teilen'), `
      <div class="section-h" style="margin-top:0">${tx('Vers auswählen')}</div>
      <div class="lang-chips m-pick">${list.map(([s, v]) => `<button data-pick="${s}:${v}">${s}:${v}</button>`).join('')}</div>
      <div class="card m-pick-ar" lang="ar" dir="rtl"></div>
      <div class="list" style="margin-top:12px">
        <button class="set" data-pick-as="card"><div class="grow">${tx('Als Bild')}<div class="small muted">${tx('Schöne Karte für den Status')}</div></div></button>
        <button class="set" data-pick-as="text"><div class="grow">${tx('Als Text')}<div class="small muted">${tx('Arabisch, Lautschrift und Übersetzung')}</div></div></button>
        <button class="set" data-pick-as="page"><div class="grow">${tx('Ganze Seite als Text')}<div class="small muted">${tx('Seite {p}', { p })} · ${tx('Arabisch')}</div></div></button>
      </div>`, sh => {
      const paint = () => {
        for (const b of sh.querySelectorAll('[data-pick]')) { const on = b.dataset.pick === cur.join(':'); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }
        sh.querySelector('.m-pick-ar').textContent = `${texts.get(cur[0])[cur[1] - 1]} ﴿${Q.arNum(cur[1])}﴾`;
      };
      sh.addEventListener('click', e => {
        const k = e.target.closest('[data-pick]'), as = e.target.closest('[data-pick-as]')?.dataset.pickAs;
        if (k) { cur = k.dataset.pick.split(':').map(Number); return paint(); }
        if (!as) return;
        closeSheet();
        if (as === 'card') cardSheet(...cur); else if (as === 'text') shareVerse(...cur); else share();
      });
      paint();
      sh.querySelector('[data-pick].on')?.scrollIntoView({ block: 'nearest' });
    });
  }
  async function share() {
    const list = versesOf(pages, page), [s0, v0] = list[0], [s1, v1] = list[list.length - 1];
    const ar = await Promise.all([...new Set(list.map(x => x[0]))].map(async s => [s, await Q.chapter(Q.ARABIC, s)]));
    const map = new Map(ar);
    const text = list.map(([s, v]) => `${map.get(s)[v - 1]} ﴿${Q.arNum(v)}﴾`).join(' ');
    const ref = s0 === s1 ? `${Q.surah(s0).name} ${s0}:${v0}–${v1}` : `${Q.surah(s0).name} ${s0}:${v0} – ${Q.surah(s1).name} ${s1}:${v1}`;
    const msg = `${text}\n\n${tx('Quran, Seite {p}', { p: page })} · ${ref}\nhttps://ayat-quran.github.io/#/mushaf/${page}`;
    try {
      if (navigator.share) await navigator.share({ text: msg });
      else { await navigator.clipboard.writeText(msg); toast?.(tx('In die Zwischenablage kopiert')); }
    } catch { /* abgebrochen */ }
  }

  function suraSheet() {
    openSheet(tx('Sure wählen'), `<div class="list">${Q.surahs().map(su => `<button class="row" data-ms="${su.n}"><div class="badge"><span>${su.n}</span></div><div class="grow"><div class="name">${h(su.name)}</div><div class="small muted">${h(su.de)} · ${tx('Seite {p}', { p: su.page })}</div></div><span class="ar-name">${h(su.ar)}</span></button>`).join('')}</div>`, sh => {
      sh.addEventListener('click', e => { const b = e.target.closest('[data-ms]'); if (!b) return; const n = +b.dataset.ms; closeSheet(); jump(Q.surah(n).page, n, 1); });
      sh.querySelector(`[data-ms="${Q.surah(firstOfPage()[0]).n}"]`)?.scrollIntoView({ block: 'center' });
    });
  }
  function juzSheet() {
    openSheet(tx('Juz wählen'), `<div class="list">${Q.juzStarts().map(([s, v], i) => `<button class="row" data-mj="${i}"><div class="badge"><span>${i + 1}</span></div><div class="grow"><div class="name">${tx('Juz')} ${i + 1}</div><div class="small muted">${h(Q.surah(s).name)} ${s}:${v} · ${tx('Seite {p}', { p: pageOf(pages, s, v) })}</div></div></button>`).join('')}</div>`, sh => {
      sh.addEventListener('click', e => { const b = e.target.closest('[data-mj]'); if (!b) return; const [s, v] = Q.juzStarts()[+b.dataset.mj]; closeSheet(); jump(pageOf(pages, s, v), s, v); });
    });
  }
  function pageSheet() {
    const marks = settings.mushafMarks.slice().sort((a, b) => a - b);
    openSheet(tx('Gehe zu Seite'), `
      <div class="card stack"><div style="display:flex;gap:10px"><input id="m-go" type="number" inputmode="numeric" min="1" max="${PAGES}" value="${page}" class="m-input" aria-label="${tx('Seite')}"><button class="pill-btn" data-mgo>${tx('Gehe zu Seite')}</button></div><div class="small muted">1–${PAGES}</div></div>
      <div class="section-h">${tx('Seiten-Lesezeichen')}</div>
      ${marks.length ? `<div class="list">${marks.map(p => { const [s, v] = pages[p - 1]; return `<button class="row" data-mp="${p}"><span style="color:var(--accent)">${I.markOn.replace('<svg', '<svg width="20" height="20"')}</span><div class="grow"><div class="name">${tx('Seite {p}', { p })}</div><div class="small muted">${h(Q.surah(s).name)} ${s}:${v} · ${tx('Juz')} ${juzOf(s, v)}</div></div></button>`; }).join('')}</div>` : `<p class="hint">${tx('Noch keine Lesezeichen. Tippe unten auf das Lesezeichen, um diese Seite zu merken.')}</p>`}`, sh => {
      const goTo = () => { const p = Math.round(+sh.querySelector('#m-go').value); if (p >= 1 && p <= PAGES) { closeSheet(); jump(p); } };
      sh.addEventListener('click', e => {
        if (e.target.closest('[data-mgo]')) return goTo();
        const b = e.target.closest('[data-mp]'); if (b) { closeSheet(); jump(+b.dataset.mp); }
      });
      sh.querySelector('#m-go').addEventListener('keydown', e => { if (e.key === 'Enter') goTo(); });
    });
  }
  function moreSheet() {
    openSheet(tx('Mehr'), `
      <div class="list">
        <label class="set"><div class="grow">${tx('Tajwīd-Farben')}</div><input type="checkbox" id="m-tj" ${settings.mushafTajweed ? 'checked' : ''}></label>
        <label class="set"><div class="grow">${tx('Lautschrift')}<div class="small muted">${tx('Erscheint zusammen mit der Übersetzung')}</div></div><input type="checkbox" id="m-la" ${showLa() ? 'checked' : ''}></label>
      </div>
      <div class="card stack small m-legend">${LEGEND.map(([g, l]) => `<div><span class="m-dot tj-bg-${g}"></span>${tx(l)}</div>`).join('')}</div>
      <div class="list" style="margin-top:12px">
        <div class="set" style="display:block"><div style="display:flex;justify-content:space-between"><span>${tx('Schriftgröße')}</span><span class="muted" id="m-sz-v">${settings.mushafSize}</span></div><input type="range" min="22" max="42" step="1" value="${settings.mushafSize}" id="m-sz"></div>
      </div>
      <p class="hint">${tx('Seitenaufteilung wie im Medina-Mushaf (Tanzil). Die Zeilen passen sich der Bildschirmbreite an.')}</p>`, sh => {
      sh.querySelector('#m-tj').addEventListener('change', async e => {
        settings.mushafTajweed = e.target.checked; save();
        if (settings.mushafTajweed && !tjMap) tjMap = await loadTj().catch(() => null);
        jump(page);
      });
      sh.querySelector('#m-la').addEventListener('change', e => { settings.mushafLa = e.target.checked; save(); if (settings.mushafTr) jump(page); });
      const sz = sh.querySelector('#m-sz');
      sz.addEventListener('input', () => { sh.querySelector('#m-sz-v').textContent = sz.value; app.querySelector('.m-wrap').style.setProperty('--m-size', sz.value + 'px'); });
      sz.addEventListener('change', () => { settings.mushafSize = +sz.value; save(); });
    });
  }

  app.addEventListener('click', onClick);
  function onClick(e) {
    const b = e.target.closest('[data-m]');
    if (!b || !pages) { if (b?.dataset.m === 'back') history.length > 1 ? history.back() : (location.hash = '#/read'); return; }
    const k = b.dataset.m;
    if (k === 'back') return history.length > 1 ? history.back() : (location.hash = '#/read');
    if (k === 'juz') return juzSheet();
    if (k === 'sura') return suraSheet();
    if (k === 'page') return pageSheet();
    if (k === 'retry') return jump(page);
    if (k === 'play') {
      const st = A.state;
      if (st.cont && st.s && st.playing) return A.toggle();
      // Pausiert und die Stelle ist noch auf dieser Seite: dort weiter. Sonst ab dem obersten Vers im Bild.
      if (st.cont && st.s && pageOf(pages, st.s, st.v) === page) return A.toggle();
      const [s, v] = topVerse || firstOfPage();
      return A.play(s, v, true);
    }
    if (k === 'mark') {
      const i = settings.mushafMarks.indexOf(page);
      if (i >= 0) settings.mushafMarks.splice(i, 1); else settings.mushafMarks.push(page);
      save(); paintBar();
      return toast?.(i >= 0 ? tx('Lesezeichen entfernt') : tx('Seite {p} gemerkt', { p: page }));
    }
    if (k === 'auto') return setAuto((autoSpeed + 1) % 4);
    if (k === 'share') return shareSheet();
    if (k === 'trans') { settings.mushafTr = !settings.mushafTr; save(); paintBar(); return jump(page); }
    if (k === 'more') return moreSheet();
  }
  // Von Hand scrollen hält das Auto-Scrollen nicht an; Tippen auf die Seite schon
  const stopAuto = e => { if (autoSpeed && !e.target.closest('.m-bar')) setAuto(0); };
  app.addEventListener('pointerdown', stopAuto);
  window.addEventListener('scroll', onScroll, { passive: true });

  paintBar();
  (async () => {
    try {
      [pages, tjMap] = await Promise.all([loadPages(), settings.mushafTajweed ? loadTj().catch(() => null) : null]);
    } catch {
      box.innerHTML = `<div class="card empty"><p>${tx('Die Seite konnte nicht geladen werden.')}</p></div>`;
      return;
    }
    if (!alive) return;
    const st = A.state;
    if (!startPage && st.cont && st.s) jump(pageOf(pages, st.s, st.v), st.s, st.v);
    else jump(page);
  })();

  return () => {
    alive = false;
    setAuto(0);
    A.offChange(onAudio);
    window.removeEventListener('scroll', onScroll);
    app.removeEventListener('click', onClick);
    app.removeEventListener('pointerdown', stopAuto);
    document.body.classList.remove('mushaf-on');
    clearTimeout(saveT);
    settings.mushafPage = page; save();
  };
}
