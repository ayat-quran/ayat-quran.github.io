"""Baut den eigenen Moschee-Datensatz der App (data/mosques/).

Quellen:
  - Moscheen: Overture Maps Places (https://overturemaps.org), Lizenz CDLA Permissive 2.0.
    Es werden nur Einträge übernommen, deren Quellen eine erlaubte Lizenz haben (siehe ALLOWED).
  - Städte für den Ortsnamen: GeoNames cities15000 (https://www.geonames.org), Lizenz CC BY 4.0.

Aufruf:  pip install duckdb   dann   python tools/build-mosques.py [--release 2026-12-16.0]
Läuft monatlich per GitHub Action (.github/workflows/mosques.yml). Kein eigener Server nötig.

Ergebnis in data/mosques/:
  index.json        {"step": 0.5, "date": ..., "release": ..., "tiles": ["<a>_<b>", ...]}
  <a>_<b>.json      Kachel von 0,5° x 0,5° mit a = floor(lat / 0,5), b = floor(lng / 0,5)
                    {"m": [[lat, lng, name, nameAr, adresse, web, telefon], ...], "c": [[lat, lng, stadt, land], ...]}
"""
import argparse, io, json, math, os, re, shutil, ssl, sys, urllib.request, zipfile
import duckdb

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'data', 'mosques')
STEP = 0.5
BUCKET = 'overturemaps-us-west-2'
# Lizenzen der Quellen, die wir übernehmen (alle erlauben kommerzielle Nutzung ohne Share-Alike)
ALLOWED = {'CDLA-Permissive-2.0', 'Apache-2.0', 'CC0-1.0', 'MIT'}
# Einträge, bei denen Overture selbst unsicher ist, ob es den Ort gibt, lassen wir weg
MIN_CONFIDENCE = 0.5

# GeoNames nennt manche Städte englisch; im deutschsprachigen Raum die gewohnten Namen
DE_NAMES = {'Munich': 'München', 'Cologne': 'Köln', 'Nuremberg': 'Nürnberg', 'Hanover': 'Hannover', 'Brunswick': 'Braunschweig',
            'Vienna': 'Wien', 'Zurich': 'Zürich', 'Geneva': 'Genf', 'Lucerne': 'Luzern', 'Mecca': 'Mekka', 'Makkah': 'Mekka', 'Cairo': 'Kairo',
            'Moscow': 'Moskau', 'Rome': 'Rom', 'Brussels': 'Brüssel', 'Copenhagen': 'Kopenhagen', 'Prague': 'Prag',
            'Warsaw': 'Warschau', 'Athens': 'Athen', 'Lisbon': 'Lissabon', 'Belgrade': 'Belgrad', 'Bucharest': 'Bukarest'}


def ctx():
    c = ssl.create_default_context()
    ca = os.environ.get('CA_FILE')  # nur lokal nötig, wenn ein Virenscanner HTTPS prüft
    if ca:
        c.load_verify_locations(ca)
    return c


def latest_release():
    url = f'https://{BUCKET}.s3.amazonaws.com/?list-type=2&prefix=release/&delimiter=/'
    xml = urllib.request.urlopen(url, context=ctx(), timeout=60).read().decode()
    rel = sorted(re.findall(r'<Prefix>release/([^<]+)/</Prefix>', xml))
    if not rel:
        sys.exit('Kein Overture-Release gefunden')
    return rel[-1]


def key(lat, lng):
    return f'{math.floor(lat / STEP)}_{math.floor(lng / STEP)}'


def mosques(release):
    con = duckdb.connect()
    con.execute("INSTALL httpfs; LOAD httpfs; SET s3_region='us-west-2';")
    if os.environ.get('CA_FILE'):
        con.execute(f"SET ca_cert_file='{os.environ['CA_FILE']}'")
    src = f"read_parquet('s3://{BUCKET}/release/{release}/theme=places/type=place/*')"
    rows = con.execute(f"""
        SELECT (bbox.ymin + bbox.ymax) / 2 AS lat, (bbox.xmin + bbox.xmax) / 2 AS lng,
               coalesce(names.common['de'], names."primary") AS name,
               names.common['ar'] AS ar,
               addresses[1].freeform AS street, addresses[1].postcode AS pc, addresses[1].locality AS city,
               websites[1] AS web, phones[1] AS phone,
               list_transform(sources, lambda s: coalesce(s.license, '?')) AS lic, confidence AS conf
        FROM {src}
        WHERE basic_category = 'muslim_place_of_worship'
          AND coalesce(operating_status, 'open') <> 'permanently_closed'
    """).fetchall()
    out, dropped, low = [], {}, 0
    for r in rows:
        bad = [l for l in r[9] if l not in ALLOWED]
        if bad:
            for l in set(bad):
                dropped[l] = dropped.get(l, 0) + 1
            continue
        if (r[10] or 0) < MIN_CONFIDENCE:
            low += 1
            continue
        out.append(r[:9])
    print(f'{len(rows)} Einträge bei Overture, {low} unsicher (confidence < {MIN_CONFIDENCE}), wegen Lizenz verworfen: {dropped or "keine"}', flush=True)
    return out


