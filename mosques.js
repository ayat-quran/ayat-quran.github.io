// Moscheen in der Nähe aus OpenStreetMap (Overpass), weltweit, kostenlos, ohne Konto.
// Mehrere freie Overpass-Server gleichzeitig fragen, die erste gültige Antwort gewinnt.
const SERVERS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];

export function distance(a, b) {
  const R = 6371000, rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// Datensparsam: An die Server geht nur ein auf ca. 200 m gerundeter Standort (Raster 0,002°).
// Entfernungen zu den Moscheen rechnet die App danach auf dem Gerät mit dem genauen Standort.
const coarse = loc => ({ lat: +(Math.round(loc.lat / 0.002) * 0.002).toFixed(3), lng: +(Math.round(loc.lng / 0.002) * 0.002).toFixed(3) });

async function query(exact, radius) {
  const loc = coarse(exact);
  const q = `[out:json][timeout:8];(nwr["amenity"="place_of_worship"]["religion"="muslim"](around:${radius},${loc.lat},${loc.lng}););out center 80;`;
  const ctrls = SERVERS.map(() => new AbortController());
  const timer = setTimeout(() => ctrls.forEach(c => c.abort()), 9000);
  try {
    return await Promise.any(SERVERS.map(async (url, i) => {
      const r = await fetch(`${url}?data=${encodeURIComponent(q)}`, { signal: ctrls[i].signal });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const d = await r.json();
      if (!Array.isArray(d.elements)) throw new Error('Antwort ungültig');
      ctrls.forEach((c, j) => j !== i && c.abort());
      return d.elements;
    }));
  } finally { clearTimeout(timer); }
}

// Ersatz, wenn alle Overpass-Server ausfallen: Nominatim-Suche nach typischen Namen im Umkreis von ca. 15 km.
async function nominatim(exact) {
  const loc = coarse(exact);
  const d = 0.14, k = 1 / Math.max(0.2, Math.cos(loc.lat * Math.PI / 180));
  const vb = `${loc.lng - d * k},${loc.lat + d},${loc.lng + d * k},${loc.lat - d}`;
  const seen = new Map();
  for (const term of ['mosque', 'moschee', 'masjid', 'cami', 'مسجد']) {
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(term)}&viewbox=${vb}&bounded=1&limit=40&addressdetails=1&extratags=1`);
      if (r.ok) for (const x of await r.json()) {
        if (x.category !== 'amenity' || x.type !== 'place_of_worship') continue;
        if (x.extratags?.religion && x.extratags.religion !== 'muslim') continue;
        const a = x.address || {};
        seen.set(x.osm_type + x.osm_id, { type: 'node', id: x.osm_id, lat: +x.lat, lon: +x.lon, tags: { name: x.name, 'addr:street': a.road, 'addr:housenumber': a.house_number, 'addr:postcode': a.postcode, 'addr:city': a.city || a.town || a.village, ...(x.extratags || {}) } });
      }
    } catch { /* nächster Begriff */ }
    await new Promise(res => setTimeout(res, 1100)); // Nutzungsregel: höchstens 1 Anfrage pro Sekunde
  }
  if (!seen.size) throw new Error('nichts gefunden');
  return [...seen.values()];
}

// Sucht erst im Umkreis von 3 km und erweitert bis 50 km, bis genug gefunden sind.
export async function nearby(loc) {
  let els = [], radius = 0;
  for (const r of [3000, 10000, 25000, 50000]) {
    try { els = await query(loc, r); } catch (e) {
      if (radius) break;
      els = await nominatim(loc);
      radius = 15000;
      break;
    }
    radius = r;
    if (els.length >= 6) break;
  }
  const list = els.map(e => {
    const p = e.type === 'node' ? { lat: e.lat, lng: e.lon } : { lat: e.center?.lat, lng: e.center?.lon };
    const t = e.tags || {};
    const street = [t['addr:street'], t['addr:housenumber']].filter(Boolean).join(' ');
    const city = [t['addr:postcode'], t['addr:city']].filter(Boolean).join(' ');
    return {
      id: e.type + e.id,
      ...p,
      name: t['name:de'] || t.name || t['name:en'] || 'Moschee',
      nameAr: t['name:ar'] && t['name:ar'] !== t.name ? t['name:ar'] : '',
      addr: [street, city].filter(Boolean).join(', '),
      web: t.website || t['contact:website'] || '',
      phone: t.phone || t['contact:phone'] || '',
      dist: 0
    };
  }).filter(m => Number.isFinite(m.lat));
  for (const m of list) m.dist = distance(loc, m);
  list.sort((a, b) => a.dist - b.dist);
  return { list, radius };
}

export const fmtDist = m => m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toLocaleString('de-DE', { maximumFractionDigits: m < 10000 ? 1 : 0 })} km`;
export const appleMaps = m => `https://maps.apple.com/?daddr=${m.lat},${m.lng}&q=${encodeURIComponent(m.name)}`;
export const googleMaps = m => `https://www.google.com/maps/dir/?api=1&destination=${m.lat},${m.lng}`;
