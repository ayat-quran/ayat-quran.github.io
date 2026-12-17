// Eigene Lautschrift: wandelt den arabischen Tanzil-Text (Uthmani) regelbasiert in lateinische Schrift um.
// Stil: „bismi llāhi r-raḥmāni r-raḥīm“. Am Versende wird pausiert (Endvokal fällt weg).

const CONS = {
  'ب': 'b', 'ت': 't', 'ث': 'th', 'ج': 'j', 'ح': 'ḥ', 'خ': 'kh', 'د': 'd', 'ذ': 'dh', 'ر': 'r', 'ز': 'z',
  'س': 's', 'ش': 'sh', 'ص': 'ṣ', 'ض': 'ḍ', 'ط': 'ṭ', 'ظ': 'ẓ', 'ع': 'ʿ', 'غ': 'gh', 'ف': 'f', 'ق': 'q',
  'ك': 'k', 'ل': 'l', 'م': 'm', 'ن': 'n', 'ه': 'h', 'و': 'w', 'ي': 'y', 'ى': 'y', 'ة': 't',
  'ء': 'ʾ', 'أ': 'ʾ', 'إ': 'ʾ', 'ؤ': 'ʾ', 'ئ': 'ʾ'
};
const SUN = new Set('تثدذرزسشصضطظلن');
const HAMZA = new Set('ءأإؤئ');
// Buchstabennamen für die „getrennten Buchstaben“ am Surenanfang (z. B. الٓمٓ)
const MUQ = { 'ا': 'alif', 'ل': 'lām', 'م': 'mīm', 'ص': 'ṣād', 'ر': 'rā', 'ك': 'kāf', 'ه': 'hā', 'ي': 'yā', 'ع': 'ʿayn', 'ط': 'ṭā', 'س': 'sīn', 'ح': 'ḥā', 'ق': 'qāf', 'ن': 'nūn' };

const FATHA = 'َ', DAMMA = 'ُ', KASRA = 'ِ', AN = 'ً', UN = 'ٌ', IN = 'ٍ';
const SHADDA = 'ّ', SUKUN = 'ْ', HAMZA_ABOVE = 'ٔ', SUP_ALEF = 'ٰ';
const SMALL_WAW = 'ۥ', SMALL_YEH = 'ۦ', SMALL_HIGH_YEH = 'ۧ', SMALL_NOON = 'ۨ';
const SILENT = ['۟', '۠'];
const VOWEL_MARKS = [FATHA, DAMMA, KASRA, AN, UN, IN, SUKUN];
const WASLA = 'ٱ', TATWEEL = 'ـ';

const isLetter = c => (c >= 'ء' && c <= 'ي') || c === WASLA || c === TATWEEL;

// Wort in Einheiten zerlegen: Buchstabe + seine Zeichen
function units(word) {
  const out = [];
  for (const c of word) {
    if (isLetter(c)) out.push({ ch: c, m: new Set() });
    else if (out.length) out[out.length - 1].m.add(c);
  }
  for (const u of out) {
    // Hamza über einem Träger (ـٔ, ىٔ, ؤ) wird als Hamza gesprochen
    if (u.m.has(HAMZA_ABOVE)) { u.ch = 'ء'; u.m.delete(HAMZA_ABOVE); }
  }
  return out;
}
const has = (u, ...ms) => !!u && ms.some(m => u.m.has(m));
const bare = u => !VOWEL_MARKS.some(m => u.m.has(m)) && !u.m.has(SHADDA);

function vowel(u) {
  if (u.m.has(FATHA)) return 'a';
  if (u.m.has(DAMMA)) return 'u';
  if (u.m.has(KASRA)) return 'i';
  if (u.m.has(AN)) return 'an';
  if (u.m.has(UN)) return 'un';
  if (u.m.has(IN)) return 'in';
  return '';
}
function extras(u) {
  let s = '';
  if (u.m.has(SUP_ALEF)) s += 'ā';
  if (u.m.has(SMALL_WAW)) s += 'ū';
  if (u.m.has(SMALL_YEH) || u.m.has(SMALL_HIGH_YEH)) s += 'ī';
  if (u.m.has(SMALL_NOON)) s += 'n';
  return s;
}

