// Tagesvers und Vers-Karten zum Teilen (z. B. WhatsApp- oder Instagram-Status).
// Die Karte wird hier auf dem Gerät gezeichnet: arabischer Text von Tanzil (CC BY 3.0, unverändert),
// Lautschrift von HikmAya, Gestaltung angelehnt an das App-Icon (Verlauf und Umriss des Bogens), selbst gezeichnet.
// Keine fremden Bilder, kein Tracking im Link. Die Übersetzung (QuranEnc) steht unverändert auf dem Bild,
// mit Übersetzer, Quelle und Version in der Fußzeile, wie es die Nutzungsbedingungen von QuranEnc verlangen.
import { tx, isRtl, shareEdition } from './i18n.js';
import * as Q from './quran.js';

// Kurze Verse (höchstens 16 Wörter), damit sie gut auf eine Karte passen
export const DAILY = ['1:5', '2:45', '2:152', '2:153', '2:201', '3:8', '3:31', '3:139', '3:200', '6:162', '7:23', '7:56', '8:46', '9:51', '13:28', '14:7',
  '16:128', '17:80', '18:10', '20:25', '20:26', '23:118', '25:74', '28:24', '29:69', '33:41', '40:60', '42:19', '47:7', '50:16', '51:56', '55:13',
  '67:2', '71:10', '87:14', '93:3', '93:5', '94:5', '94:6', '94:8', '97:3', '99:7', '112:1', '112:4', '2:156', '3:92', '3:134', '4:28', '10:62',
  '15:99', '20:46', '49:10', '59:22', '89:27', '89:28', '96:1', '108:1'];

// Jeden Tag ein anderer Vers, für alle Nutzer gleich (Tage seit 1.1.2026, Ortszeit)
export function dailyRef(date = new Date()) {
  const day = Math.floor((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - Date.UTC(2026, 0, 1)) / 86400000);
  const [s, v] = DAILY[((day % DAILY.length) + DAILY.length) % DAILY.length].split(':').map(Number);
  return { s, v };
}

// Gestaltung angelehnt an das App-Icon: Hintergrund im Verlauf, darauf der Umriss des Bogens.
// Die Farbe bestimmt den Hintergrund; ar = Farbe des Punkts in der Auswahl.
export const THEMES = [
  { id: 'gold', name: 'Gold', bg: ['#f0ac4b', '#c8741f'], ink: '#2a1a03', ar: '#0f1729' },
  { id: 'white', name: 'Weiß', bg: ['#ffffff', '#ece6d8'], ink: '#161a24', ar: '#0f1729' },
  { id: 'black', name: 'Schwarz', bg: ['#26262a', '#000000'], ink: '#f6c27a', ar: '#f0ac4b', outline: true },
  { id: 'silver', name: 'Silber', bg: ['#f2f4f7', '#a4aab5'], ink: '#1b1f27', ar: '#0f1729' }
];
export const ARCH = '#0f1729', GOLD = '#f0ac4b', LIGHT = '#f3e6cf';

export const W = 1080, H = 1920; // Format für Status und Story
export const LATIN = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

// Bogen wie im Icon (Pfad "M156 420V260c0-64 56-100 100-146 44 46 100 82 100 146v160z", hochskaliert)
export const A = { l: 110, r: 970, bottom: 1600, side: 640, top: 210 };
// Farben für Schrift und Rand: dunkel auf hellen Hintergründen, Gold auf Schwarz
export function palette(th) {
  return th.id === 'black'
    ? { line: GOLD, accent: GOLD, title: '#ffffff', text: LIGHT, soft: LIGHT, dark: true }
    : { line: ARCH, accent: ARCH, title: ARCH, text: th.ink, soft: th.ink, dark: false };
}
// Nur der Rand des Bogens; innen bleibt der Hintergrund sichtbar
export function frame(ctx, th) {
  arch(ctx);
  ctx.lineWidth = 12;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = palette(th).line;
  ctx.stroke();
}

export function arch(ctx) {
  const hw = (A.r - A.l) / 2, mid = A.l + hw, ch = A.side - A.top;
  const sx = hw / 100, sy = ch / 146;
  ctx.beginPath();
  ctx.moveTo(A.l, A.bottom);
  ctx.lineTo(A.l, A.side);
  ctx.bezierCurveTo(A.l, A.side - 64 * sy, A.l + 56 * sx, A.side - 100 * sy, mid, A.top);
  ctx.bezierCurveTo(mid + 44 * sx, A.top + 46 * sy, A.r, A.top + 82 * sy, A.r, A.side);
  ctx.lineTo(A.r, A.bottom);
  ctx.closePath();
}

