// Rückblick wie "Wrapped": "Mein Ramadan" und "Mein Jahr" als Bild zum Teilen.
// Grundlage sind nur die Zahlen auf dem Gerät (stats.js, Fastentracker, Lernpfad).
import * as Q from './quran.js';
import * as ST from './stats.js';
import * as RM from './ramadan.js';
import * as PT from './path.js';
import { tx, fmtNum, isRtl } from './i18n.js';
import { THEMES, W, H, LATIN, A, frame, palette } from './card.js';

const { settings } = Q;
const n = fmtNum;

// Welcher Ramadan ist gemeint? Der laufende, sonst der gerade vergangene (im Monat Schawwal danach)
export function ramadanYear() {
  const r = RM.info();
  if (r?.active) return r.year;
  const p = RM.hijriParts(RM.now());
  return p && p.m === 10 ? p.y : null;
}

const surasLearned = () => PT.UNITS.filter(u => Array.from({ length: Q.surah(u.s).verses }, (_, i) => settings.path?.[`${u.s}:${i + 1}`]).every(Boolean)).length;

// Zahlen sammeln; nur Werte über 0 kommen auf die Karte
export function build(kind) {
  let title, label, sum, extra = [];
  if (kind === 'ramadan') {
    const y = ramadanYear() || RM.info()?.year;
    sum = ST.summary(d => { const p = RM.hijriParts(d); return p && p.m === 9 && p.y === y; });
    const fast = (settings.fast?.[y] || []).filter(Boolean).length;
    const juz = (settings.juz?.[y] || []).filter(Boolean).length;
    extra = [[fast, fast === 1 ? tx('Tag gefastet') : tx('Tage gefastet')], [juz, tx('Juz gelesen')]];
    label = tx('MEIN RAMADAN');
    title = `${y} AH`;
  } else {
    const y = RM.now().getFullYear();
    sum = ST.summary(d => d.getFullYear() === y);
    const sl = surasLearned();
    extra = [[sl, sl === 1 ? tx('Sure gelernt') : tx('Suren gelernt')]];
    label = tx('MEIN JAHR MIT HIKMAYA');
    title = String(y);
  }
  const all = [
    ...extra.slice(0, kind === 'ramadan' ? 2 : 0),
    [sum.read, sum.read === 1 ? tx('Vers gelesen') : tx('Verse gelesen')],
    [sum.heard, sum.heard === 1 ? tx('Vers gehört') : tx('Verse gehört')],
    [sum.active, sum.active === 1 ? tx('Tag dabei') : tx('Tage dabei')],
    [sum.best, tx('Tage am Stück'), 'streak'],
    ...extra.slice(kind === 'ramadan' ? 2 : 0)
  ].filter(([v]) => v > 0).slice(0, 6);
  // eine Serie von 1 Tag ist keine Serie
  const stats = all.filter(([v, , k]) => !(k === 'streak' && v < 2));
  return { kind, label, title, stats, top: sum.top };
}

export async function draw(data, themeId = 'gold') {
  const th = THEMES.find(t => t.id === themeId) || THEMES[0];
  const top = data.top ? Q.surah(data.top) : null;
  await document.fonts.load('60px "Amiri Quran"', top?.ar || 'ا').catch(() => {});
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, th.bg[0]); g.addColorStop(1, th.bg[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  frame(ctx, th);
  const C = palette(th), dark = C.dark;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = C.accent;
  ctx.font = `700 34px ${LATIN}`;
  // Arabische Schrift darf keinen Buchstabenabstand bekommen, sonst reißen die Verbindungen
  const uiDir = isRtl() ? 'rtl' : 'ltr';
  ctx.direction = uiDir;
  if ('letterSpacing' in ctx && !isRtl()) ctx.letterSpacing = '8px';
  ctx.fillText(data.label, W / 2, 480);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  ctx.fillStyle = C.title;
  ctx.font = `800 104px ${LATIN}`;
  ctx.fillText(data.title, W / 2, 580);

  // Zahlen in zwei Spalten
  const cols = data.stats.length === 1 ? 1 : 2;
  const rows = Math.ceil(data.stats.length / cols);
  // senkrecht mittig zwischen Titel (bis ~650) und Sure (ab ~1330)
  const rowH = 210, blockH = (rows - 1) * rowH + 110;
  const y0 = 650 + (1330 - 650 - blockH) / 2 + 30;
  data.stats.forEach(([v, l], i) => {
    const col = i % cols, row = Math.floor(i / cols);
    const lastAlone = cols === 2 && i === data.stats.length - 1 && data.stats.length % 2 === 1;
    const x = cols === 1 || lastAlone ? W / 2 : (col === 0 ? W / 2 - 205 : W / 2 + 205);
    const y = y0 + row * rowH;
    ctx.fillStyle = C.accent;
    ctx.font = `800 96px ${LATIN}`;
    ctx.fillText(n(v), x, y);
    ctx.fillStyle = C.text;
    ctx.font = `500 34px ${LATIN}`;
    ctx.direction = uiDir;
    ctx.fillText(l, x, y + 72);
  });

  if (top) {
    const y = 1360;
    ctx.fillStyle = C.soft;
    ctx.globalAlpha = dark ? 1 : 0.7;
    ctx.font = `500 30px ${LATIN}`;
    ctx.direction = uiDir;
    ctx.fillText(tx('Meine meistgelesene Sure'), W / 2, y);
    ctx.direction = 'ltr';
    ctx.globalAlpha = 1;
    ctx.fillStyle = C.title;
    ctx.font = `700 46px ${LATIN}`;
    ctx.fillText(top.name, W / 2, y + 58);
    ctx.direction = 'rtl';
    ctx.fillStyle = C.accent;
    ctx.font = '52px "Amiri Quran"';
    ctx.fillText(top.ar, W / 2, y + 120);
    ctx.direction = 'ltr';
  }

  ctx.fillStyle = th.ink;
  ctx.font = `700 42px ${LATIN}`;
  ctx.fillText('HikmAya', W / 2, A.bottom + 95);
  ctx.globalAlpha = 0.75;
  ctx.font = `30px ${LATIN}`;
  ctx.fillText('ayat-quran.github.io', W / 2, A.bottom + 145);
  ctx.globalAlpha = 1;
  return c;
}
