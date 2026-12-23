// „Impulse“: Vollbild-Karten zum Hochwischen (Verse, Duas, Namen Allahs, Hadithe).
// Nur Inhalte, die schon in der App stecken. Was man sieht und merkt, bleibt auf dem Gerät.
import * as Q from './quran.js';
import * as A from './audio.js';
import * as ST from './stats.js';
import { tx } from './i18n.js';
import { settings, save } from './quran.js';
import { DAILY, dailyRef } from './card.js';
import { MOODS, parseRef } from './moments.js';
import { NAMES } from './names-data.js';
import { DUAS } from './duas-data.js';
// Als Ganzes geladen: Liegt nach einem Update noch die alte Datei im Zwischenspeicher, startet die App trotzdem
import * as AD from './adhkar.js';

const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const COL = { de: 2, en: 3, tr: 4 }; // Spalte der Bedeutung in NAMES
const BATCH = 10;       // nach so vielen Impulsen kommt eine Pausenkarte
const MAX_AR = 230;     // längere Texte passen nicht gut auf eine Karte
const SEEN_MAX = 150;
const LOOKS = 6;

const HEART = on => `<svg viewBox="0 0 24 24" fill="${on ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M12 20.3S3.5 15.4 3.5 9.3A4.6 4.6 0 0 1 12 6.9a4.6 4.6 0 0 1 8.5 2.4c0 6.1-8.5 11-8.5 11z"/></svg>`;

const HADITHS = [
  { ar: 'مَنْ دَلَّ عَلَى خَيْرٍ فَلَهُ مِثْلُ أَجْرِ فَاعِلِهِ', la: 'Man dalla ʿalā khayrin fa-lahū mithlu ajri fāʿilih.',
    m: '„Wer zu etwas Gutem hinführt, erhält den gleichen Lohn wie der, der es tut.“', src: 'Sahih Muslim 1893' },
  { ar: 'إِنَّ لِلَّهِ تِسْعَةً وَتِسْعِينَ اسْمًا، مِائَةً إِلَّا وَاحِدًا، مَنْ أَحْصَاهَا دَخَلَ الْجَنَّةَ', la: '',
    m: '„Allah hat neunundneunzig Namen, hundert weniger einen. Wer sie sich zu eigen macht, kommt ins Paradies.“', src: 'Sahih al-Bukhari 2736 · Sahih Muslim 2677' }
];

// Kennungen: v:94:5-6 (Verse), d:3 (Dua), n:12 (Name), h:0 (Hadith)
const VERSES = [...new Set([...DAILY, ...MOODS.flatMap(m => m.refs)])].map(r => 'v:' + r);
const POOL = {
  v: VERSES,
  d: DUAS.map((d, i) => (d.ar.length <= MAX_AR ? 'd:' + i : '')).filter(Boolean),
  n: NAMES.map((_, i) => 'n:' + i),
  h: HADITHS.map((_, i) => 'h:' + i)
};
const MIX = ['v', 'd', 'v', 'n', 'v', 'v', 'd', 'v', 'n', 'v'];

const valid = id => (id[0] === 'v' ? VERSES.includes(id) : !!POOL[id[0]]?.includes(id));
const saved = () => (settings.feedSaved ||= []);

// Zufällig aus dem, was man länger nicht gesehen hat
function pick(kind, taken) {
  const seen = settings.feedSeen || [];
  const free = POOL[kind].filter(id => !taken.has(id));
  const fresh = free.filter(id => !seen.includes(id));
  const from = fresh.length ? fresh : free.sort((a, b) => seen.indexOf(a) - seen.indexOf(b)).slice(0, 8);
  return from[Math.floor(Math.random() * from.length)];
}

// Bleibt beim Wechsel in den Leser und zurück erhalten
const mem = { all: { ids: [], at: 0 }, saved: { ids: [], at: 0 }, tab: 'all' };

