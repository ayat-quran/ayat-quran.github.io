// Baut data/languages.json neu aus der offiziellen QuranEnc-Liste (Versionen bleiben so aktuell).
// Aufruf im Ordner der App:  node tools/update-languages.mjs
import { writeFileSync } from 'fs';

// Bevorzugte Übersetzung je Sprache (steht dann oben und ist Standard)
const PREFER = {
  de: 'german_bubenheim', en: 'english_saheeh', tr: 'turkish_shahin', fr: 'french_montada', bs: 'bosnian_mihanovich',
  sq: 'albanian_nahi', es: 'spanish_garcia', id: 'indonesian_affairs', ur: 'urdu_junagarhi'
};

const res = await fetch('https://quranenc.com/api/v1/translations/list');
if (!res.ok) throw new Error('QuranEnc: HTTP ' + res.status);
const { translations } = await res.json();
const en = new Intl.DisplayNames(['en'], { type: 'language' });
const byLang = new Map();
for (const t of translations) {
  const c = t.language_iso_code;
  let name = '';
  try { name = en.of(c); } catch { /* unbekannt */ }
  if (!name || name === c) name = t.title.match(/\(([^)]+)\)/)?.[1] || t.title.split(' Translation')[0].trim();
  const author = t.title.includes(' - ') ? t.title.split(' - ').slice(1).join(' - ').trim() : t.title;
  if (!byLang.has(c)) byLang.set(c, { l: name, c, e: [] });
  byLang.get(c).e.push({ id: t.key, a: author, d: t.direction, v: t.version });
}
const out = [...byLang.values()].sort((a, b) => a.l.localeCompare(b.l));
for (const l of out) l.e.sort((a, b) => (b.id === PREFER[l.c]) - (a.id === PREFER[l.c]) || a.a.localeCompare(b.a));
writeFileSync(new URL('../data/languages.json', import.meta.url), JSON.stringify(out));
console.log(out.length, 'Sprachen,', translations.length, 'Übersetzungen');
