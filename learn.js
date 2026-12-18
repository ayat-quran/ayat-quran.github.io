// „Beten lernen“: Gebetswaschung und Gebet Schritt für Schritt für neue Muslime.
import * as Q from './quran.js';
import { tx } from './i18n.js';
import { POSES } from './poses.js';
import { LANGS, FROM_EDITION, PHRASES, UI, WUDU, WUDU_NOTE, STEPS, PRAYER_NAMES, RAKAT, LOUD, RAKAT_TEXT, KNOW } from './learn-data.js';

const { settings, save } = Q;
const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function learnLang() {
  if (settings.learnLang && LANGS.some(l => l[0] === settings.learnLang)) return settings.learnLang;
  return LANGS.some(l => l[0] === Q.uiLang()) ? Q.uiLang() : 'en';
}

function phrase(id, L) {
  const p = PHRASES[id];
  return `
    <div class="say">
      ${p.n || p.opt ? `<div class="say-tags">${p.n ? `<span class="tag">${p.n}${UI.times[L]}</span>` : ''}${p.opt ? `<span class="tag soft">${UI.optional[L]}</span>` : ''}</div>` : ''}
      <div class="say-ar" lang="ar">${p.ar}</div>
      ${L === 'ar' ? '' : `<div class="say-la">${h(p.la)}</div>`}
      ${p.t[L] ? `<div class="say-tl">${h(p.t[L])}</div>` : ''}
    </div>`;
}

export function renderLearn(app, L, iconPlay, iconBook) {
  L = L || learnLang();
  const step = (s, i) => `
    <article class="step">
      <div class="step-head">
        <div class="pose-box">${POSES[s.pose]}</div>
        <div><div class="step-no">${i + 1}</div><h3>${h(s.h[L])}</h3></div>
      </div>
      <p>${h(s.t[L])}</p>
      ${s.quran ? `<div class="say quran-block" data-surah="${s.quran}"><div class="loading" style="padding:10px 0">…</div></div>
        <div class="step-actions"><button class="pill-btn ghost" data-learn-play="${s.quran}">${iconPlay} ${UI.listen[L]}</button><button class="pill-btn ghost" data-go="#/s/${s.quran}">${iconBook} ${UI.read[L]}</button></div>` : ''}
      ${(s.say || []).map(id => phrase(id, L)).join('')}
    </article>`;
  const names = PRAYER_NAMES[L];
  app.innerHTML = `
    <header class="reader-head">
      <button class="icon-btn" data-act="back" aria-label="${tx('Zurück')}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 5-7 7 7 7"/></svg></button>
      <div class="t"><b>${h(UI.title[L])}</b><span>${h(UI.example[L])}</span></div>
      <span style="width:40px"></span>
    </header>
    <main class="screen" style="padding-top:12px" dir="${L === 'ar' ? 'rtl' : 'ltr'}">
      <div class="lang-chips">${LANGS.map(([c, n]) => `<button data-learn-lang="${c}" class="${c === L ? 'on' : ''}">${n}</button>`).join('')}</div>
      <p class="muted" style="margin:14px 4px 0">${h(UI.intro[L])}</p>

      <div class="section-h">${h(UI.wudu[L])}</div>
      <div class="card wudu">${WUDU.map((w, i) => `
        <div class="w-row"><div class="w-ico">${w.e}</div><div class="grow"><div class="w-t"><b>${i + 1}.</b> ${h(w.t[L])}</div>${(w.say || []).map(id => phrase(id, L)).join('')}</div></div>`).join('')}
        <p class="hint" style="margin:10px 0 0">${h(WUDU_NOTE[L])}</p>
      </div>

      <div class="section-h">${h(UI.prayer[L])}</div>
      <p class="hint" style="margin:-4px 6px 12px">${h(UI.example[L])}</p>
      ${STEPS.map(step).join('')}

      <div class="section-h">${h(UI.rakat[L])}</div>
      <div class="list">${names.map((n, i) => `
        <div class="t-row" style="display:flex;align-items:center;padding:13px 16px;border-bottom:1px solid var(--line);gap:12px">
          <div style="flex:1;font-weight:600">${h(n)}</div>
          <span class="small muted">${LOUD[i] ? RAKAT_TEXT.loud[L] : RAKAT_TEXT.quiet[L]}</span>
          <b class="num" style="color:var(--accent-ink)">${RAKAT[i]} ${RAKAT_TEXT.rak[L]}</b>
        </div>`).join('')}</div>
      <p class="hint">${h(RAKAT_TEXT.how[L])}</p>

      <div class="section-h">${h(UI.know[L])}</div>
      <div class="card stack">${KNOW[L].map(k => `<div class="small">• ${h(k)}</div>`).join('')}</div>
      <p class="hint">${h(UI.langNote[L])}</p>
    </main>`;
  fillQuran(app, L);
}

async function fillQuran(app, L) {
  // Auf Arabisch reicht der Originaltext; die Übersetzung nur, wenn sie eingeschaltet ist
  const info = L === 'ar' && !settings.showTrans ? null : Q.editionInfo(settings.edition);
  for (const box of app.querySelectorAll('.quran-block')) {
    const n = +box.dataset.surah;
    try {
      const [ar, tr, tl, fn] = await Promise.all([Q.chapter(Q.ARABIC, n), Q.chapter(Q.TRANSLIT, n), info ? Q.chapter(settings.edition, n) : null, info ? Q.notes(settings.edition, n) : null]);
      if (!box.isConnected) return;
      const dir = info?.d === 'rtl' ? 'rtl' : 'ltr';
      box.innerHTML = ar.map((a, i) => `
        <div class="q-line">
          <div class="say-ar" lang="ar">${h(a)} <span class="v-end">﴿${Q.arNum(i + 1)}﴾</span></div>
          ${L === 'ar' ? '' : `<div class="say-la">${h(tr[i])}</div>`}
          ${tl ? `<div class="say-tl" dir="${dir}">${h(tl[i])}</div>` : ''}
          ${fn?.[i] ? `<div class="v-fn" dir="${dir}">${h(fn[i])}</div>` : ''}
        </div>`).join('');
    } catch {
      if (box.isConnected) box.innerHTML = `<div class="small muted">${tx('Offline – bitte mit Internet öffnen.')}</div>`;
    }
  }
}

export function setLearnLang(c) { settings.learnLang = c; save(); }
