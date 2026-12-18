// Lernpfad für Einsteiger: Al-Fatiha und kurze Suren fürs Gebet, Vers für Vers.
// Ein Vers pro Tag ergibt rund einen Monat. Fortschritt bleibt nur auf dem Gerät.
import * as Q from './quran.js';
import * as A from './audio.js';
import { tx, locale, fmtTime } from './i18n.js';

const { settings, save } = Q;
const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const UNITS = [
  { s: 1, why: 'Wird in jeder Rak‘a gelesen. Ohne sie ist das Gebet nicht gültig. Fang hier an.' },
  { s: 112, why: 'Sehr kurz und oft gelesen. Gut als erste Sure nach Al-Fatiha.' },
  { s: 108, why: 'Die kürzeste Sure des Quran, nur drei Verse.' },
  { s: 103, why: 'Drei kurze Verse über Zeit, Glauben und Geduld.' },
  { s: 114, why: 'Bitte um Schutz. Oft abends und vor dem Schlafen gelesen.' },
  { s: 113, why: 'Die Schwester von An-Nas, ebenfalls eine Bitte um Schutz.' }
];

const key = (s, v) => `${s}:${v}`;
const done = () => (settings.path ||= {});
export const total = () => UNITS.reduce((n, u) => n + Q.surah(u.s).verses, 0);
export const learned = () => UNITS.reduce((n, u) => n + Array.from({ length: Q.surah(u.s).verses }, (_, i) => done()[key(u.s, i + 1)]).filter(Boolean).length, 0);

// Nächster Vers, der noch nicht gelernt ist
export function nextStep() {
  for (const u of UNITS) for (let v = 1; v <= Q.surah(u.s).verses; v++) if (!done()[key(u.s, v)]) return { s: u.s, v };
  return null;
}

const nextText = nx => nx ? tx('Als Nächstes: {s}, Vers {v}', { s: h(Q.surah(nx.s).name), v: nx.v }) : tx('Alles gelernt. Mā shāʾ Allāh!');
const countIn = s => Array.from({ length: Q.surah(s).verses }, (_, i) => done()[key(s, i + 1)]).filter(Boolean).length;
function summary(u, ui) {
  const S = Q.surah(u.s), n = countIn(u.s), all = n === S.verses;
  return `<span class="pu-n ${all ? 'ok' : ''}">${all ? '✓' : ui + 1}</span><div class="grow"><b>${h(S.name)}</b> <span class="ar-sm" lang="ar">${S.ar}</span><div class="small muted">${h(S.de)} · ${tx('{n} von {t}', { n, t: S.verses })}</div></div>`;
}

export function render(app) {
  const t = total(), l = learned(), nx = nextStep();
  const hide = !!settings.pathHide;
  app.innerHTML = `
    <header class="reader-head">
      <button class="icon-btn" data-act="back" aria-label="${tx('Zurück')}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 5-7 7 7 7"/></svg></button>
      <div class="t"><b>${tx('Quran fürs Gebet')}</b><span>${tx('Lernpfad für Einsteiger')}</span></div>
      <span style="width:40px"></span>
    </header>
    <main class="screen" style="padding-top:12px">
      <div class="hero">
        <div class="label">${tx('Dein Fortschritt')}</div>
        <div class="big num" id="path-count">${tx('{l} von {t} Versen', { l, t })}</div>
        <div class="path-bar"><i id="path-bar" style="width:${Math.round(l / t * 100)}%"></i></div>
        <div class="meta" id="path-next">${nextText(nx)}</div>
      </div>
      <div class="card small stack" style="margin-top:14px">
        <div>${tx('<b>So geht’s:</b> Hör dir einen Vers dreimal an und sprich ihn nach. Schau dabei auf die Lautschrift. Wenn du ihn ohne Hilfe kannst, setz den Haken.')}</div>
        <div class="muted">${tx('Ein Vers am Tag reicht. So kannst du in etwa einem Monat alles, was du für die Gebete brauchst.')}</div>
      </div>
      <div class="list" style="margin-top:12px"><label class="set"><span class="grow">${tx('Selbsttest')}<span class="small muted" style="display:block">${tx('Lautschrift und Übersetzung verdecken. Antippen deckt sie auf.')}</span></span><input type="checkbox" class="switch" data-path-hide ${hide ? 'checked' : ''}></label></div>
      ${UNITS.map((u, ui) => {
        const open = nx ? nx.s === u.s : ui === 0;
        return `<details class="path-unit" ${open ? 'open' : ''}>
          <summary data-pu="${u.s}">${summary(u, ui)}</summary>
          <p class="small muted" style="margin:4px 0 8px">${h(tx(u.why))}</p>
          <div class="path-verses" data-path-surah="${u.s}"><div class="small muted">${tx('Lädt …')}</div></div>
        </details>`;
      }).join('')}
      <p class="hint">${tx('Vor einer Sure sagt man „Bismillāhi r-raḥmāni r-raḥīm“. Bei Al-Fatiha ist das Vers 1. Lass dir die Aussprache am besten einmal von jemandem in der Moschee zeigen.')}</p>
    </main>`;
  fill(app, hide);
}

