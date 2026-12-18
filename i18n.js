// Sprache der Oberfläche. Im Code stehen die deutschen Texte; tx() schlägt sie in der gewählten Sprache nach.
// Englisch ist Standard. Fehlt eine Übersetzung, erscheint der deutsche Text (und eine Warnung in der Konsole).
import { settings, save, uiLang } from './quran.js';
import EN from './lang-en.js';
import TR from './lang-tr.js';

export const LANGS = [['en', 'English'], ['de', 'Deutsch'], ['tr', 'Türkçe']];
const DICT = { en: EN, tr: TR };
const LOCALE = { en: 'en-GB', de: 'de-DE', tr: 'tr-TR' };
// Passende Quran-Übersetzung, solange man selbst keine gewählt hat
const EDITION = { en: 'english_saheeh', de: 'german_bubenheim', tr: 'turkish_rwwad' };

export const lang = uiLang;
export const locale = () => LOCALE[lang()];

const missing = new Set();
export function tx(de, vars) {
  const L = lang();
  let s = de;
  if (L !== 'de') {
    s = DICT[L][de];
    if (s === undefined) { s = de; if (!missing.has(de)) { missing.add(de); console.warn(`[i18n:${L}] fehlt:`, de); } }
  }
  return vars ? s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m)) : s;
}

// Einzahl/Mehrzahl: tx-Schlüssel für 1 und für mehr
export const plural = (n, one, many, vars = {}) => tx(n === 1 ? one : many, { n, ...vars });

export const fmtTime = d => d.toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' });
export const fmtNum = n => n.toLocaleString(locale());

// Beim ersten Start und beim Wechsel: Übersetzung des Quran an die Sprache anpassen, wenn nicht selbst gewählt
export function syncEdition() {
  // Wer vor dem Sprachwechsel schon eine andere Übersetzung als den alten Standard hatte, hat sie selbst gewählt
  if (settings.editionPicked === undefined) settings.editionPicked = !!settings.edition && settings.edition !== 'german_bubenheim';
  if (!settings.editionPicked) settings.edition = EDITION[lang()];
}

export function setLang(L) {
  settings.uiLang = L;
  syncEdition();
  save();
  document.documentElement.lang = L;
}

export function init() {
  syncEdition();
  save();
  document.documentElement.lang = lang();
}
