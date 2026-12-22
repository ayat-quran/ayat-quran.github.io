// „Beten lernen“: Gebetswaschung und Gebet Schritt für Schritt für neue Muslime.
import * as Q from './quran.js';
import { tx } from './i18n.js';
import { POSES } from './poses.js';
import { LANGS, FROM_EDITION, PHRASES, UI, WUDU, WUDU_NOTE, GHUSL, GHUSL_NOTE, STEPS, PRAYER_NAMES, RAKAT, LOUD, RAKAT_TEXT, KNOW } from './learn-data.js';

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

export function renderLearn(app, L, iconPlay, iconBook, mode) {
  L = L || learnLang();
  if (mode === 'ghusl') return renderGhusl(app, L);
  const step = (s, i) => `
    <article class="step" data-pose="${s.pose}"${(s.say || []).some(x => x === 'tashahhud' || x === 'salawat') ? ' data-finger="1"' : ''}>
      <div class="step-head">
        <div class="pose-box">${POSES[s.pose]}</div>
        <div><div class="step-no">${i + 1}</div><h3>${h(s.h[L])}</h3></div>
      </div>
      <p>${h(s.t[L])}</p>
      ${s.quran ? `<div class="say quran-block" data-surah="${s.quran}"><div class="loading" style="padding:10px 0">…</div></div>
        <div class="step-actions"><button class="pill-btn ghost" data-learn-play="${s.quran}">${iconPlay} ${UI.listen[L]}</button><button class="pill-btn ghost" data-go="#/s/${s.quran}">${iconBook} ${UI.read[L]}</button></div>` : ''}
      ${(s.say || []).map(id => phrase(id, L)).join('')}
      ${s.say ? `<div class="step-actions"><button class="pill-btn ghost" data-say-play="${i}">${iconPlay} ${UI.listen[L]}</button></div>` : ''}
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
      <div id="wudu-player"></div>
      <div class="card wudu">${WUDU.map((w, i) => `
        <div class="w-row"><div class="w-ico">${w.e}</div><div class="grow"><div class="w-t"><b>${i + 1}.</b> ${h(w.t[L])}</div>${(w.say || []).map(id => phrase(id, L)).join('')}</div></div>`).join('')}
        <p class="hint" style="margin:10px 0 0">${h(WUDU_NOTE[L])}</p>
      </div>


      <div class="section-h">${h(UI.prayer[L])}</div>
      <p class="hint" style="margin:-4px 6px 12px">${h(UI.example[L])}</p>
      <div id="pray-player"></div>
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
  init3d(app, L);
}

// Eigene Seite für die Ganzkörperwaschung, gleicher Aufbau wie „Beten lernen“
function renderGhusl(app, L) {
  app.innerHTML = `
    <header class="reader-head">
      <button class="icon-btn" data-act="back" aria-label="${tx('Zurück')}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 5-7 7 7 7"/></svg></button>
      <div class="t"><b>${h(UI.ghusl[L])}</b><span>${h(UI.ghuslSub[L])}</span></div>
      <span style="width:40px"></span>
    </header>
    <main class="screen" style="padding-top:12px" dir="${L === 'ar' ? 'rtl' : 'ltr'}">
      <div class="lang-chips">${LANGS.map(([c, n]) => `<button data-learn-lang="${c}" class="${c === L ? 'on' : ''}">${n}</button>`).join('')}</div>
      <div style="height:14px"></div>
      <div id="ghusl-player"></div>
      <div class="card wudu">${GHUSL.map((w, i) => `
        <div class="w-row"><div class="w-ico">${w.e}</div><div class="grow"><div class="w-t"><b>${i + 1}.</b> ${h(w.t[L])}</div>${(w.say || []).map(id => phrase(id, L)).join('')}</div></div>`).join('')}
        <p class="hint" style="margin:10px 0 0">${h(GHUSL_NOTE[L])}</p>
      </div>
    </main>`;
  init3d(app, L);
}

// 3D-Figur: erst wenn three.js und WebGL da sind; sonst bleiben die einfachen Zeichnungen
async function init3d(app, L) {
  const D = await import('./learn3d.js').catch(() => null);
  if (!D || !(await D.supported()) || !app.isConnected) return;
  const steps = [...app.querySelectorAll('.step')];
  // Mann oder Frau: eine Wahl für alle Bilder, die App merkt sie sich
  const gender = () => (settings.figure === 'f' ? 'f' : 'm');
  const redrawAll = new Set();
  const figSeg = () => `<div class="fig-seg" role="group">${[['m', UI.man[L]], ['f', UI.woman[L]]].map(([g, n]) =>
    `<button data-fig="${g}" aria-pressed="${gender() === g}" class="${gender() === g ? 'on' : ''}">${h(n)}</button>`).join('')}</div>`;
  app.addEventListener('click', e => {
    const b = e.target.closest('[data-fig]');
    if (!b) return;
    settings.figure = b.dataset.fig; save();
    for (const x of app.querySelectorAll('[data-fig]')) { const on = x.dataset.fig === gender(); x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); }
    redrawAll.forEach(f => f());
  });

  // Drehen mit dem Finger: nur waagerecht, damit man die Seite weiter hoch und runter wischen kann
  const rotatable = (cv, redraw) => {
    let x0 = null, az0 = 0;
    cv.addEventListener('pointerdown', e => { x0 = e.clientX; az0 = cv.az; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', e => {
      if (x0 === null) return;
      cv.az = az0 + (e.clientX - x0) * .012 * (L === 'ar' ? -1 : 1);
      if (!cv.raf) cv.raf = requestAnimationFrame(() => { cv.raf = 0; redraw(); });
    });
    const end = () => { x0 = null; };
    cv.addEventListener('pointerup', end);
    cv.addEventListener('pointercancel', end);
  };

  const ctx = [app, L, rotatable, gender, figSeg, redrawAll];
  initWash3d(...ctx, { box: '#wudu-player', S: WUDU, play: UI.wuduPlay, draw: D.drawWudu, az: D.WUDU_AZ, dir: 'wudu',
    // Absicht und Schahada zum Lesen kürzer, Kopf und Ohren länger
    dur: (i, N) => (i === 0 || i === N - 1 ? 3200 : i === 6 ? 4600 : 3800) });
  initWash3d(...ctx, { box: '#ghusl-player', S: GHUSL, play: UI.ghuslPlay, draw: D.drawGhusl, az: D.GHUSL_AZ, dir: 'ghusl',
    // Kurz-Wudu und ganzer Körper brauchen länger
    dur: i => (i === 0 ? 3200 : i === 3 ? 6400 : i === 6 ? 5200 : 4000) });
  // Ghusl-Seite: kein Gebet
  if (!steps.length) return;

  // Bild je Schritt, gezeichnet sobald es in den Blick kommt
  const seen = new IntersectionObserver(es => es.forEach(en => {
    if (!en.isIntersecting) return;
    seen.unobserve(en.target);
    en.target.redraw();
  }), { rootMargin: '200px' });
  for (const st of steps) {
    const stage = document.createElement('div');
    stage.className = 'stage';
    stage.innerHTML = `<canvas aria-hidden="true"></canvas><span class="stage-hint">⟲ ${h(UI.turn[L])}</span>`;
    st.prepend(stage);
    st.classList.add('has-3d');
    const cv = stage.firstChild;
    cv.az = D.DEFAULT_AZ;
    const opts = { finger: !!st.dataset.finger };
    cv.redraw = () => D.draw(cv, st.dataset.pose, st.dataset.pose, 1, cv.az, { ...opts, gender: gender() });
    redrawAll.add(() => { if (stage.drawn) cv.redraw(); });
    const first = cv.redraw;
    stage.redraw = () => { stage.drawn = true; first(); };
    rotatable(cv, cv.redraw);
    seen.observe(stage);
  }

  // Abspielen: die Figur betet beide Rakat ganz durch und spricht dabei mit.
  // Die Liste darunter zeigt die zweite Rak'a nur als einen Schritt; der Ablauf hier wiederholt
  // ab Al-Fatiha alles bis zur zweiten Niederwerfung, mit einer anderen kurzen Sure.
  const r2 = STEPS.findIndex(s => s.r2), fat = STEPS.findIndex(s => s.quran === 1);
  const item = (i, second) => {
    const s = STEPS[i];
    return {
      i, second, pose: s.pose, say: s.say || [],
      quran: second && s.quran && s.quran !== 1 ? 108 : s.quran,
      // Die Basmala vor Al-Fatiha spricht man in der ersten Rak'a im Schritt davor, in der zweiten direkt davor (Vers 1)
      v0: s.quran === 1 && !second ? 2 : 1,
    };
  };
  const SEQ = [
    ...STEPS.slice(0, r2 + 1).map((_, i) => item(i, false)),
    ...(r2 > fat && fat >= 0 ? STEPS.slice(fat, r2).map((_, k) => item(fat + k, true)) : []),
    ...STEPS.slice(r2 + 1).map((_, k) => item(r2 + 1 + k, false)),
  ];
  const label = k => {
    const q = SEQ[k];
    return q.second ? `${STEPS[r2].h[L]} · ${STEPS[q.i].h[L]}` : `${q.i + 1}. ${STEPS[q.i].h[L]}`;
  };
  // Diese Sätze sagt man schon während der Bewegung, nicht erst danach
  const DURING = ['takbir', 'sami'];
  const box = app.querySelector('#pray-player');
  box.className = 'card player-3d';
  box.innerHTML = `
    <div class="stage big"><canvas aria-hidden="true"></canvas>${figSeg()}<span class="stage-hint">⟲ ${h(UI.turn[L])}</span></div>
    <div class="p3-row">
      <button class="pill-btn" data-p3-play>▶ ${h(UI.play[L])}</button>
      <div class="p3-label grow" aria-live="polite">${h(label(0))}</div>
      <button class="icon-btn" data-p3-sound aria-label="${h(UI.sound[L])}"></button>
    </div>
    <div class="p3-say"></div>
    <div class="p3-dots">${SEQ.map((_, i) => `<button data-p3-go="${i}" aria-label="${h(label(i))}"></button>`).join('')}</div>`;
  const cv = box.querySelector('canvas'), btn = box.querySelector('[data-p3-play]'), lab = box.querySelector('.p3-label');
  const sayBox = box.querySelector('.p3-say'), soundBtn = box.querySelector('[data-p3-sound]');
  const dots = [...box.querySelectorAll('[data-p3-go]')];
  cv.az = D.DEFAULT_AZ;
  const HOLD = 1700, MOVE = 950, AFTER = 500;
  let cur = 0, from = 0, t0 = 0, playing = false, raf = 0, run = 0, look = 'right', finished = false, pre = null;
  const poseOf = k => SEQ[k].pose;
  const fingerOf = k => SEQ[k].say.some(x => x === 'tashahhud' || x === 'salawat');
  const show = (i, t = 1) => {
    D.draw(cv, poseOf(from), poseOf(i), t, cv.az, { finger: fingerOf(i), look, gender: gender() });
    lab.textContent = label(i);
    dots.forEach((d, k) => d.classList.toggle('on', k === i));
  };

  // Ton: Gebetssätze als kleine Aufnahmen in der App, Quran-Teile vom eingestellten Rezitator
  const audio = new Audio();
  audio.preload = 'auto';
  const soundOn = () => settings.learnSound !== false;
  const paintSound = () => {
    soundBtn.innerHTML = soundOn()
      ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="m16 9 5 6M21 9l-5 6"/></svg>';
  };
  paintSound();
  const playOne = src => new Promise(res => {
    audio.onended = audio.onerror = () => res();
    audio.src = src;
    audio.play().catch(() => res());
  });
  const sayLine = (id, k, n) => {
    const p = PHRASES[id];
    sayBox.innerHTML = `<div class="say-ar" lang="ar">${p.ar}</div>${L === 'ar' ? '' : `<div class="say-la">${h(p.la)}${n > 1 ? ` <span class="tag">${k}/${n}</span>` : ''}</div>`}`;
  };
  // Alles abspielen, was in Schritt i gesagt wird; bricht ab, sobald Pause gedrückt wird
  async function speak(i, pre) {
    const my = run, s = SEQ[i];
    const alive = () => playing && my === run && box.isConnected;
    let spoke = !!pre;
    if (pre) await pre;
    const phrases = async () => {
      for (const id of (pre ? s.say.slice(1) : s.say)) {
        const n = PHRASES[id].n || 1;
        for (let k = 1; k <= n && alive(); k++) {
          sayLine(id, k, n);
          // Salam: erst nach rechts, dann nach links; der Pfeil an der Figur zeigt die Richtung
          if (id === 'salam') { look = k === 1 ? 'right' : 'left'; show(i); }
          if (soundOn()) { spoke = true; await playOne(`audio/prayer/${id}.mp3`); } else await wait(1400);
        }
      }
    };
    // Quran-Teil zuerst (nach Al-Fatiha kommt „Amin“); die Basmala wurde im Schritt davor schon gesprochen
    if (s.quran && alive()) {
      const count = Q.surah(s.quran).verses;
      for (let v = s.v0; v <= count && alive(); v++) {
        sayBox.innerHTML = `<div class="small muted">${h(STEPS[s.i].h[L])} · ${h(Q.surah(s.quran).name)} · ${v}/${count}</div>`;
        if (soundOn()) { spoke = true; await playOne(Q.audioUrl(settings.reciter, s.quran, v)); } else await wait(1400);
      }
    }
    await phrases();
    return spoke;
  }
  const wait = ms => new Promise(r => setTimeout(r, ms));

  const frame = now => {
    raf = 0;
    if (!playing || !box.isConnected) return;
    const dt = now - t0;
    if (dt < MOVE) {
      // „Allahu akbar“ und „Sami‘a llahu liman hamidah“ sagt man beim Hinuntergehen oder Aufrichten, nicht erst danach
      const first = SEQ[cur].say[0];
      if (!pre && soundOn() && DURING.includes(first)) { sayLine(first, 1, 1); pre = playOne(`audio/prayer/${first}.mp3`); }
      show(cur, dt / MOVE); raf = requestAnimationFrame(frame); return;
    }
    show(cur, 1);
    const my = run, p0 = pre;
    pre = null;
    speak(cur, p0).then(async spoke => {
      if (!playing || my !== run) return;
      await wait(spoke ? AFTER : HOLD);
      if (!playing || my !== run) return;
      if (cur === SEQ.length - 1) { finished = true; stop(); return; }
      from = cur; cur++; t0 = performance.now(); look = 'right';
      sayBox.innerHTML = '';
      raf = requestAnimationFrame(frame);
    });
  };
  const stop = () => {
    playing = false; run++; pre = null;
    audio.pause();
    btn.innerHTML = `▶ ${h(UI.play[L])}`;
    if (raf) cancelAnimationFrame(raf), raf = 0;
  };
  const start = () => {
    stopStep();
    if (finished) { cur = 0; from = 0; finished = false; }
    playing = true; run++;
    // iPhone erlaubt Ton nur nach einem Tipp: hier mit einem stillen Ton freischalten
    audio.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';
    audio.play().catch(() => {});
    t0 = performance.now() - MOVE;
    btn.innerHTML = `⏸ ${h(UI.pause[L])}`;
    raf = requestAnimationFrame(frame);
  };
  btn.addEventListener('click', () => (playing ? stop() : start()));
  soundBtn.addEventListener('click', () => {
    settings.learnSound = !soundOn(); save(); paintSound();
    if (!soundOn()) audio.pause();
  });
  let stepRun = 0, stepBtn = null;
  const stopStep = () => {
    stepRun++;
    if (stepBtn) { stepBtn.innerHTML = stepBtn.idle; stepBtn = null; audio.pause(); }
  };
  for (const b of app.querySelectorAll('[data-say-play]')) {
    b.idle = b.innerHTML;
    b.addEventListener('click', async () => {
      const again = stepBtn === b;
      stopStep();
      if (again) return;
      if (playing) stop();
      const my = stepRun, s = STEPS[+b.dataset.sayPlay];
      stepBtn = b;
      b.innerHTML = `⏸ ${h(UI.pause[L])}`;
      for (const id of s.say) {
        const n = PHRASES[id].n || 1;
        for (let k = 0; k < n && my === stepRun; k++) await playOne(`audio/prayer/${id}.mp3`);
      }
      if (my === stepRun) stopStep();
    });
  }
  dots.forEach((d, i) => d.addEventListener('click', () => { stop(); finished = false; from = i; cur = i; sayBox.innerHTML = ''; show(i); }));
  rotatable(cv, () => show(cur));
  redrawAll.add(() => show(cur));
  // Pausieren, wenn man wegscrollt oder die App verlässt
  new IntersectionObserver(es => { if (!es[0].isIntersecting && playing) stop(); }).observe(box);
  document.addEventListener('visibilitychange', () => { if (document.hidden && playing) stop(); });
  show(0);
}

// Waschung bzw. Ghusl in 3D: die Figur macht jeden Schritt vor; nasse Stellen werden blau
function initWash3d(app, L, rotatable, gender, figSeg, redrawAll, { box: sel, S, play, draw, az, dir, dur, voiced }) {
  const box = app.querySelector(sel);
  if (!box) return;
  const N = S.length;
  box.className = 'card player-3d';
  box.innerHTML = `
    <div class="stage big"><canvas aria-hidden="true"></canvas>${figSeg()}<span class="stage-hint">⟲ ${h(UI.turn[L])}</span></div>
    <div class="p3-row">
      <button class="pill-btn" data-w3-play>▶ ${h(play[L])}</button>
      <div class="p3-label grow" aria-live="polite"></div>
      <button class="icon-btn" data-w3-sound aria-label="${h(UI.sound[L])}"></button>
    </div>
    <div class="p3-say w3-say"></div>
    <div class="p3-dots">${S.map((w, i) => `<button data-w3-go="${i}" aria-label="${i + 1}. ${h(w.t[L])}"></button>`).join('')}</div>`;
  const cv = box.querySelector('canvas'), btn = box.querySelector('[data-w3-play]'), lab = box.querySelector('.p3-label');
  const sayBox = box.querySelector('.w3-say'), dots = [...box.querySelectorAll('[data-w3-go]')];
  const soundBtn = box.querySelector('[data-w3-sound]');
  cv.az = az;
  // Ton: Erklärung je Schritt als Aufnahme in der App (gleicher Schalter wie beim Gebet);
  // für Sprachen ohne Aufnahme liest die Stimme des Geräts vor, falls es eine hat
  const VOICED = voiced || ['ar', 'de', 'en', 'tr', 'fr', 'es', 'id'];
  const audio = new Audio();
  audio.preload = 'auto';
  const soundOn = () => settings.learnSound !== false;
  const paintSound = () => {
    soundBtn.innerHTML = soundOn()
      ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="m16 9 5 6M21 9l-5 6"/></svg>';
  };
  paintSound();
  const playOne = src => new Promise(res => {
    audio.onended = audio.onerror = () => res();
    audio.src = src;
    audio.play().catch(() => res());
  });
  const deviceSay = txt => new Promise(res => {
    const synth = window.speechSynthesis;
    const v = synth?.getVoices().find(v => v.lang.toLowerCase().startsWith(L));
    if (!v) return res();
    const u = new SpeechSynthesisUtterance(txt);
    u.voice = v; u.lang = v.lang; u.rate = .95;
    u.onend = u.onerror = () => res();
    synth.speak(u);
  });
  let run = 0;
  const speak = async i => {
    const my = run, alive = () => playing && my === run;
    if (!soundOn()) return;
    if (VOICED.includes(L)) await playOne(`audio/${dir}/${L}/${i}.mp3`);
    else await deviceSay(S[i].t[L]);
    // kurze Pause zwischen Erklärung und dem arabischen Satz
    for (const id of S[i].say || []) { await new Promise(r => setTimeout(r, 700)); if (alive()) await playOne(`audio/wudu/${id}.mp3`); }
  };
  let spoken = null, said = false;
  // Dauer je Schritt: Überblenden, dann die Bewegung
  const MOVE = 800, DUR = i => dur(i, N);
  let cur = 0, from = 0, t0 = 0, playing = false, raf = 0, p = 1;
  const text = i => {
    const w = S[i];
    sayBox.innerHTML = `<div class="small">${h(w.t[L])}</div>${(w.say || []).map(id => { const ph = PHRASES[id]; return `<div class="say-ar" lang="ar">${ph.ar}</div>${L === 'ar' ? '' : `<div class="say-la">${h(ph.la)}</div>`}`; }).join('')}`;
  };
  const show = (t = 1) => {
    draw(cv, from, cur, t, p, cv.az, { gender: gender() });
    lab.textContent = `${S[cur].e} ${cur + 1}/${N}`;
    dots.forEach((d, k) => d.classList.toggle('on', k === cur));
  };
  const frame = now => {
    raf = 0;
    if (!playing || !box.isConnected) return;
    const dt = now - t0;
    if (dt < MOVE) { p = 0; show(dt / MOVE); }
    else {
      p = Math.min(1, (dt - MOVE) / DUR(cur));
      show(1);
      if (!spoken) { const my = run; said = false; spoken = speak(cur).then(() => { if (my === run) said = true; }); }
      // weiter erst, wenn die Bewegung fertig ist und die Erklärung zu Ende gesprochen
      if (p >= 1 && said) {
        spoken = null;
        if (cur === N - 1) { stop(); return; }
        from = cur; cur++; p = 0; t0 = now; text(cur);
      }
    }
    raf = requestAnimationFrame(frame);
  };
  const stop = () => {
    playing = false; run++; spoken = null;
    audio.pause(); window.speechSynthesis?.cancel();
    btn.innerHTML = `▶ ${h(play[L])}`;
    if (raf) cancelAnimationFrame(raf), raf = 0;
  };
  const start = () => {
    if (cur === N - 1 && p >= 1) { cur = 0; from = 0; }
    playing = true; run++; spoken = null; from = cur; p = 0; t0 = performance.now() - MOVE; text(cur);
    // iPhone erlaubt Ton nur nach einem Tipp: hier mit einem stillen Ton freischalten
    audio.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';
    audio.play().catch(() => {});
    btn.innerHTML = `⏸ ${h(UI.pause[L])}`;
    raf = requestAnimationFrame(frame);
  };
  btn.addEventListener('click', () => (playing ? stop() : start()));
  soundBtn.addEventListener('click', () => {
    settings.learnSound = !soundOn(); save(); paintSound();
    // Ton aus mitten im Satz: Satz als beendet zählen, damit der Ablauf weiterläuft
    if (!soundOn()) { audio.pause(); audio.onended?.(); window.speechSynthesis?.cancel(); }
  });
  dots.forEach((d, i) => d.addEventListener('click', () => { stop(); from = i; cur = i; p = .5; text(i); show(); }));
  rotatable(cv, () => show());
  redrawAll.add(() => show());
  new IntersectionObserver(es => { if (!es[0].isIntersecting && playing) stop(); }).observe(box);
  document.addEventListener('visibilitychange', () => { if (document.hidden && playing) stop(); });
  // Erst zeichnen, wenn der Bereich in den Blick kommt
  const seen = new IntersectionObserver(es => { if (es[0].isIntersecting) { seen.disconnect(); text(cur); show(); } }, { rootMargin: '200px' });
  seen.observe(box);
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
