// Rezitation: spielt Verse einer Sure nacheinander ab, mit Wiederholen und Sperrbildschirm-Steuerung.
import * as ST from './stats.js';
import { settings, surah, audioUrl, RECITERS } from './quran.js';

const el = new Audio();
el.preload = 'auto';

// Lücken zwischen den Versen kürzen: Die nächste Datei wird ganz vorgeladen,
// Stille am Anfang und Ende wird gemessen und übersprungen.
const ready = new Map(); // url -> { src, lead, end }
const pending = new Map(); // url -> Promise
let actx = null;
async function measure(buf) {
  const C = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  actx ||= new C(1, 1, 22050);
  const a = await actx.decodeAudioData(buf);
  const d = a.getChannelData(0), sr = a.sampleRate, w = Math.round(sr * .02), n = Math.floor(d.length / w);
  const rms = new Float32Array(n); let peak = 0;
  for (let k = 0; k < n; k++) { let q = 0; for (let i = k * w; i < (k + 1) * w; i++) q += d[i] * d[i]; rms[k] = Math.sqrt(q / w); if (rms[k] > peak) peak = rms[k]; }
  const th = Math.max(.004, peak * .04);
  let f = 0; while (f < n && rms[f] < th) f++;
  let l = n - 1; while (l > f && rms[l] < th) l--;
  if (f >= l) return { lead: 0, end: 0 };
  return { lead: Math.max(0, f * w / sr - .12), end: Math.min(a.duration, (l + 1) * w / sr + .2) };
}
function prep(url) {
  if (ready.has(url)) return Promise.resolve(ready.get(url));
  if (pending.has(url)) return pending.get(url);
  const p = (async () => {
    let r = { src: url, lead: 0, end: 0 };
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(res.status);
      const buf = await res.arrayBuffer();
      r = { src: URL.createObjectURL(new Blob([buf], { type: 'audio/mpeg' })), lead: 0, end: 0, blob: true };
      try { Object.assign(r, await measure(buf.slice(0))); } catch { /* ohne Messung abspielen */ }
    } catch { /* offline o. ä.: normal über die Adresse laden */ }
    pending.delete(url);
    if (r.blob) {
      ready.set(url, r);
      // nur die letzten paar Dateien im Speicher halten
      while (ready.size > 4) { const [k, o] = ready.entries().next().value; if (o.src === el.src) break; ready.delete(k); URL.revokeObjectURL(o.src); }
    }
    return r;
  })();
  pending.set(url, p);
  return p;
}
let tok = 0, cut = 0, cutTimer = 0, advanced = -1;

export const state = { s: 0, v: 0, basmala: false, playing: false, loading: false, repeat: 'off', error: '', only: 0, pl: null, rec: null, clip: '' };
const listeners = new Set();
export const onChange = fn => listeners.add(fn);
export const offChange = fn => listeners.delete(fn);
const emit = () => listeners.forEach(fn => fn(state));

// In einer Playlist hat jede Sure ihren eigenen Rezitator, sonst gilt die Einstellung
const rec = () => state.rec || settings.reciter;
export const reciterName = () => (RECITERS.find(r => r[0] === rec()) || RECITERS[0])[1];

function load(s, v, basmala) {
  Object.assign(state, { s, v, basmala, loading: true, error: '', clip: '' });
  const my = ++tok, url = basmala ? audioUrl(rec(), 1, 1) : audioUrl(rec(), s, v);
  clearTimeout(cutTimer); cutTimer = 0;
  // Schon vorgeladen: sofort aus dem Speicher, ohne Stille vorne. Sonst direkt laden (bleibt im Tipp-Moment, wichtig fürs iPhone).
  const r = ready.get(url);
  cut = r ? r.end : 0;
  el.src = r ? r.src : url;
  if (r?.lead > .05) el.addEventListener('loadedmetadata', () => { if (my === tok) el.currentTime = r.lead; }, { once: true });
  if (!r) prep(url).then(x => { if (my === tok) cut = x.end; });
  el.play().catch(e => {
    if (e.name === 'NotAllowedError') { state.playing = false; state.loading = false; emit(); }
  });
  // Nächste Datei schon vorladen, damit es im Auto ohne Pause weitergeht
  const nx = nextOf(s, v, basmala), ni = !nx && state.pl ? state.pl.items[state.pl.i + 1] : null;
  if (nx) prep(nx.b ? audioUrl(rec(), 1, 1) : audioUrl(rec(), nx.s, nx.v));
  else if (ni) prep(ni.s === 1 || ni.s === 9 ? audioUrl(ni.r || settings.reciter, ni.s, 1) : audioUrl(ni.r || settings.reciter, 1, 1));
  updateSession();
  emit();
}

function nextOf(s, v, basmala) {
  // Lernmodus: nur diesen Vers, so oft wie gewünscht
  if (state.only) return state.only > 1 ? { s, v } : null;
  // Abschnitt (z. B. 20:25-28): nach dem letzten Vers aufhören
  if (state.until && state.until.s === s && v >= state.until.v && !basmala) return null;
  if (basmala) return { s, v: 1 };
  if (state.repeat === 'verse') return { s, v };
  if (v < surah(s).verses) return { s, v: v + 1 };
  if (state.repeat === 'surah') return { s, v: 1 };
  // Buch-Ansicht: nach dem Ende der Sure mit der nächsten weiter (mit Basmala, außer vor At-Tauba)
  if (state.cont && s < 114) return { s: s + 1, v: 1, b: s + 1 !== 9 };
  return null;
}

