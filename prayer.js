// Gebetszeiten (offline berechnet mit adhan-js), Standort und Qibla.
import { Coordinates, CalculationMethod, PrayerTimes, Madhab, Qibla, HighLatitudeRule } from './vendor/adhan.esm.min.js';
import { settings, save } from './quran.js';

export const METHODS = [
  ['MuslimWorldLeague', 'Muslimische Weltliga'],
  ['Turkey', 'Diyanet (Türkei)'],
  ['Egyptian', 'Ägypten'],
  ['UmmAlQura', 'Umm al-Qura (Mekka)'],
  ['Karachi', 'Karachi'],
  ['NorthAmerica', 'ISNA (Nordamerika)'],
  ['Dubai', 'Dubai'],
  ['Qatar', 'Katar'],
  ['Kuwait', 'Kuwait'],
  ['Singapore', 'Singapur'],
  ['Tehran', 'Teheran'],
  ['MoonsightingCommittee', 'Moonsighting Committee']
];

export const HLR = [
  ['auto', 'Automatisch', 'Die App wählt je nach Ort und Jahreszeit die passende Regel.'],
  ['MiddleOfTheNight', 'Mitte der Nacht', 'Fadschr spätestens und Ischa frühestens zur Mitte der Nacht.'],
  ['SeventhOfTheNight', 'Ein Siebtel der Nacht', 'Fadschr und Ischa liegen ein Siebtel der Nacht von Sonnenauf- bzw. -untergang entfernt.'],
  ['TwilightAngle', 'Dämmerungswinkel', 'Der Abstand richtet sich nach dem Winkel der Methode. Ergibt oft frühere Fadschr-Zeiten.']
];

export const PRAYERS = [
  ['fajr', 'Fadschr', 'الفجر'],
  ['sunrise', 'Sonnenaufgang', 'الشروق'],
  ['dhuhr', 'Dhuhr', 'الظهر'],
  ['asr', 'Asr', 'العصر'],
  ['maghrib', 'Maghrib', 'المغرب'],
  ['isha', 'Ischa', 'العشاء']
];

export function times(date = new Date()) {
  if (!settings.loc) return null;
  const c = new Coordinates(settings.loc.lat, settings.loc.lng);
  const p = (CalculationMethod[settings.method] || CalculationMethod.MuslimWorldLeague)();
  p.madhab = settings.madhab === 'Hanafi' ? Madhab.Hanafi : Madhab.Shafi;
  // Regel für hohe Breitengrade (im Sommer in Deutschland wichtig für Fadschr und Ischa)
  const hlr = settings.hlr || 'auto';
  if (hlr !== 'auto' && HighLatitudeRule[hlr]) p.highLatitudeRule = HighLatitudeRule[hlr];
  else if (Math.abs(settings.loc.lat) > 48) p.highLatitudeRule = HighLatitudeRule.recommended(c);
  // Eigene Korrektur in Minuten je Gebet, damit die Zeiten zum Plan der eigenen Moschee passen
  for (const [k] of PRAYERS) p.adjustments[k] = +(settings.adj?.[k] || 0);
  const pt = new PrayerTimes(c, date, p);
  return Object.fromEntries(PRAYERS.map(([k]) => [k, pt[k]]));
}

// Nächstes Gebet (Sonnenaufgang zählt nicht als Gebet), notfalls Fadschr von morgen.
export function nextPrayer(now = new Date()) {
  const t = times(now);
  if (!t) return null;
  for (const [k, de, ar] of PRAYERS) if (k !== 'sunrise' && t[k] > now) return { key: k, de, ar, at: t[k] };
  const tm = new Date(now); tm.setDate(tm.getDate() + 1);
  const t2 = times(tm);
  return { key: 'fajr', de: 'Fadschr', ar: 'الفجر', at: t2.fajr, tomorrow: true };
}

export const qibla = () => settings.loc ? Qibla(new Coordinates(settings.loc.lat, settings.loc.lng)) : null;

export function locate() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error('Standort wird nicht unterstützt.'));
    navigator.geolocation.getCurrentPosition(async pos => {
      const loc = { lat: +pos.coords.latitude.toFixed(4), lng: +pos.coords.longitude.toFixed(4), name: '', ts: Date.now() };
      settings.loc = loc;
      save();
      resolve(loc);
      loc.name = await placeName(loc).catch(() => '');
      if (loc.name) { settings.loc = loc; save(); }
    }, err => reject(new Error(err.code === 1 ? 'Standort nicht erlaubt. In den iPhone-Einstellungen → Datenschutz → Ortungsdienste → Safari-Websites erlauben.' : 'Standort nicht gefunden. Bitte nochmal versuchen.')), { enableHighAccuracy: false, timeout: 15000, maximumAge: 10 * 60 * 1000 });
  });
}

// Ortsname über OpenStreetMap (kostenlos, ohne Konto). Grob gerundet, damit kein genauer Standort rausgeht.
async function placeName({ lat, lng }) {
  const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=10&accept-language=de&lat=${lat.toFixed(2)}&lon=${lng.toFixed(2)}`);
  if (!r.ok) return '';
  const d = await r.json();
  const a = d.address || {};
  return [a.city || a.town || a.village || a.municipality || a.county, a.country].filter(Boolean).join(', ');
}

export function hijri(date = new Date()) {
  try { return new Intl.DateTimeFormat('de-DE-u-ca-islamic-umalqura', { day: 'numeric', month: 'long', year: 'numeric' }).format(date); } catch { return ''; }
}