// Einheiten ab Position i umschreiben; atStart = Wort steht am Versanfang
function render(us, i, atStart) {
  let s = '';
  for (let k = i; k < us.length; k++) {
    const u = us[k], prev = us[k - 1];
    if (SILENT.some(m => u.m.has(m))) continue;
    if (u.ch === WASLA) {
      const first = k === 0;
      const l = us[k + 1], n = us[k + 2];
      const pre = first && atStart;
      if (l && l.ch === 'ل' && n && n.ch === 'ل' && bare(l) && has(n, SHADDA) && has(n, FATHA) && us[k + 3]?.ch === 'ه') {
        // Allah: ٱللَّه
        s += (pre ? 'a' : '') + 'llā' + render(us, k + 3, false);
        return tidy(s);
      }
      if (l && l.ch === 'ل' && (has(l, SUKUN) || (bare(l) && n && has(n, SHADDA) && SUN.has(n.ch)))) {
        // Artikel al-
        if (has(l, SUKUN)) s += (pre ? 'a' : '') + 'l-' + render(us, k + 2, false);
        else if (n.ch === 'ل') s += (pre ? 'a' : '') + render(us, k + 2, false);
        else s += (pre ? 'a' : '') + CONS[n.ch] + '-' + render([{ ch: n.ch, m: new Set([...n.m].filter(x => x !== SHADDA)) }, ...us.slice(k + 3)], 0, false);
        return tidy(s);
      }
      if (pre) s += (n && has(n, DAMMA)) ? 'u' : 'i';
      continue;
    }
    if (u.ch === TATWEEL) { s += vowel(u) + extras(u); continue; }
    if (u.ch === 'ا') {
      if (!bare(u)) { s += vowel(u) + extras(u); continue; }
      if (prev && has(prev, AN)) continue; // ـًا
      s += 'ā'; continue;
    }
    if ((u.ch === 'و' || u.ch === 'ي' || u.ch === 'ى') && bare(u) && !u.m.has(SMALL_WAW) && !u.m.has(SMALL_YEH)) {
      // Träger ohne eigene Zeichen: langer Vokal oder stumm
      if (u.m.has(SUP_ALEF)) { s += 'ā'; continue; }
      const pv = prev ? vowel(prev) : '';
      if (u.ch === 'و' && pv === 'u') { s += 'ū'; continue; }
      if ((u.ch === 'ي' || u.ch === 'ى') && pv === 'i') { s += 'ī'; continue; }
      if (u.ch === 'ى') { if (pv === 'a') s += 'ā'; continue; }
      if (!prev) { s += CONS[u.ch]; continue; }
    }
    // Artikel nach li- ohne Wasla (لِلطَّآئِفِينَ, لِلْمُتَّقِينَ): liṭ-ṭāʾifīn, lil-muttaqīn
    const nx = us[k + 1];
    if (u.ch === 'ل' && prev?.ch === 'ل' && has(prev, KASRA) && k === 1) {
      if (has(u, SUKUN)) { s += 'l-'; continue; }
      if (bare(u) && nx && has(nx, SHADDA) && SUN.has(nx.ch) && nx.ch !== 'ل') { s += CONS[nx.ch] + '-'; nx.single = true; continue; }
    }
    let c = CONS[u.ch] ?? '';
    if (HAMZA.has(u.ch) && k === i) c = '';
    // Verdopplung am Wortanfang stammt aus der Angleichung an das vorige Wort: nicht doppelt schreiben
    if (has(u, SHADDA) && c && k > 0 && !u.single) c += c;
    let v = vowel(u);
    // lillāh, billāh: ل mit Schadda nach ل vor ه
    if (u.ch === 'ل' && has(u, SHADDA) && v === 'a' && prev?.ch === 'ل' && us[k + 1]?.ch === 'ه') v = 'ā';
    s += c + v + extras(u);
  }
  return tidy(s);
}
const tidy = s => s.replace(/aā/g, 'ā').replace(/uū/g, 'ū').replace(/iī/g, 'ī').replace(/āā/g, 'ā').replace(/ūū/g, 'ū').replace(/īī/g, 'ī').replace(/ū(?=[aiu])/g, 'uw').replace(/ī(?=[aiu])/g, 'iy');

// Pausalform: Endvokal / Nunation am Versende weglassen
function pause(us) {
  let k = us.length - 1;
  while (k > 0 && (SILENT.some(m => us[k].m.has(m)))) k--;
  const u = us[k];
  if (!u) return us;
  if (u.ch === 'ة') { u.ch = 'ه'; u.m = new Set(); return us; }
  if ((u.ch === 'ا' || u.ch === 'ى') && bare(u) && k > 0 && has(us[k - 1], AN)) {
    const p = us[k - 1]; p.m.delete(AN); p.m.add(FATHA);
    return us;
  }
  if (bare(u) && ['ا', 'و', 'ي', 'ى'].includes(u.ch)) return us; // langer Vokal bleibt
  for (const m of [FATHA, DAMMA, KASRA, AN, UN, IN, SMALL_WAW, SMALL_YEH, SMALL_HIGH_YEH]) u.m.delete(m);
  return us;
}

function muqattaat(word) {
  if (VOWEL_MARKS.some(m => word.includes(m))) return null;
  const letters = [...word].filter(isLetter);
  if (!letters.length || !letters.every(c => MUQ[c])) return null;
  return letters.map(c => MUQ[c]).join(' ');
}

export function transliterate(verse) {
  const words = verse.split(/\s+/).filter(w => [...w].some(c => isLetter(c) && c !== TATWEEL));
  return words.map((w, i) => {
    const m = muqattaat(w);
    if (m) return m;
    let us = units(w);
    if (i === words.length - 1) us = pause(us);
    return render(us, 0, i === 0);
  }).join(' ');
}
