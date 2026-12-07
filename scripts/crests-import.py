#!/usr/bin/env python3
"""KI-Vereinswappen einbauen (Lieferung von Pascal, 12/2026).

Aufruf:  python3 -I scripts/crests-import.py <vereine.csv> <umbenennung-alt-neu.csv> [<ordner mit <land>/<slug>.png> ...]

- wandelt jede gelieferte PNG (1024²) in WebP 512 nach images/crests/ai/<land>/<slug>.webp
  (bestehende werden überschrieben; ohne Ordner wird nur die Zuordnung neu geschrieben),
- schreibt die Zuordnung src/data/aiCrests.ts aus allen Dateien in images/crests/ai/ und vereine.csv:
  feste Vereins-IDs direkt, sonst über den Namen (Slug wie in bilder/wappen/quelle/dump-clubs.ts),
  bei gleichem Namen in mehreren Ländern über die Primärfarbe.
Zuordnung über Land + Name, weil `w_<Zahl>`-IDs nicht stabil sind.
"""
import csv, os, re, sys, unicodedata, json
from multiprocessing import Pool
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'images', 'crests', 'ai')
TS = os.path.join(ROOT, 'src', 'data', 'aiCrests.ts')

csv_path, ren_path, *dirs = sys.argv[1:]
rows = list(csv.DictReader(open(csv_path, encoding='utf-8'), delimiter=';'))
byfile = {r['datei']: r for r in rows}
ren = {r['alt']: r['neu'] for r in csv.DictReader(open(ren_path, encoding='utf-8'), delimiter=';')}

def convert(job):
    src, dst = job
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    im = Image.open(src).convert('RGBA').resize((512, 512), Image.LANCZOS)
    im.save(dst, 'WEBP', quality=84, method=4)

jobs, unknown = [], []
for d in dirs:
    for cc in sorted(os.listdir(d)):
        if not os.path.isdir(os.path.join(d, cc)):
            continue
        for f in sorted(os.listdir(os.path.join(d, cc))):
            if not f.lower().endswith('.png'):
                continue
            key = f'{cc}/{f}'
            if key not in byfile and ren.get(key) in byfile:
                key = ren[key]
            if key not in byfile:
                unknown.append(f'{cc}/{f}')
                continue
            jobs.append((os.path.join(d, cc, f), os.path.join(OUT, key[:-4] + '.webp')))
if jobs:
    with Pool() as pool:
        pool.map(convert, jobs, chunksize=8)
converted = len(jobs)

have = set()
for cc in sorted(os.listdir(OUT)) if os.path.isdir(OUT) else []:
    for f in os.listdir(os.path.join(OUT, cc)):
        if f.endswith('.webp'):
            have.add(f'{cc}/{f[:-5]}')

def slug(s):
    s = unicodedata.normalize('NFD', s)
    s = re.sub('[̀-ͯ]', '', s).replace('ß', 'ss').lower()
    return re.sub('[^a-z0-9]+', '-', s).strip('-')

ids, names = {}, {}
all_names = {}
for r in rows:
    key = r['datei'][:-4]
    all_names.setdefault(slug(r['name']), set()).add(key)
    if key not in have:
        continue
    for i in filter(None, r['ids'].split(',')):
        ids[i] = key
    names.setdefault(slug(r['name']), []).append((key, r['primaer'].upper()))
# alte Namen (vor den Vereinsnamen in Landessprache) ebenfalls finden
old_names = {}
for r in csv.DictReader(open(ren_path, encoding='utf-8'), delimiter=';'):
    k = r['neu'][:-4]
    if k in have:
        old_names.setdefault(slug(r['alter_name']), []).append((k, byfile.get(r['neu'], {}).get('primaer', '').upper()))
for s, v in old_names.items():
    if s not in names:
        names[s] = v

by_cc = {}
for k in sorted(have):
    cc, s = k.split('/', 1)
    by_cc.setdefault(cc, []).append(s)

lines = [
    '// Automatisch erzeugt von scripts/crests-import.py – nicht von Hand ändern.',
    '// KI-Vereinswappen (images/crests/ai/<land>/<slug>.webp, 512², Lieferung Pascal 12/2026).',
    '// Zuordnung: feste Vereins-IDs direkt, sonst Vereinsname (Slug); gleicher Name in mehreren Ländern → Primärfarbe.',
    '',
    f'/** Land → Slugs der vorhandenen Wappen ({len(have)} Dateien). */',
    'export const AI_CREST_FILES: Record<string, string> = ' + json.dumps({cc: ' '.join(v) for cc, v in by_cc.items()}, ensure_ascii=False, indent=1) + ';',
    '',
    '/** Feste Vereins-ID → Land/Slug. */',
    'export const AI_CREST_IDS: Record<string, string> = ' + json.dumps(ids, ensure_ascii=False, separators=(',', ':')) + ';',
    '',
    '/** Mehrdeutige Namen: Slug → [Land/Slug, Primärfarbe][]. Eindeutige stehen nur in AI_CREST_FILES. */',
    'export const AI_CREST_AMBIGUOUS: Record<string, [string, string][]> = ' + json.dumps({s: v for s, v in names.items() if len(all_names.get(s, ())) > 1}, separators=(',', ':')) + ';',
    '',
    '/** Alte Namen (vor Landessprache) → Land/Slug, nur wenn eindeutig. */',
    'export const AI_CREST_OLD: Record<string, string> = ' + json.dumps({s: v[0][0] for s, v in old_names.items() if len(v) == 1 and s not in {k.split("/")[1] for k in have}}, ensure_ascii=False, separators=(',', ':')) + ';',
    '',
]
open(TS, 'w', encoding='utf-8').write('\n'.join(lines))
print(f'umgewandelt {converted}, unbekannt {len(unknown)}, Wappen gesamt {len(have)}, IDs {len(ids)}, mehrdeutig {sum(1 for s in names if len(all_names.get(s, ())) > 1)}')
for u in unknown[:50]:
    print('  unbekannt:', u)
