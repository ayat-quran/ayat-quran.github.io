// Tagesvers und Vers-Karten zum Teilen (z. B. WhatsApp- oder Instagram-Status).
// Die Karte wird hier auf dem Gerät gezeichnet: arabischer Text von Tanzil (CC BY 3.0, unverändert),
// Lautschrift von Ayat, Hintergrund wie in der App (Farbverlauf und Ringe), selbst gezeichnet.
// Keine fremden Bilder, keine Übersetzung auf dem Bild (Lizenz), kein Tracking im Link.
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

// Farben der Karte; der Hintergrund ist derselbe wie oben auf der Startseite der App (Verlauf + Ringe)
export const THEMES = [
  { id: 'black', name: 'Schwarz', bg: ['#000000', '#1f1f22'], ink: '#ffffff', ar: '#f6c27a', ring: 'rgba(240,172,75,' },
  { id: 'white', name: 'Weiß', bg: ['#f6f3ec', '#ffffff'], ink: '#161a24', ar: '#8a5508', ring: 'rgba(200,132,31,' },
  { id: 'gold', name: 'Gold', bg: ['#a8701c', '#f3cd78'], ink: '#2a1a03', ar: '#3b2405', ring: 'rgba(255,248,225,' },
  { id: 'silver', name: 'Silber', bg: ['#9da3ae', '#eef0f3'], ink: '#1b1f27', ar: '#262b36', ring: 'rgba(255,255,255,' }
];

const W = 1080, H = 1920; // Format für Status und Story
const LATIN = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

// Ringe wie auf der Startseite der App: oben rechts groß, unten links klein
function rings(ctx, ring, cx, cy, r) {
  ctx.save();
  ctx.lineWidth = 3;
  ctx.strokeStyle = ring + '.35)';
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = r * 0.29;
  ctx.strokeStyle = ring + '.07)';
  ctx.beginPath(); ctx.arc(cx, cy, r + r * 0.145, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = r * 0.33;
  ctx.strokeStyle = ring + '.04)';
  ctx.beginPath(); ctx.arc(cx, cy, r + r * 0.47, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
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

// Zeichnet die Karte und gibt das Canvas zurück
export async function draw(s, v, themeId = 'black') {
  const th = THEMES.find(t => t.id === themeId) || THEMES[0];
  const [ar, tl] = await Promise.all([Q.chapter(Q.ARABIC, s), Q.chapter(Q.TRANSLIT, s)]);
  const su = Q.surah(s);
  await Promise.all([document.fonts.load('80px "Amiri Quran"', ar[v - 1]), document.fonts.load('80px "Amiri Quran"', su.ar)]).catch(() => {});
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  // wie .hero in style.css: radial-gradient(120% 140% at 100% 0%, hell 0%, dunkel 60%)
  const g = ctx.createRadialGradient(W, 0, 0, W, 0, Math.hypot(W, H) * 0.95);
  g.addColorStop(0, th.bg[1]); g.addColorStop(0.6, th.bg[0]); g.addColorStop(1, th.bg[0]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  rings(ctx, th.ring, W - 60, 60, 300);
  rings(ctx, th.ring, 40, H - 40, 170);

  // Arabischer Vers: Schrift so groß wie möglich, höchstens 6 Zeilen
  ctx.textAlign = 'center';
  ctx.direction = 'rtl';
  let size = 92, arLines;
  do {
    ctx.font = `${size}px "Amiri Quran"`;
    arLines = lines(ctx, `${ar[v - 1]}\u00a0﴿${Q.arNum(v)}﴾`, W - 160);
    size -= 4;
  } while (arLines.length > 6 && size > 48);
  size += 4;
  const arLH = size * 1.95;

  ctx.direction = 'ltr';
  ctx.font = `italic 44px ${LATIN}`;
  const laLines = lines(ctx, tl[v - 1], W - 200);
  const laLH = 62;

  const block = arLines.length * arLH + 70 + laLines.length * laLH;
  let y = (H - block) / 2 - 40;

  ctx.direction = 'rtl';
  ctx.font = `${size}px "Amiri Quran"`;
  ctx.fillStyle = th.ar;
  ctx.textBaseline = 'middle';
  for (const l of arLines) { ctx.fillText(l, W / 2, y + arLH / 2); y += arLH; }

  // feine Trennlinie
  y += 35;
  ctx.fillStyle = th.ar;
  ctx.globalAlpha = 0.5;
  ctx.fillRect(W / 2 - 60, y - 2, 120, 3);
  ctx.globalAlpha = 1;
  y += 35;

  ctx.direction = 'ltr';
  ctx.font = `italic 44px ${LATIN}`;
  ctx.fillStyle = th.ink;
  ctx.globalAlpha = 0.9;
  for (const l of laLines) { ctx.fillText(l, W / 2, y + laLH / 2); y += laLH; }
  ctx.globalAlpha = 1;

  // Quelle des Verses
  y += 60;
  ctx.font = `600 40px ${LATIN}`;
  ctx.fillStyle = th.ink;
  ctx.fillText(`${su.name} · ${s}:${v}`, W / 2, y);
  ctx.direction = 'rtl';
  ctx.font = `48px "Amiri Quran"`;
  ctx.fillStyle = th.ar;
  ctx.fillText(su.ar, W / 2, y + 70);

  // Fußzeile: App und Herkunft des Textes (Tanzil verlangt die Quellenangabe)
  ctx.direction = 'ltr';
  ctx.fillStyle = th.ink;
  ctx.globalAlpha = 0.85;
  ctx.font = `700 40px ${LATIN}`;
  ctx.fillText('Ayat', W / 2, H - 170);
  ctx.globalAlpha = 0.6;
  ctx.font = `30px ${LATIN}`;
  ctx.fillText('ayat-quran.github.io', W / 2, H - 120);
  ctx.font = `24px ${LATIN}`;
  ctx.fillText('Arabischer Text: tanzil.net', W / 2, H - 76);
  ctx.globalAlpha = 1;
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
