// Eigene Statistik für den Rückblick. Alles bleibt auf dem Gerät (localStorage), nichts wird gesendet.
// Pro Tag: r = gelesene Verse (jeder Vers einmal pro Tag), l = angehörte Verse, su = Verse je Sure, dv = Tagesvers angesehen
const KEY = 'ayat.stats';
const data = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })();
data.d ||= {};
let seen = { day: '', set: new Set() };

export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const today = () => {
  const k = dayKey();
  data.d[k] ||= { r: 0, l: 0, su: {} };
  if (seen.day !== k) seen = { day: k, set: new Set(data.seen?.day === k ? data.seen.v : []) };
  return data.d[k];
};

let timer;
function store() {
  clearTimeout(timer);
  timer = setTimeout(() => {
    data.seen = { day: seen.day, v: [...seen.set] };
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* voll */ }
  }, 400);
}

// Vers wurde gelesen (war ein paar Sekunden im Bild)
export function read(s, v) {
  const t = today();
  const id = s * 1000 + v;
  if (seen.set.has(id)) return;
  seen.set.add(id);
  t.r++;
  t.su[s] = (t.su[s] || 0) + 1;
  store();
}

// Vers wurde zu Ende angehört
export function listened(s) {
  const t = today();
  t.l++;
  t.su[s] = (t.su[s] || 0) + 1;
  store();
}

export function dailyVerse() {
  const t = today();
  if (!t.dv) { t.dv = 1; store(); }
}

// Zusammenfassung für alle Tage, auf die filter(date) zutrifft
export function summary(filter) {
  const days = Object.keys(data.d).sort().filter(k => filter(new Date(k + 'T12:00:00')));
  let read = 0, heard = 0, active = 0, best = 0, run = 0, prev = null;
  const su = {};
  for (const k of days) {
    const t = data.d[k];
    if (!(t.r || t.l || t.dv)) continue;
    read += t.r; heard += t.l; active++;
    for (const [s, n] of Object.entries(t.su || {})) su[s] = (su[s] || 0) + n;
    const d = new Date(k + 'T12:00:00');
    run = prev && Math.round((d - prev) / 86400000) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }
  const top = Object.entries(su).sort((a, b) => b[1] - a[1])[0];
  return { read, heard, active, best, top: top ? +top[0] : null };
}