def dedupe(rows, max_m=300):
    """Gleiche Moschee aus mehreren Quellen: gleicher Name (ohne Groß/Klein) und weniger als max_m Meter auseinander.
    Behalten wird der Eintrag mit den meisten Angaben."""
    rows = sorted(rows, key=lambda r: -sum(1 for x in r[2:] if x))
    kept = []
    for r in rows:
        nm = (r[2] if len(r) > 2 else '').casefold()
        if nm and any((k[2] if len(k) > 2 else '').casefold() == nm and dist_m(r, k) < max_m for k in kept):
            continue
        kept.append(r)
    return kept


def dist_m(a, b):
    dlat = math.radians(b[0] - a[0])
    dlng = math.radians(b[1] - a[1]) * math.cos(math.radians((a[0] + b[0]) / 2))
    return 6371000 * math.hypot(dlat, dlng)


def clean(s):
    return re.sub(r'\s+', ' ', s or '').strip()


def cities():
    url = 'https://download.geonames.org/export/dump/cities15000.zip'
    data = urllib.request.urlopen(url, context=ctx(), timeout=120).read()
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        txt = z.read('cities15000.txt').decode('utf-8')
    for line in txt.split('\n'):
        f = line.split('\t')
        if len(f) < 9:
            continue
        # Stadtteile (PPLX) und verlassene/historische Orte weglassen, sonst heißt es "Mitte" statt "Berlin"
        if f[7] in ('PPLX', 'PPLH', 'PPLQ', 'PPLW'):
            continue
        try:
            lat, lng = float(f[4]), float(f[5])
        except ValueError:
            continue
        yield lat, lng, DE_NAMES.get(f[1], f[1]), f[8]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--release', help='Overture-Release, z. B. 2026-12-16.0 (Standard: neuester)')
    args = ap.parse_args()
    release = args.release or latest_release()
    print('Overture-Release', release, flush=True)

    tiles = {}
    tile = lambda k: tiles.setdefault(k, {'m': [], 'c': []})
    seen, n, dup = set(), 0, 0
    for lat, lng, name, ar, street, pc, city, web, phone in mosques(release):
        if lat is None or lng is None:
            continue
        name, ar = clean(name), clean(ar)
        if ar == name:
            ar = ''
        dk = (round(lat * 2000), round(lng * 2000), name)  # doppelte Einträge an fast gleicher Stelle
        if dk in seen:
            dup += 1
            continue
        seen.add(dk)
        addr = ', '.join(x for x in [clean(street), ' '.join(x for x in [clean(pc), clean(city)] if x)] if x)
        web = clean(web) if re.match(r'^https?://', clean(web), re.I) else ''
        row = [round(lat, 5), round(lng, 5), name, ar, addr, web, clean(phone)]
        while len(row) > 2 and row[-1] == '':
            row.pop()
        tile(key(lat, lng))['m'].append(row)
        n += 1

    nc = 0
    for lat, lng, name, cc in cities():
        tile(key(lat, lng))['c'].append([round(lat, 3), round(lng, 3), name, cc])
        nc += 1

    before = sum(len(t['m']) for t in tiles.values())
    for t in tiles.values():
        t['m'] = dedupe(t['m'])
    print(f"{before - sum(len(t['m']) for t in tiles.values())} weitere Doppelte (gleicher Name, < 300 m) zusammengefasst")
    n = sum(len(t['m']) for t in tiles.values())

    shutil.rmtree(OUT, ignore_errors=True)
    os.makedirs(OUT)
    keys = sorted(tiles)
    total, biggest = 0, ('', 0)
    for k in keys:
        t = {x: v for x, v in tiles[k].items() if v}
        s = json.dumps(t, ensure_ascii=False, separators=(',', ':'))
        with open(os.path.join(OUT, k + '.json'), 'w', encoding='utf-8', newline='\n') as f:
            f.write(s)
        total += len(s.encode())
        if len(s) > biggest[1]:
            biggest = (k, len(s))
    with open(os.path.join(OUT, 'index.json'), 'w', encoding='utf-8', newline='\n') as f:
        json.dump({'step': STEP, 'date': release[:10], 'release': release, 'tiles': keys}, f, separators=(',', ':'))
    with open(os.path.join(OUT, 'LICENSE.txt'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(f"""Moschee-Daten: Overture Maps Foundation, Release {release}, https://overturemaps.org
Lizenz: Community Data License Agreement – Permissive, Version 2.0 (CDLA-Permissive-2.0), https://cdla.dev/permissive-2-0/
Übernommen wurden nur Einträge, deren Quellen unter {', '.join(sorted(ALLOWED))} stehen.

Städte: GeoNames (https://www.geonames.org), Creative Commons Attribution 4.0, https://creativecommons.org/licenses/by/4.0/

Erzeugt mit tools/build-mosques.py.
""")
    print(f'{n} Moscheen ({dup} doppelt entfernt), {nc} Städte, {len(keys)} Kacheln, '
          f'{total / 1e6:.1f} MB, größte Kachel {biggest[0]} {biggest[1] / 1e3:.0f} KB')


if __name__ == '__main__':
    main()
