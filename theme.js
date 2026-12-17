// Darstellung: heller oder dunkler Modus und Akzentfarbe.
// Alles läuft auf dem Gerät. Die Farben selbst stehen in style.css ([data-mode], [data-accent]).
import { settings, save } from './quran.js';
import * as P from './prayer.js';

export const MODES = [
  ['system', 'Wie das iPhone', 'Folgt der Einstellung des Geräts'],
  ['light', 'Hell', 'Immer hell'],
  ['dark', 'Dunkel', 'Immer dunkel'],
  ['prayer', 'Nach Gebetszeit', 'Dunkel von Maghrib bis Fadschr'],
  ['time', 'Nach Uhrzeit', 'Dunkel in einem festen Zeitraum']
];

// Fertige Akzentfarben; swatch = Farbe des Punkts in der Auswahl
export const ACCENTS = [
  ['gold', 'Gold', '#e0993a'],
  ['green', 'Grün', '#2f9e6e'],
  ['blue', 'Blau', '#3b82c4'],
  ['rose', 'Rosé', '#c8607a'],
  ['silver', 'Silber', '#9aa1ad']
];

const media = matchMedia('(prefers-color-scheme: dark)');
const toMin = s => { const [h, m] = String(s || '0:0').split(':').map(Number); return h * 60 + (m || 0); };

// Gilt "Nach Gebetszeit", aber es gibt keinen Standort, dann gelten die festen Uhrzeiten.
export const usesFallback = () => (settings.themeMode === 'prayer' && !settings.loc);

export function isDark(now = new Date()) {
  const mode = settings.themeMode || 'system';
  if (mode === 'light') return false;
  if (mode === 'dark') return true;
  if (mode === 'prayer' && settings.loc) {
    const t = P.times(now);
    if (t) return now >= t.maghrib || now < t.fajr;
  }
  if (mode === 'time' || mode === 'prayer') {
    const from = toMin(settings.darkFrom || '21:00'), to = toMin(settings.darkTo || '06:00');
    const n = now.getHours() * 60 + now.getMinutes();
    return from <= to ? n >= from && n < to : n >= from || n < to;
  }
  return media.matches;
}

export function apply() {
  const dark = isDark();
  const accent = ACCENTS.some(a => a[0] === settings.accent) ? settings.accent : 'gold';
  const root = document.documentElement;
  root.dataset.mode = dark ? 'dark' : 'light';
  root.dataset.accent = accent;
  root.style.colorScheme = dark ? 'dark' : 'light';
  const meta = document.getElementById('theme-color');
  if (meta) meta.content = dark ? '#0b1120' : '#f6f3ec';
  // für das kleine Skript in index.html, damit beim Start nichts aufblitzt
  try { localStorage.setItem('ayat.look', JSON.stringify({ dark, accent })); } catch { /* voll */ }
}

export function set(key, value) {
  settings[key] = value;
  save();
  apply();
}

// Zeitgesteuerte Modi jede Minute und beim Zurückkehren in die App prüfen
export function start() {
  apply();
  media.addEventListener?.('change', apply);
  setInterval(apply, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) apply(); });
}