// Basmala vor Vers 1 jeder Sure außer Al-Fatiha (dort ist sie Vers 1) und At-Tauba.
export function play(s, v = 1, cont = false) {
  state.pl = null; state.rec = null; state.cont = cont;
  state.only = 0;
  state.until = null;
  load(s, v, v === 1 && s !== 1 && s !== 9);
}
// Nur einen Vers abspielen, times-mal hintereinander (für den Lernpfad)
export function playOnly(s, v, times = 1) {
  state.pl = null; state.rec = null; state.cont = false;
  state.only = times;
  state.until = null;
  load(s, v, false);
}
export function toggle() {
  if (!state.s && !state.clip) return;
  if (el.paused) el.play().catch(() => {});
  else el.pause();
}
// Nur die Verse from bis to einer Sure abspielen (ohne Basmala)
export function playRange(s, from, to) {
  state.pl = null; state.rec = null; state.cont = false;
  state.only = 0;
  state.until = { s, v: to };
  load(s, from, false);
}
// Kurze eigene Aufnahme (Dua oder Name Allahs) über denselben Player: So darf auch das iPhone beim Wischen weiterspielen
export function playClip(url, title = '') {
  stop();
  Object.assign(state, { clip: url, loading: true, error: '' });
  el.src = url;
  el.play().catch(e => {
    if (e.name === 'NotAllowedError') { state.playing = false; state.loading = false; emit(); }
  });
  if ('mediaSession' in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title, artist: 'HikmAya', artwork: [{ src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' }] });
  emit();
}
export function stop() {
  tok++; cut = 0; clearTimeout(cutTimer); cutTimer = 0;
  state.only = 0;
  state.until = null;
  el.pause();
  el.removeAttribute('src');
  el.load();
  Object.assign(state, { s: 0, v: 0, playing: false, loading: false, basmala: false, pl: null, rec: null, clip: '' });
  emit();
}
// Playlist: Suren nacheinander, jede mit eigener Stimme. i = Position in der Liste
export function playList(list, i = 0) {
  if (!list?.items?.length) return;
  i = Math.max(0, Math.min(i, list.items.length - 1));
  const it = list.items[i];
  state.only = 0; state.until = null;
  state.cont = false;
  state.pl = { id: list.id, name: list.name, items: list.items.map(x => ({ ...x })), i };
  state.rec = it.r || null;
  load(it.s, 1, it.s !== 1 && it.s !== 9);
}
function listStep(d) {
  const p = state.pl;
  if (!p || !p.items[p.i + d]) return false;
  playList(p, p.i + d);
  return true;
}
export function next() {
  if (!state.s) return;
  // Im Auto und in der Playlist springt „Weiter“ zur nächsten Sure
  if (state.pl) { listStep(1); return; }
  const n = state.basmala ? { s: state.s, v: 1 } : state.v < surah(state.s).verses ? { s: state.s, v: state.v + 1 } : null;
  if (n) load(n.s, n.v, false);
}
export function prev() {
  if (!state.s) return;
  if (state.pl) {
    if (el.currentTime > 3 || state.v > 1 || !listStep(-1)) playList(state.pl, state.pl.i);
    return;
  }
  if (el.currentTime > 3 || state.v <= 1) { el.currentTime = 0; return; }
  load(state.s, state.v - 1, false);
}
export function setRepeat(mode) { state.repeat = mode; emit(); }
export function progress() { return el.duration ? el.currentTime / el.duration : 0; }

el.addEventListener('playing', () => { state.playing = true; state.loading = false; emit(); });
el.addEventListener('pause', () => { state.playing = false; emit(); });
el.addEventListener('waiting', () => { state.loading = true; emit(); });
// Am Ende der Stimme schon weiter, nicht erst nach der Stille am Dateiende
el.addEventListener('timeupdate', () => {
  if (!cut || el.paused || cutTimer) return;
  const left = cut - el.currentTime;
  if (left <= 0) advance();
  else if (left < .4) { const my = tok; cutTimer = setTimeout(() => { cutTimer = 0; if (my === tok && !el.paused) advance(); }, left * 1000); }
});
el.addEventListener('ended', advance);
function advance() {
  if (advanced === tok) return;
  advanced = tok;
  if (state.clip) { state.playing = false; return emit(); }
  if (!state.basmala && state.s) ST.listened(state.s);
  const n = nextOf(state.s, state.v, state.basmala);
  if (state.only) state.only = n ? state.only - 1 : 0;
  if (n) load(n.s, n.v, !!n.b);
  else if (!listStep(1)) { if (!el.ended) el.pause(); state.playing = false; emit(); }
}
el.addEventListener('error', () => {
  if (!el.getAttribute('src')) return;
  Object.assign(state, { playing: false, loading: false, error: navigator.onLine ? 'Audio konnte nicht geladen werden.' : 'Kein Internet – Audio braucht eine Verbindung.' });
  emit();
});

function updateSession() {
  if (!('mediaSession' in navigator) || !state.s) return;
  const su = surah(state.s);
  navigator.mediaSession.metadata = new MediaMetadata({
    title: state.basmala ? `${su.name} · Basmala` : `${su.name} · ${state.v}/${su.verses}`,
    artist: reciterName(),
    album: state.pl ? `HikmAya – ${state.pl.name} (${state.pl.i + 1}/${state.pl.items.length})` : 'HikmAya – Quran',
    artwork: [{ src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' }]
  });
}
if ('mediaSession' in navigator) {
  const ms = navigator.mediaSession;
  const set = (a, fn) => { try { ms.setActionHandler(a, fn); } catch { /* nicht unterstützt */ } };
  set('play', () => el.play());
  set('pause', () => el.pause());
  set('nexttrack', next);
  set('previoustrack', prev);
}
