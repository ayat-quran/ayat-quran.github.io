// Quran-Daten: Surenliste, Sprachen, Texte (mit Offline-Speicher) und Einstellungen.
const CDN = 'https://cdn.jsdelivr.net/gh/fawazahmed0/quran-api@1/editions/';
export const ARABIC = 'ara-quranuthmanihaf';
export const TRANSLIT = 'ara-quran-lad4';
const TEXT_CACHE = 'ayat-text-v1';

export const DE_NAMES = ['Die Eröffnung', 'Die Kuh', 'Die Sippe Imrans', 'Die Frauen', 'Der Tisch', 'Das Vieh', 'Die Höhen', 'Die Beute', 'Die Reue', 'Yunus', 'Hud', 'Yusuf', 'Der Donner', 'Ibrahim', 'Al-Hidschr', 'Die Biene', 'Die Nachtreise', 'Die Höhle', 'Maryam', 'Ta-Ha', 'Die Propheten', 'Die Pilgerfahrt', 'Die Gläubigen', 'Das Licht', 'Die Unterscheidung', 'Die Dichter', 'Die Ameisen', 'Die Geschichte', 'Die Spinne', 'Die Römer', 'Luqman', 'Die Niederwerfung', 'Die Gruppierungen', 'Saba', 'Der Erschaffer', 'Ya-Sin', 'Die sich Reihenden', 'Sad', 'Die Scharen', 'Der Vergebende', 'Ausführlich dargelegt', 'Die Beratung', 'Der Goldprunk', 'Der Rauch', 'Die Kniende', 'Die Sanddünen', 'Muhammad', 'Der Sieg', 'Die Gemächer', 'Qaf', 'Die Aufwirbelnden', 'Der Berg', 'Der Stern', 'Der Mond', 'Der Allerbarmer', 'Das eintreffende Ereignis', 'Das Eisen', 'Der Streit', 'Die Versammlung', 'Die Geprüfte', 'Die Reihe', 'Der Freitag', 'Die Heuchler', 'Die gegenseitige Übervorteilung', 'Die Scheidung', 'Das Verbot', 'Die Herrschaft', 'Das Schreibrohr', 'Die fällige Stunde', 'Die Aufstiegswege', 'Noah', 'Die Dschinn', 'Der Eingehüllte', 'Der Zugedeckte', 'Die Auferstehung', 'Der Mensch', 'Die Entsandten', 'Die Nachricht', 'Die Entreißenden', 'Er runzelte die Stirn', 'Das Umwickeln', 'Das Zerbrechen', 'Die das Maß Kürzenden', 'Das Zerreißen', 'Die Türme', 'Der Nachtstern', 'Der Höchste', 'Die Bedeckende', 'Die Morgendämmerung', 'Die Ortschaft', 'Die Sonne', 'Die Nacht', 'Der Vormittag', 'Das Weiten', 'Die Feige', 'Das Anhängsel', 'Die Bestimmung', 'Der klare Beweis', 'Das Beben', 'Die Rennenden', 'Das Verhängnis', 'Die Vermehrung', 'Das Zeitalter', 'Der Stichler', 'Der Elefant', 'Quraisch', 'Die Hilfeleistung', 'Die Fülle', 'Die Ungläubigen', 'Die Hilfe', 'Die Palmfasern', 'Die Aufrichtigkeit', 'Das Frühlicht', 'Die Menschen'];

export const RECITERS = [
  ['Alafasy_128kbps', 'Mishary Alafasy'],
  ['Abdul_Basit_Murattal_192kbps', 'Abdul Basit (Murattal)'],
  ['Abdul_Basit_Mujawwad_128kbps', 'Abdul Basit (Mujawwad)'],
  ['Husary_128kbps', 'Mahmoud Al-Husary'],
  ['Minshawy_Murattal_128kbps', 'Al-Minshawi'],
  ['Abdurrahmaan_As-Sudais_192kbps', 'Abdurrahman As-Sudais'],
  ['Saood_ash-Shuraym_128kbps', "Sa'ud Ash-Shuraim"],
  ['MaherAlMuaiqly128kbps', 'Maher Al-Muaiqly'],
  ['Yasser_Ad-Dussary_128kbps', 'Yasser Ad-Dossary'],
  ['Ghamadi_40kbps', "Sa'd Al-Ghamdi"],
  ['Hudhaify_128kbps', 'Ali Al-Hudhaify'],
  ['Abu_Bakr_Ash-Shaatree_128kbps', 'Abu Bakr Ash-Shatri'],
  ['Nasser_Alqatami_128kbps', 'Nasser Al-Qatami'],
  ['Hani_Rifai_192kbps', 'Hani Ar-Rifai'],
  ['Muhammad_Ayyoub_128kbps', 'Muhammad Ayyub'],
  ['Muhammad_Jibreel_128kbps', 'Muhammad Jibreel']
];