// Text in Zeilen aufteilen, die höchstens maxW breit sind
function lines(ctx, text, maxW) {
  // nur an normalen Leerzeichen trennen; ein geschütztes Leerzeichen hält die Versnummer am letzten Wort
  const words = text.split(/ +/).filter(Boolean), out = [];
  let cur = '';
  for (const w of words) {
    const t = cur ? cur + ' ' + w : w;
    if (ctx.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t;
  }
  if (cur) out.push(cur);
  return out;
}

// Vers-Karte (bei to > v mehrere Verse zusammen); gibt das Canvas zurück
export async function draw(s, v, themeId = 'gold', to = v) {
  // Übersetzung in der Sprache der App (auf Arabisch reicht der Originaltext)
  const ed = isRtl() ? null : shareEdition(Q.editionInfo);
  const info = ed ? Q.editionInfo(ed) : null;
  const [ar, tl, trs] = await Promise.all([Q.chapter(Q.ARABIC, s), Q.chapter(Q.TRANSLIT, s), info ? Q.chapter(ed, s).catch(() => null) : null]);
  // nur die Fußnoten-Verweise wie [2011] fallen weg (die Fußnoten selbst stehen nicht auf dem Bild); der Text bleibt wortgleich
  const vs = Array.from({ length: to - v + 1 }, (_, i) => v + i), su = Q.surah(s);
  return drawItem({
    ar: vs.map(n => `${ar[n - 1]}\u00a0﴿${Q.arNum(n)}﴾`).join(' '),
    la: vs.map(n => tl[n - 1]).join(' '),
    tr: trs ? vs.map(n => trs[n - 1]).join(' ').replace(/\[\d+\]/g, '').replace(/ {2,}/g, ' ').trim() : '',
    trRtl: info?.d === 'rtl',
    ref: `${su.name} · ${s}:${v}${to > v ? '–' + to : ''}`, refAr: su.ar, tanzil: true, keepLa: false,
    // Quellenangabe der Übersetzung (Pflicht bei QuranEnc: Übersetzer, Quelle, Version)
    credit: info ? tx('Übersetzung: {a} · QuranEnc.com, Version {v}', { a: info.a, v: info.v }) : ''
  }, themeId);
}

// Zeichnet eine Karte aus fertigem Text: Vers, Dua, Name Allahs oder Hadith.
// title = Überschrift, big = Schriftgröße des Arabischen, ref = Quelle, tanzil = Quellenangabe für Quran-Text nötig
export async function drawItem({ title = '', ar, la = '', tr = '', trRtl = false, ref, refAr = '', big = 88, tanzil = false, credit = '', keepLa = true }, themeId = 'gold') {
  const th = THEMES.find(t => t.id === themeId) || THEMES[0];
  await Promise.all([document.fonts.load('80px "Amiri Quran"', ar), document.fonts.load('80px "Amiri Quran"', refAr || ar)]).catch(() => {});
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  // Hintergrund: diagonaler Verlauf wie im Icon
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, th.bg[0]); g.addColorStop(1, th.bg[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  frame(ctx, th);
  const C = palette(th);

  // Platz im Bogen: vom Beginn der Rundung bis kurz vor die Unterkante
  const maxW = A.r - A.l - 130;
  const top = A.side - 120, room = A.bottom - 100 - top;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Lautschrift nur auf Nicht-Arabisch und nur, solange genug Platz bleibt
  let useLa = !!la && !isRtl();
  let trSize = 40;
  let size = big, arLines, arLH, laLines = [], laLH = 58, trLines = [], trLH, titLines = [], refLines = [], block;
  const layout = () => {
    ctx.direction = isRtl() ? 'rtl' : 'ltr';
    ctx.font = `700 46px ${LATIN}`;
    titLines = title ? lines(ctx, title, maxW - 20) : [];
    ctx.direction = 'ltr';
    ctx.font = `600 38px ${LATIN}`;
    refLines = lines(ctx, ref, maxW);
    ctx.font = `italic 38px ${LATIN}`;
    laLines = useLa ? lines(ctx, la, maxW - 20) : [];
    ctx.direction = trRtl ? 'rtl' : 'ltr';
    ctx.font = `500 ${trSize}px ${LATIN}`;
    trLines = tr ? lines(ctx, tr, maxW - 10) : [];
    trLH = Math.round(trSize * 1.4);
    ctx.direction = 'rtl';
    ctx.font = `${size}px "Amiri Quran"`;
    arLines = lines(ctx, ar, maxW);
    arLH = size * 1.95;
    const gap = 70;
    block = arLines.length * arLH + (trLines.length ? gap + trLines.length * trLH : 0) + (laLines.length ? (trLines.length ? 30 : gap) + laLines.length * laLH : 0) + 60 + 110 - (refAr ? 0 : 66)
      + (refLines.length - 1) * 50 + (titLines.length ? titLines.length * 60 + 30 : 0);
  };
  for (;;) {
    layout();
    if ((arLines.length <= 6 || size <= 56) && block <= room) break;
    // Duas und Namen: Lautschrift möglichst behalten, zuerst die Schrift etwas verkleinern
    if (useLa && keepLa && (size > 62 || trSize > 34)) { if (size > 62) size -= 2; else trSize -= 2; continue; }
    if (keepLa && useLa) { useLa = false; size = Math.min(big, 88); trSize = 40; continue; }
    // zu lang: erst die Lautschrift weglassen, dann Arabisch und Übersetzung kleiner
    if (useLa && (tr || size <= 60)) { useLa = false; continue; }
    if (size > 44) { size -= 2; continue; }
    if (tr && trSize > 26) { trSize -= 2; continue; }
    if (size > 30) { size -= 2; continue; }
    // sehr lange Verse (z. B. 2:282): nur Arabisch, damit nichts abgeschnitten oder gekürzt wird
    if (tr) { tr = ''; size = 60; continue; }
    break;
  }
  let y = top + Math.max(0, (room - block) / 2 + 60 * Math.min(1, (room - block) / 400));

  if (titLines.length) {
    ctx.direction = isRtl() ? 'rtl' : 'ltr';
    ctx.font = `700 46px ${LATIN}`;
    ctx.fillStyle = C.title;
    for (const l of titLines) { ctx.fillText(l, W / 2, y + 30); y += 60; }
    y += 30;
  }

  ctx.direction = 'rtl';
  ctx.font = `${size}px "Amiri Quran"`;
  ctx.fillStyle = C.accent;
  for (const l of arLines) { ctx.fillText(l, W / 2, y + arLH / 2); y += arLH; }

  if (trLines.length || laLines.length) {
    y += 35;
    ctx.fillStyle = C.accent;
    ctx.globalAlpha = 0.6;
    ctx.fillRect(W / 2 - 60, y - 2, 120, 3);
    ctx.globalAlpha = 1;
    y += 35;
  }

  // Übersetzung, bei Versen Wort für Wort wie bei QuranEnc
  ctx.direction = trRtl ? 'rtl' : 'ltr';
  ctx.font = `500 ${trSize}px ${LATIN}`;
  ctx.fillStyle = C.text;
  for (const l of trLines) { ctx.fillText(l, W / 2, y + trLH / 2); y += trLH; }

  if (laLines.length && trLines.length) y += 30;
  ctx.direction = 'ltr';
  ctx.font = `italic 38px ${LATIN}`;
  ctx.fillStyle = C.soft;
  ctx.globalAlpha = trLines.length ? 0.7 : 1;
  for (const l of laLines) { ctx.fillText(l, W / 2, y + laLH / 2); y += laLH; }
  ctx.globalAlpha = 1;

  // Stelle im Quran oder Quelle
  y += 60;
  ctx.direction = 'ltr';
  ctx.font = `600 38px ${LATIN}`;
  ctx.fillStyle = C.title;
  refLines.forEach((l, i) => ctx.fillText(l, W / 2, y + i * 50));
  y += (refLines.length - 1) * 50;
  if (refAr) {
    ctx.direction = 'rtl';
    ctx.font = `46px "Amiri Quran"`;
    ctx.fillStyle = C.accent;
    ctx.fillText(refAr, W / 2, y + 66);
  }

  // Fußzeile unter dem Bogen: App und Herkunft des Textes (Tanzil verlangt die Quellenangabe)
  ctx.direction = 'ltr';
  ctx.fillStyle = th.ink;
  ctx.font = `700 42px ${LATIN}`;
  ctx.fillText('HikmAya', W / 2, A.bottom + 95);
  ctx.globalAlpha = 0.75;
  ctx.font = `30px ${LATIN}`;
  ctx.fillText('ayat-quran.github.io', W / 2, A.bottom + 145);
  ctx.font = `24px ${LATIN}`;
  ctx.direction = isRtl() ? 'rtl' : 'ltr';
  if (tanzil) ctx.fillText(tx('Arabischer Text: tanzil.net'), W / 2, A.bottom + 190);
  if (trLines.length && credit) {
    ctx.font = `22px ${LATIN}`;
    const cl = lines(ctx, credit, W - 160);
    cl.forEach((l, i) => ctx.fillText(l, W / 2, A.bottom + 228 + i * 30));
  }
  ctx.direction = 'ltr';
  ctx.globalAlpha = 1;
  c.fit = { size, trSize, la: laLines.length > 0, tr: trLines.length > 0, block, room };
  return c;
}

// Teilen als Bild; wo das nicht geht, wird das Bild heruntergeladen
export async function share(canvas, s, v) {
  const blob = await new Promise(r => canvas.toBlob(r, 'image/jpeg', 0.92));
  const file = new File([blob], `ayat-${s}-${v}.jpg`, { type: 'image/jpeg' });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return 'shared'; } catch (e) { return e?.name === 'AbortError' ? 'aborted' : 'failed'; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  return 'downloaded';
}
