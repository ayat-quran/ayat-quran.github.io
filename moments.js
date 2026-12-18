// "Vers für deinen Moment": eigene Auswahl bekannter Verse zu Gefühlen und Lebenslagen.
// Nur Stellenangaben; Arabisch, Lautschrift und Übersetzung kommen aus denselben Quellen wie im Leser.
// Format: 's:v' oder 's:v-w' (mehrere Verse am Stück)
export const MOODS = [
  { id: 'sad', label: 'Ich bin traurig', icon: '🌧️', intro: 'Traurigkeit gehört zum Leben. Diese Verse erinnern daran, dass Allah nah ist und schwere Zeiten vergehen.',
    refs: ['94:5-6', '9:40', '12:86', '93:3', '3:139', '2:286'] },
  { id: 'fear', label: 'Ich habe Angst', icon: '🫧', intro: 'Wenn dir etwas Sorgen macht: Verse über Vertrauen und Schutz.',
    refs: ['3:173', '65:3', '9:51', '13:28', '20:46', '2:153'] },
  { id: 'exam', label: 'Prüfungsstress', icon: '📚', intro: 'Vor der Klausur, der Prüfung oder dem Bewerbungsgespräch.',
    refs: ['20:25-28', '20:114', '94:5-6', '65:3', '2:45', '94:7-8'] },
  { id: 'alone', label: 'Ich fühle mich allein', icon: '🌙', intro: 'Du bist nie ganz allein.',
    refs: ['2:186', '50:16', '57:4', '58:7', '20:46', '9:40'] },
  { id: 'guilt', label: 'Ich habe einen Fehler gemacht', icon: '🤍', intro: 'Für Reue ist es nie zu spät. Verse über Vergebung.',
    refs: ['39:53', '3:135', '4:110', '25:70', '11:114', '66:8'] },
  { id: 'angry', label: 'Ich bin wütend', icon: '🔥', intro: 'Durchatmen. Verse über Geduld und Vergeben.',
    refs: ['3:134', '41:34', '7:199', '42:37', '16:126'] },
  { id: 'thanks', label: 'Ich bin dankbar', icon: '✨', intro: 'Alhamdulillah. Verse über Dankbarkeit.',
    refs: ['14:7', '55:13', '2:152', '16:18', '31:12', '93:11'] },
  { id: 'motivation', label: 'Ich brauche Motivation', icon: '⛰️', intro: 'Wenn du etwas ändern oder dranbleiben willst.',
    refs: ['13:11', '29:69', '53:39', '39:10', '3:200', '94:6'] }
];

export const mood = id => MOODS.find(m => m.id === id);

// '20:25-28' -> { s: 20, from: 25, to: 28 }
export function parseRef(r) {
  const [s, vv] = r.split(':');
  const [a, b] = vv.split('-').map(Number);
  return { s: +s, from: a, to: b || a };
}