export function render(app, ui) {
  const { I, openSheet, toast, cardSheet, go } = ui;
  const L = Q.uiLang();
  let alive = true, sound = false, mine = false, cur = null, readT = 0;
  // Läuft gerade eine Sure, macht sie Pause: hier ist der kleine Player ausgeblendet
  if (A.state.playing) A.toggle();
  document.body.classList.add('feed-on');

  app.innerHTML = `
    <div class="fd-top">
      <button class="fd-back" data-act="back" aria-label="${tx('Zurück')}">${I.back}</button>
      <div class="fd-tabs"><button data-ftab="all">${tx('Für dich')}</button><button data-ftab="saved">${tx('Gemerkt')}</button></div>
      <span style="width:44px"></span>
    </div>
    <main class="fd" tabindex="0" aria-label="${tx('Impulse')}"></main>`;
  const box = app.querySelector('.fd');
  const store = () => mem[mem.tab];

  const shell = (id, i) => {
    if (id === 'pause') return `
      <section class="fd-card fd-look-0" data-id="pause">
        <div class="fd-mid"><div class="fd-fit"><div class="fd-moon">${I.moon}</div>
          <h2>${tx('Kurze Pause?')}</h2><p class="fd-tl">${tx('Das waren {n} Impulse. Nimm dir einen Moment, um einen davon mitzunehmen.', { n: BATCH })}</p>
          <button class="pill-btn" data-f="end">${tx('Für heute reicht’s')}</button></div></div>
        <div class="fd-hint">${tx('Oder weiter nach oben wischen')}</div>
      </section>`;
    const kind = id[0], on = saved().includes(id);
    const b = (f, ic, l, cls = '') => `<button data-f="${f}" class="${cls}" aria-label="${l}"><span>${ic}</span><small>${l}</small></button>`;
    return `
      <section class="fd-card fd-look-${i % LOOKS}" data-id="${id}">
        <div class="fd-mid"><div class="fd-fit"><div class="fd-load">${tx('Lädt …')}</div></div></div>
        <div class="fd-info"></div>
        <div class="fd-rail">
          ${b('save', HEART(on), tx('Merken'), on ? 'on' : '')}
          ${kind === 'v' ? b('play', I.play, tx('Anhören')) : ''}
          ${b('share', I.share, tx('Teilen'))}
          ${kind === 'h' ? '' : b('open', I.book, kind === 'v' ? tx('Lesen') : tx('Alle'))}
        </div>
        ${i === 0 ? `<div class="fd-hint fd-first">${tx('Nach oben wischen')}</div>` : ''}
      </section>`;
  };

  // Schrift verkleinern, bis der Text auf die Karte passt
  const fit = card => {
    const mid = card.querySelector('.fd-mid'), f = card.querySelector('.fd-fit');
    for (let k = 1; k >= .5; k -= .05) { f.style.setProperty('--k', k.toFixed(2)); if (f.offsetHeight <= mid.clientHeight) break; }
  };

  const body = (card, { ar, la, tl, dir, title, info }) => {
    card.querySelector('.fd-fit').innerHTML = `
      ${title ? `<h2>${h(title)}</h2>` : ''}
      <div class="fd-ar" lang="ar" dir="rtl">${ar}</div>
      ${la ? `<div class="fd-la">${h(la)}</div>` : ''}
      ${tl ? `<div class="fd-tl"${dir ? ` dir="${dir}"` : ''}>${h(tl)}</div>` : ''}`;
    card.querySelector('.fd-info').innerHTML = info;
    fit(card);
  };

  async function fill(card) {
    const id = card.dataset.id;
    if (id === 'pause') return fit(card);
    const [kind, ...rest] = id.split(':'), n = +rest[0];
    const line = (tag, src, more = '') => `<b>${h(tag)}</b><div>${h(src)}</div>${more}`;
    if (kind === 'n') {
      const x = NAMES[n];
      return body(card, { ar: x[0], title: '', la: L === 'ar' ? '' : x[1], tl: L === 'ar' ? '' : x[COL[L]], info: line(tx('Die 99 Namen Allahs'), `${n + 1} / 99`) });
    }
    if (kind === 'h') {
      const x = HADITHS[n];
      return body(card, { ar: x.ar, la: L === 'ar' ? '' : x.la, tl: L === 'ar' ? '' : tx(x.m), info: line(tx('Hadith'), x.src) });
    }
    if (kind === 'd') {
      const d = DUAS[n];
      const ar = (d.q && await AD.duaVerses?.(d).catch(() => null)) || d.ar;
      return body(card, { ar, title: d.t[L] || d.t.en, la: L === 'ar' ? '' : d.la, tl: L === 'ar' ? '' : d.m[L] || d.m.en,
        info: line(tx('Dua') + (d.n ? ` · ${d.n}×` : ''), d.src) });
    }
    const r = parseRef(rest.join(':')), vs = Array.from({ length: r.to - r.from + 1 }, (_, i) => r.from + i);
    const ed = settings.showTrans ? Q.editionInfo(settings.edition) : null;
    const [ar, la] = await Promise.all([Q.chapter(Q.ARABIC, r.s), settings.showTranslit ? Q.chapter(Q.TRANSLIT, r.s) : null]);
    const src = `${Q.surah(r.s).name} ${r.s}:${r.from}${r.to > r.from ? '–' + r.to : ''}`;
    const show = (tr, notes) => body(card, {
      ar: vs.map(v => `${h(ar[v - 1])} <span class="v-end">﴿${Q.arNum(v)}﴾</span>`).join(' '),
      la: la && vs.map(v => la[v - 1]).join(' '), tl: tr && vs.map(v => tr[v - 1]).join(' '), dir: ed?.d === 'rtl' ? 'rtl' : 'ltr',
      info: line(tx('Quran'), src, `<div class="fd-rec" hidden></div>${tr ? `<div class="fd-ed">${tx('Übersetzung: {a}, Quelle: QuranEnc.com', { a: h(ed.a) })}</div>` : ''}${notes ? `<button class="fd-note" data-f="note">${tx('Fußnote')}</button>` : ''}`)
    });
    show(null);
    if (!ed) return;
    try {
      const [tr, notes] = await Promise.all([Q.chapter(settings.edition, r.s), Q.notes(settings.edition, r.s)]);
      if (!alive || !card.isConnected) return;
      const nt = vs.map(v => notes[v - 1]).filter(Boolean).join('\n\n');
      card.fdNote = nt;
      show(tr, nt);
      paintPlay();
    } catch { /* offline: Arabisch und Lautschrift reichen */ }
  }
  const safeFill = c => fill(c).catch(() => {
    const l = c.querySelector('.fd-load');
    if (l) l.textContent = tx('Die Verse konnten nicht geladen werden.');
  });

  const add = ids => {
    const from = box.children.length;
    box.insertAdjacentHTML('beforeend', ids.map((id, i) => shell(id, from + i)).join(''));
    for (const c of [...box.children].slice(from)) { safeFill(c); io.observe(c); }
  };

  let arLen = null;
  async function more() {
    if (more.busy) return;
    more.busy = true;
    try {
      // Verse, die für eine Karte zu lang sind, einmal aussortieren
      if (!arLen) {
        arLen = true;
        const suras = [...new Set(POOL.v.map(id => parseRef(id.slice(2)).s))];
        const t = Object.fromEntries(await Promise.all(suras.map(async s => [s, await Q.chapter(Q.ARABIC, s)])));
        POOL.v = POOL.v.filter(id => { const r = parseRef(id.slice(2)); return t[r.s].slice(r.from - 1, r.to).join(' ').length <= MAX_AR; });
      }
      if (!alive || mem.tab !== 'all') return;
      const ids = mem.all.ids, taken = new Set(ids.slice(-60)), out = [];
      const mix = [...MIX];
      if (Math.random() < .3) mix[6] = 'h';
      for (const k of mix) {
        const d = dailyRef(), today = `v:${d.s}:${d.v}`;
        const id = !ids.length && !out.length ? today : pick(k, taken);
        if (id) { taken.add(id); out.push(id); }
      }
      out.push('pause');
      ids.push(...out);
      add(out);
      if (!cur) enter(box.children[0]);
    } finally { more.busy = false; }
  }

  const parse = c => (c?.dataset.id[0] === 'v' ? parseRef(c.dataset.id.slice(2)) : null);
  function play(c) {
    const r = parse(c);
    if (!r) return;
    mine = true;
    A.playRange(r.s, r.from, r.to);
  }
  const isMine = c => { const r = parse(c); return !!(mine && r && A.state.s === r.s && A.state.v >= r.from && A.state.v <= r.to); };
  function paintPlay() {
    if (!cur) return;
    const on = isMine(cur) && (A.state.playing || A.state.loading);
    const b = cur.querySelector('[data-f="play"]');
    if (b) {
      b.classList.toggle('on', on);
      b.innerHTML = `<span>${on ? I.pause : I.play}</span><small>${on ? tx('Pause') : tx('Anhören')}</small>`;
      b.setAttribute('aria-label', on ? tx('Pause') : tx('Anhören'));
    }
    cur.classList.toggle('playing', on);
    const rec = cur.querySelector('.fd-rec');
    if (rec) { rec.hidden = !on; rec.textContent = `♪ ${A.reciterName()}`; }
  }
  function toggleSound() {
    if (!parse(cur)) return;
    if (isMine(cur) && A.state.playing) { sound = false; A.toggle(); } else { sound = true; play(cur); }
  }
  const onAudio = st => {
    paintPlay();
    if (mine && st.error && sound) { sound = false; toast(tx(st.error)); }
  };
  A.onChange(onAudio);

  function enter(c) {
    if (c === cur) return;
    cur?.classList.remove('cur', 'playing');
    cur = c;
    c.classList.add('cur');
    const i = [...box.children].indexOf(c), id = c.dataset.id;
    store().at = i;
    clearTimeout(readT);
    if (id !== 'pause') {
      settings.feedSeen = [...(settings.feedSeen || []).filter(x => x !== id), id].slice(-SEEN_MAX);
      save();
      const r = parse(c);
      if (r) readT = setTimeout(() => { for (let v = r.from; v <= r.to; v++) ST.read(r.s, v); }, 2500);
    }
    // Ton an: der nächste Vers beginnt von selbst, bei Karten ohne Rezitation ist Stille
    if (sound && parse(c)) play(c);
    else if (mine && A.state.s) A.stop();
    paintPlay();
    if (mem.tab === 'all' && i >= box.children.length - 4) more();
  }
  const io = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting && alive) enter(e.target); }, { root: box, threshold: .6 });

  function open(tab) {
    mem.tab = tab;
    if (mine && A.state.s) A.stop();
    io.disconnect();
    cur = null;
    box.innerHTML = '';
    for (const b of app.querySelectorAll('[data-ftab]')) { b.classList.toggle('on', b.dataset.ftab === tab); b.setAttribute('aria-pressed', b.dataset.ftab === tab); }
    if (tab === 'saved') {
      mem.saved.ids = saved().filter(valid);
      if (!mem.saved.ids.length) {
        box.innerHTML = `<section class="fd-card fd-look-0"><div class="fd-mid"><div class="fd-fit"><div class="fd-moon">${HEART(false)}</div><h2>${tx('Noch nichts gemerkt')}</h2><p class="fd-tl">${tx('Tippe bei einem Impuls auf das Herz, dann findest du ihn hier wieder.')}</p></div></div></section>`;
        return;
      }
    }
    const st = store();
    if (st.ids.length) {
      add(st.ids);
      const at = box.children[Math.min(st.at, box.children.length - 1)];
      box.scrollTop = at.offsetTop;
      enter(at);
    } else more();
    box.focus({ preventScroll: true });
  }

  async function shareText(card) {
    const t = s => card.querySelector(s)?.innerText.trim();
    const text = [t('h2'), t('.fd-ar'), t('.fd-la'), t('.fd-tl'), '— ' + (t('.fd-info b') + ', ' + t('.fd-info div')), 'HikmAya'].filter(Boolean).join('\n\n');
    if (navigator.share) { try { await navigator.share({ text }); } catch { /* abgebrochen */ } return; }
    try { await navigator.clipboard.writeText(text); toast(tx('Text kopiert')); } catch { toast(tx('Teilen nicht möglich')); }
  }
  function toggleSave(card, only) {
    const id = card.dataset.id, l = saved(), i = l.indexOf(id);
    if (i >= 0 && only) return;
    if (i >= 0) l.splice(i, 1); else l.unshift(id);
    save();
    const b = card.querySelector('[data-f="save"]');
    b.classList.toggle('on', i < 0);
    b.querySelector('span').innerHTML = HEART(i < 0);
  }

  let tapT = 0;
  const click = e => {
    const tab = e.target.closest('[data-ftab]');
    if (tab) return open(tab.dataset.ftab);
    const card = e.target.closest('.fd-card'), b = e.target.closest('[data-f]');
    if (!card || !card.dataset.id) return;
    if (card !== cur) enter(card);
    const id = card.dataset.id, r = parse(card);
    if (!b) {
      if (id === 'pause' || e.target.closest('button') || String(getSelection())) return;
      // Einmal tippen: Ton an/aus. Zweimal tippen: merken.
      if (tapT) {
        clearTimeout(tapT); tapT = 0;
        toggleSave(card, true);
        const p = document.createElement('div');
        p.className = 'fd-pop'; p.innerHTML = HEART(true);
        card.append(p); setTimeout(() => p.remove(), 800);
      } else tapT = setTimeout(() => { tapT = 0; if (alive && card === cur) toggleSound(); }, 260);
      return;
    }
    switch (b.dataset.f) {
      case 'save': return toggleSave(card);
      case 'play': return toggleSound();
      case 'share': return r ? cardSheet(r.s, r.from) : shareText(card);
      case 'open': return go(r ? `#/s/${r.s}/${r.from}` : id[0] === 'd' ? '#/duas' : '#/names');
      case 'note': return openSheet(tx('Fußnote'), `<p style="white-space:pre-line">${h(card.fdNote)}</p>`);
      case 'end': return go('#/read');
    }
  };
  app.addEventListener('click', click);
  const key = e => {
    if (document.querySelector('.sheet') || !['ArrowDown', 'ArrowUp'].includes(e.key) || !cur) return;
    e.preventDefault();
    (e.key === 'ArrowDown' ? cur.nextElementSibling : cur.previousElementSibling)?.scrollIntoView({ behavior: 'smooth' });
  };
  document.addEventListener('keydown', key);
  const resize = () => { for (const c of box.children) if (c.querySelector('.fd-ar, h2')) fit(c); if (cur) box.scrollTop = cur.offsetTop; };
  addEventListener('resize', resize);
  document.fonts?.load('30px "Amiri Quran"', 'ا').then(() => { if (alive) resize(); }).catch(() => {});

  open(mem.tab);

  return () => {
    alive = false;
    clearTimeout(readT); clearTimeout(tapT);
    io.disconnect();
    A.offChange(onAudio);
    app.removeEventListener('click', click);
    document.removeEventListener('keydown', key);
    removeEventListener('resize', resize);
    document.body.classList.remove('feed-on');
    if (mine && A.state.s) A.stop();
  };
}
