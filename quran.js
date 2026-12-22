// Quran-Daten: Surenliste, Sprachen, Texte (mit Offline-Speicher) und Einstellungen.
// Quellen (alle für die Nutzung in Apps freigegeben):
// - Arabischer Text: Tanzil Project, Uthmani 1.1, CC BY 3.0, unverändert in data/quran-uthmani.txt
// - Lautschrift: in der App selbst aus dem Tanzil-Text berechnet (translit.js)
// - Übersetzungen: QuranEnc.com (Schnittstelle), unverändert mit Versionsnummer
import { transliterate } from './translit.js';

export const ARABIC = 'ar';
export const TRANSLIT = 'tl';
const TANZIL = 'data/quran-uthmani.txt';
const QURANENC = 'https://quranenc.com/api/v1/translation/sura/';
const TEXT_CACHE = 'ayat-text-v2';
// Alte Kennungen (bis Version 3) auf Sprachen abbilden
const OLD_LANG = { deu: 'de', eng: 'en', tur: 'tr', fra: 'fr', bos: 'bs', sqi: 'sq', spa: 'es', ind: 'id', urd: 'ur', ben: 'bn', fas: 'fa', hin: 'hi', jpn: 'ja', zho: 'zh', por: 'pt', nld: 'nl', swe: 'sv', ron: 'ro', aze: 'az', hau: 'ha', som: 'so', swa: 'sw', tam: 'ta', tel: 'te', mal: 'ml', kan: 'kn', guj: 'gu', pan: 'pa', pus: 'ps', kur: 'ku', uzb: 'uz', tgk: 'tg', kir: 'ky', tha: 'th', vie: 'vi', yor: 'yo', amh: 'am', orm: 'om', sin: 'si', mkd: 'mk', hrv: 'hr', srp: 'sr', lit: 'lt', kat: 'ka', khm: 'km', uig: 'ug', tgl: 'tl' };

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
  edition: 'german_bubenheim', showTranslit: true, showTrans: true, arSize: 30,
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
    // Übersetzung aus älterer Version auf eine QuranEnc-Übersetzung derselben Sprache umstellen
    if (!editionInfo(settings.edition)) {
      const code = OLD_LANG[String(settings.edition).split('-')[0]] || (navigator.language || 'de').slice(0, 2);
      settings.edition = (langs.find(x => x.c === code) || langs.find(x => x.c === 'de')).e[0].id;
      save();
    }
  }
  return meta;
}
// Sprache der Oberfläche: Englisch ist Standard, Deutsch und Türkisch wählbar
export const uiLang = () => ['de', 'tr', 'ar'].includes(settings.uiLang) ? settings.uiLang : 'en';
const PLACE = { en: ['Mecca', 'Medina'], de: ['Mekka', 'Medina'], tr: ['Mekke', 'Medine'], ar: ['مكية', 'مدنية'] };
// de = Bedeutung des Namens in der Sprache der Oberfläche (Deutsch eigene Liste, sonst Englisch aus Tanzil)
export const surah = n => {
  const s = meta.s[n - 1], L = uiLang();
  return { n, name: s[0], ar: s[1], en: s[2], verses: s[3], place: PLACE[L][s[4] === 'M' ? 0 : 1], page: s[5], juz: s[6], de: L === 'de' ? DE_NAMES[n - 1] : L === 'ar' ? s[1] : s[2], deName: DE_NAMES[n - 1] };
};
export const surahs = () => meta.s.map((_, i) => surah(i + 1));
export const juzStarts = () => meta.juz;
export const languages = () => langs;
export function editionInfo(id) {
  for (const l of langs) for (const e of l.e) if (e.id === id) return { ...e, lang: l.l, code: l.c };
  return null;
}
const dnUi = {};
const dnSelf = {};
// Name der Sprache in der Sprache der Oberfläche (Feld heißt aus historischen Gründen "de")
export function langName(l) {
  let de = null;
  try { de = (dnUi[uiLang()] ||= new Intl.DisplayNames([uiLang()], { type: 'language' })).of(l.c); } catch { /* unbekannt */ }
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
// Tanzil-Datei einmal laden: quran[s] = Verse der Sure s
let quranP = null;
function quran() {
  if (!quranP) {
    quranP = fetch(TANZIL).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); }).then(t => {
      const q = Array.from({ length: 115 }, () => []);
      for (const line of t.split('\n')) {
        const m = line.match(/^(\d+)\|(\d+)\|(.+)$/);
        if (m) q[+m[1]][+m[2] - 1] = m[3].trim();
      }
      return q;
    });
    quranP.catch(() => { quranP = null; });
  }
  return quranP;
}
// Tanzil schreibt die Basmala vor Vers 1 (außer Sure 1 und 9). Die App zeigt sie als eigene Zeile.
const withoutBasmala = (n, verses) => (n === 1 || n === 9) ? verses : verses.map((v, i) => i ? v : v.split(' ').slice(4).join(' '));
const transUrl = (edition, n) => `${QURANENC}${edition}/${n}?v=${editionInfo(edition)?.v || ''}`;
function translation(edition, n) {
  const key = edition + '/' + n;
  if (!mem.has(key)) {
    const p = getJSON(transUrl(edition, n)).then(d => {
      const text = [], notes = [];
      for (const a of d.result) { text[+a.aya - 1] = a.translation; notes[+a.aya - 1] = a.footnotes || ''; }
      return { text, notes };
    });
    mem.set(key, p);
    p.catch(() => mem.delete(key));
  }
  return mem.get(key);
}
// Vers-Text genau wie bei Tanzil (mit Basmala vor Vers 1), z. B. für die Tajwīd-Stellen
export async function arabicRaw(n) { return (await quran())[n]; }
export async function chapter(edition, n) {
  if (edition === ARABIC) return withoutBasmala(n, (await quran())[n]);
  if (edition === TRANSLIT) {
    const key = 'tl/' + n;
    if (!mem.has(key)) mem.set(key, chapter(ARABIC, n).then(v => v.map(transliterate)));
    return mem.get(key);
  }
  return (await translation(edition, n)).text;
}
// Fußnoten der Übersetzung (QuranEnc liefert sie mit; sie dürfen nicht weggelassen werden)
export async function notes(edition, n) {
  if (edition === ARABIC || edition === TRANSLIT) return [];
  return (await translation(edition, n)).notes;
}
export async function isCached(edition, n) {
  if (edition === ARABIC || edition === TRANSLIT) return true;
  try { const c = await caches.open(TEXT_CACHE); return !!(await c.match(transUrl(edition, n))); } catch { return false; }
}
// Alle 114 Suren einer Übersetzung offline speichern (Arabisch und Lautschrift sind schon in der App).
export async function downloadAll(editions, onProgress) {
  await quran();
  const jobs = [];
  for (const e of editions) if (e !== ARABIC && e !== TRANSLIT) for (let n = 1; n <= 114; n++) jobs.push([e, n]);
  const total = jobs.length || 1;
  let done = 0;
  const worker = async () => {
    while (jobs.length) {
      const [e, n] = jobs.shift();
      await translation(e, n);
      onProgress?.(++done, total);
    }
  };
  await Promise.all(Array.from({ length: 4 }, worker));
  onProgress?.(total, total);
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
