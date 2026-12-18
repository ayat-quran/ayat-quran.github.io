// Moscheen in der Nähe, weltweit, aus dem eigenen Datensatz der App (data/mosques/).
// Kein fremder Server: Die App lädt nur die Kacheln (0,5° × 0,5°, rund 50 km) um den Standort von der eigenen Adresse.
// Der genaue Standort verlässt das Gerät nicht. Entfernungen werden hier auf dem Gerät berechnet.
// Erzeugt werden die Kacheln mit tools/build-mosques.py (monatlich per GitHub Action).
import { tx, locale } from './i18n.js';
import { uiLang } from './quran.js';
const BASE = 'data/mosques/';

export function distance(a, b) {
  const R = 6371000, rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

let indexP = null;
const tileP = new Map();
function index() {
  return indexP ||= fetch(BASE + 'index.json').then(r => {
    if (!r.ok) throw new Error('Index fehlt');
    return r.json();
  }).then(d => ({ step: d.step, date: d.date, has: new Set(d.tiles) })).catch(e => { indexP = null; throw e; });
}
function tile(k) {
  if (!tileP.has(k)) tileP.set(k, fetch(BASE + k + '.json').then(r => r.ok ? r.json() : {}).catch(e => { tileP.delete(k); throw e; }));
  return tileP.get(k);
}

// Alle vorhandenen Kacheln, die einen Kreis mit radius Metern um loc berühren
async function tilesAround(loc, radius) {
  const ix = await index();
  const s = ix.step, n = Math.round(360 / s);
  const dLat = radius / 111320, dLng = Math.min(180, radius / (111320 * Math.max(0.05, Math.cos(loc.lat * Math.PI / 180))));
  const keys = new Set();
  for (let a = Math.floor((loc.lat - dLat) / s); a <= Math.floor((loc.lat + dLat) / s); a++) {
    for (let b = Math.floor((loc.lng - dLng) / s); b <= Math.floor((loc.lng + dLng) / s); b++) {
      const bb = ((b + n / 2) % n + n) % n - n / 2; // über die Datumsgrenze hinweg
      const k = `${a}_${bb}`;
      if (ix.has.has(k)) keys.add(k);
    }
  }
  return Promise.all([...keys].map(tile));
}

const toMosque = r => ({ lat: r[0], lng: r[1], name: r[2] || tx('Moschee'), nameAr: r[3] || '', addr: r[4] || '', web: r[5] || '', phone: r[6] || '', dist: 0 });

// Sucht im Umkreis von 10 km und erweitert bis 50 km, bis genug gefunden sind.
// Ist im Umkreis von 50 km nichts, werden die nächsten Moscheen bis 300 km gezeigt.
export async function nearby(loc) {
  let near = [], radius = 0;
  for (radius of [10000, 25000, 50000, 300000]) {
    const ts = await tilesAround(loc, radius);
    const list = ts.flatMap(t => (t.m || []).map(toMosque));
    for (const m of list) m.dist = distance(loc, m);
    near = list.filter(m => m.dist <= radius).sort((a, b) => a.dist - b.dist);
    if (near.length >= 6 || (radius >= 50000 && near.length)) break;
  }
  return { list: near.slice(0, 60), radius };
}

const regionName = c => { try { return new Intl.DisplayNames([uiLang()], { type: 'region' }).of(c) || c; } catch { return c; } };

// Ortsname aus der Städteliste (GeoNames, Städte ab 15 000 Einwohnern): nächste Stadt im Umkreis von 60 km
export async function placeName(loc) {
  const ts = await tilesAround(loc, 60000);
  let best = null, bd = Infinity;
  for (const t of ts) for (const c of t.c || []) {
    const d = distance(loc, { lat: c[0], lng: c[1] });
    if (d < bd) { bd = d; best = c; }
  }
  return best && bd <= 60000 ? `${best[2]}, ${regionName(best[3])}` : '';
}

export const dataDate = async () => (await index()).date;
export const fmtDist = m => m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toLocaleString(locale(), { maximumFractionDigits: m < 10000 ? 1 : 0 })} km`;
export const appleMaps = m => `https://maps.apple.com/?daddr=${m.lat},${m.lng}&q=${encodeURIComponent(m.name)}`;
export const googleMaps = m => `https://www.google.com/maps/dir/?api=1&destination=${m.lat},${m.lng}`;