// ---------- Einstellungen ----------
const DEFAULTS = {
  edition: 'deu-frankbubenheima', showTranslit: true, showTrans: true, arSize: 30,
  reciter: 'Alafasy_128kbps', last: null, bookmarks: [], method: 'MuslimWorldLeague', madhab: 'Shafi',
  loc: null, listMode: 'surah'
};
export const settings = Object.assign({}, DEFAULTS, safeJSON(localStorage.getItem('ayat.settings')));
export function save() {
  try { localStorage.setItem('ayat.settings', JSON.stringify(settings)); } catch { /* voll */ }
}
function safeJSON(s) { try { return JSON.parse(s) || {}; } catch { return {}; } }

// ---------- Metadaten ----------
let meta = null;
let langs = null;
export async function loadMeta() {
  if (!meta) {
    const [m, l] = await Promise.all([fetch('data/surahs.json').then(r => r.json()), fetch('data/languages.json').then(r => r.json())]);
    meta = m;
    langs = l;
  }
  return meta;
}
export const surah = n => {
  const s = meta.s[n - 1];
  return { n, name: s[0], ar: s[1], en: s[2], verses: s[3], place: s[4] === 'M' ? 'Mekka' : 'Medina', page: s[5], juz: s[6], de: DE_NAMES[n - 1] };
};
export const surahs = () => meta.s.map((_, i) => surah(i + 1));
export const juzStarts = () => meta.juz;
export const languages = () => langs;
export function editionInfo(id) {
  for (const l of langs) for (const e of l.e) if (e.id === id) return { ...e, lang: l.l, code: l.c };
  return null;
}
const dn = (() => { try { return new Intl.DisplayNames(['de'], { type: 'language' }); } catch { return null; } })();
const dnSelf = {};
export function langName(l) {
  let de = null;
  try { de = dn?.of(l.c); } catch { /* unbekannt */ }
  if (!de || de === l.c) de = l.l;
  let self = null;
  try { self = (dnSelf[l.c] ||= new Intl.DisplayNames([l.c], { type: 'language' })).of(l.c); } catch { /* unbekannt */ }
  return { de, self: self && self !== l.c && self.toLowerCase() !== de.toLowerCase() ? self : '' };
}

// ---------- Texte ----------
const mem = new Map();
async function getJSON(url) {
  let cache = null;
  try { cache = await caches.open(TEXT_CACHE); } catch { /* kein Cache */ }
  const hit = cache && await cache.match(url);
  if (hit) return hit.json();
  const res = await fetch(url);
  if (!res.ok) throw new Error('HTTP ' + res.status);
  if (cache) await cache.put(url, res.clone()).catch(() => {});
  return res.json();
}
export async function chapter(edition, n) {
  const key = edition + '/' + n;
  if (!mem.has(key)) {
    const p = getJSON(`${CDN}${edition}/${n}.min.json`).then(d => d.chapter.map(v => v.text));
    mem.set(key, p);
    p.catch(() => mem.delete(key));
  }
  return mem.get(key);
}
export async function isCached(edition, n) {
  try { const c = await caches.open(TEXT_CACHE); return !!(await c.match(`${CDN}${edition}/${n}.min.json`)); } catch { return false; }
}
// Alle 114 Suren einer Ausgabe offline speichern.
export async function downloadAll(editions, onProgress) {
  const jobs = [];
  for (const e of editions) for (let n = 1; n <= 114; n++) jobs.push([e, n]);
  const total = jobs.length;
  let done = 0;
  const worker = async () => {
    while (jobs.length) {
      const [e, n] = jobs.shift();
      await chapter(e, n);
      onProgress?.(++done, total);
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
}

// ---------- Hilfen ----------
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
export const arNum = n => String(n).replace(/\d/g, d => AR_DIGITS[d]);
export function parseRef(q) {
  const m = q.trim().match(/^(\d{1,3})\s*[:.,\s]\s*(\d{1,3})$/);
  if (!m) return null;
  const s = Number(m[1]), v = Number(m[2]);
  if (s < 1 || s > 114) return null;
  if (v < 1 || v > surah(s).verses) return null;
  return { s, v };
}
export const audioUrl = (reciter, s, v) => `https://everyayah.com/data/${reciter}/${String(s).padStart(3, '0')}${String(v).padStart(3, '0')}.mp3`;