async function fill(app, hide) {
  const info = Q.editionInfo(settings.edition);
  for (const box of app.querySelectorAll('[data-path-surah]')) {
    const s = +box.dataset.pathSurah;
    try {
      const [ar, la, tr] = await Promise.all([Q.chapter(Q.ARABIC, s), Q.chapter(Q.TRANSLIT, s), info ? Q.chapter(settings.edition, s) : null]);
      if (!box.isConnected) return;
      const dir = info?.d === 'rtl' ? 'rtl' : 'ltr';
      box.innerHTML = ar.map((a, i) => {
        const v = i + 1, ok = done()[key(s, v)];
        return `<div class="pv ${ok ? 'ok' : ''}">
          <div class="say-ar" lang="ar">${h(a)} <span class="v-end">﴿${Q.arNum(v)}﴾</span></div>
          <div class="pv-help ${hide ? 'hidden' : ''}" data-reveal>
            <div class="say-la">${h(la[i])}</div>
            ${tr ? `<div class="say-tl" dir="${dir}">${h(tr[i])}</div>` : ''}
          </div>
          <div class="pv-act">
            <button class="pill-btn ghost" data-path-play="${s}|${v}">▶ ${tx('3× anhören')}</button>
            <button class="pv-tick ${ok ? 'on' : ''}" data-path-done="${s}|${v}" aria-pressed="${ok ? 'true' : 'false'}">${ok ? '✓ ' + tx('Kann ich') : tx('Kann ich')}</button>
          </div>
        </div>`;
      }).join('');
    } catch {
      if (box.isConnected) box.innerHTML = `<div class="small muted">${tx('Offline – bitte einmal mit Internet öffnen.')}</div>`;
    }
  }
}

// Klicks im Lernpfad; ändert die Seite direkt, ohne neu zu laden
export function click(d, btn) {
  if (d.pathPlay) { const [s, v] = d.pathPlay.split('|').map(Number); A.playOnly(s, v, 3); return true; }
  if (!d.pathDone) return false;
  const [s, v] = d.pathDone.split('|').map(Number);
  const k = key(s, v);
  if (done()[k]) delete done()[k]; else done()[k] = true;
  save();
  const ok = !!done()[k];
  btn.classList.toggle('on', ok);
  btn.setAttribute('aria-pressed', String(ok));
  btn.textContent = ok ? '✓ ' + tx('Kann ich') : tx('Kann ich');
  btn.closest('.pv')?.classList.toggle('ok', ok);
  const ui = UNITS.findIndex(u => u.s === s);
  const sum = document.querySelector(`[data-pu="${s}"]`);
  if (sum) sum.innerHTML = summary(UNITS[ui], ui);
  const t = total(), l = learned();
  document.getElementById('path-count').textContent = tx('{l} von {t} Versen', { l, t });
  document.getElementById('path-bar').style.width = Math.round(l / t * 100) + '%';
  document.getElementById('path-next').textContent = nextText(nextStep()).replace(/&amp;/g, '&');
  return true;
}
