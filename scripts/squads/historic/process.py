#!/usr/bin/env python3
# Echte Kader der Top-100-Vereine 1975–2021 (Transfermarkt-Rohdaten) -> Zeilen für src/data/legends/squads/hist-*.ts
# Aufruf (im Repo-Ordner): WORK=<arbeitsordner> python3 scripts/squads/historic/process.py <ordner mit club-*.json>
# Arbeitsdaten vorher mit export.ts erzeugen. Echte Namen bleiben im Arbeitsordner (names-mapping.tsv), nie im Repo.
import json, re, sys, hashlib, unicodedata, collections, os, glob

W = os.environ.get('WORK', 'tm-work')
OUT = os.environ.get('OUT', 'src/data/legends/squads')
HERE = os.path.dirname(os.path.abspath(__file__))

raw = {}
for a in sys.argv[1:]:
    for f in (sorted(glob.glob(os.path.join(a, 'club-*.json'))) if os.path.isdir(a) else [a]):
        raw.update(json.load(open(f, encoding='utf-8')))
clubstr = json.load(open(W + '/clubstr.json'))
exp = json.load(open(W + '/exp.json'))
maps = json.load(open(W + '/tmmaps.json'))
TM2G = {int(k): v for k, v in maps['tm2game'].items()}
LEG_TM = maps['legendTm']  # TM-Spieler-ID -> Starspieler-Kennung

def H(s): return int(hashlib.md5(s.encode()).hexdigest()[:8], 16)
def fold(s): return unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()
def nkey(s): return re.sub(r'[^a-z ]', '', fold(re.sub(r'\(.*?\)', '', s))).strip()

# --- die 100 Vereine (TM-ID -> Spiel-ID, je Saison mit alten Kennungen) -----------------
ERA = {338: ('urs-kiew', 'ukr-kiew', 1992), 660: ('urs-donezk', 'ukr-donezk', 1992), 232: ('urs-moskau-rot-weiss', 'rus-moskau-rot-weiss', 1992),
       2410: ('urs-moskau-rot-blau', 'rus-moskau-rot-blau', 1992), 964: ('urs-leningrad', 'rus-sankt-petersburg', 1992),
       159: ('yug-belgrad-rot', 'srb-belgrad-rot', 1992), 669: ('yug-belgrad-schwarz-weiss', 'srb-belgrad-schwarz-weiss', 1992),
       419: ('yug-zagreb', 'cro-zagreb', 1991), 197: ('tch-prag-rot', 'cze-prag-rot', 1993)}
def gid(tm, y):
    if tm in ERA:
        a, b, s = ERA[tm]; return a if y < s else b
    return TM2G.get(tm, '?')
def club_strength(g, y):
    for d in range(0, 8):
        for yy in (y - d, y + d):
            v = clubstr.get(str(yy), {}).get(g)
            if v and v > 0: return v
    return None

# --- Länder ----------------------------------------------------------------------------
DE2C = {v: k for k, v in exp['countries'].items()}
DE2C.update({'Sowjetunion': 'RUS', 'Tschechoslowakei': 'CZE', 'Serbien und Montenegro': 'SRB', 'DDR': 'DDR', 'Nordmazedonien': 'MKD',
             'Kongo': 'CGO', 'Irland': 'IRL', 'Südkorea': 'KOR', 'Bosnien-Herzegowina': 'BIH', 'Côte d\'Ivoire': 'CIV', 'Belarus': 'BLR',
             'Weißrussland': 'BLR', 'Moldawien': 'MDA', 'Zaire': 'COD', 'Neukaledonien': 'FRA', 'Martinique': 'FRA', 'Guadeloupe': 'FRA',
             'Französisch-Guayana': 'FRA', 'Réunion': 'FRA', 'Bermuda': 'ENG', 'Montserrat': 'ENG', 'Mazedonien': 'MKD', 'Türkei': 'TUR'})
CLUB_CC = {'ger': 'GER', 'ddr': 'DDR', 'eng': 'ENG', 'ita': 'ITA', 'esp': 'ESP', 'fra': 'FRA', 'ned': 'NED', 'por': 'POR', 'bel': 'BEL', 'sco': 'SCO',
           'tur': 'TUR', 'gre': 'GRE', 'aut': 'AUT', 'sui': 'SUI', 'urs': 'RUS', 'ukr': 'UKR', 'rus': 'RUS', 'yug': 'YUG', 'srb': 'SRB', 'cro': 'CRO',
           'rou': 'ROU', 'hun': 'HUN', 'tch': 'CZE', 'cze': 'CZE', 'pol': 'POL', 'bul': 'BUL', 'swe': 'SWE', 'den': 'DEN'}
CT_CC = {'arg': 'ARG', 'bra': 'BRA', 'uru': 'URU'}
def club_cc(g):
    if g.startswith('w_ct_'): return CT_CC.get(g[5:8], 'BRA')
    p = g.split('-')[0]
    return CLUB_CC.get(p, 'GER')
UNKNOWN_NAT = collections.Counter()
def nat_of(nats, g):
    for n in (nats or '').split('/'):
        if n in DE2C: return DE2C[n]
        if n: UNKNOWN_NAT[n] += 1
    return club_cc(g)

# --- Positionen ------------------------------------------------------------------------
POS = {'Torwart': 'TW', 'Libero': 'LIB', 'Innenverteidiger': 'IV', 'Linker Verteidiger': 'LV', 'Rechter Verteidiger': 'RV', 'Abwehr': 'IV',
       'Defensives Mittelfeld': 'DM', 'Zentrales Mittelfeld': 'ZM', 'Offensives Mittelfeld': 'OM', 'Linkes Mittelfeld': 'LM',
       'Rechtes Mittelfeld': 'RM', 'Mittelfeld': 'ZM', 'Linksaußen': 'LA', 'Rechtsaußen': 'RA', 'Hängende Spitze': 'HS',
       'Mittelstürmer': 'MS', 'Sturm': 'MS'}
POS2 = {'TW': '', 'LIB': 'IV', 'IV': '', 'LV': 'LM', 'RV': 'RM', 'DM': 'ZM', 'ZM': 'DM', 'OM': 'ZM', 'LM': 'LA', 'RM': 'RA', 'LA': 'LM', 'RA': 'RM', 'HS': 'MS', 'MS': ''}
def ptype(p, h, seed):
    if p == 'TW': return 'reflex'
    if p in ('IV', 'LIB'): return 'libero' if p == 'LIB' else 'vorstopper'
    if p in ('RV', 'LV'): return 'aussen'
    if p == 'DM': return 'abraeumer' if seed % 3 else 'regisseur'
    if p == 'ZM': return 'antreiber' if seed % 2 else 'regisseur'
    if p == 'OM': return 'regisseur' if seed % 2 else 'kuenstler'
    if p in ('RA', 'LA', 'RM', 'LM'): return 'dribbler' if seed % 3 else 'sprinter'
    if p == 'HS': return 'kuenstler'
    return 'wandspieler' if (h and h >= 189) else ('torjaeger' if seed % 4 else 'sprinter')

def num(s):
    s = (s or '').replace('.', '').replace("'", '').strip()
    return int(s) if s.isdigit() else 0
def date_of(s):
    m = re.match(r'(\d\d)\.(\d\d)\.(\d{4})', s or '')
    return f'{m.group(3)}-{m.group(2)}-{m.group(1)}' if m else None

# --- 1) Spieler-Saisons sammeln ---------------------------------------------------------
P = {}   # tmId -> Grunddaten + seasons{y: [..]}
for key, page in raw.items():
    tm, y = map(int, key.split('-'))
    g = gid(tm, y)
    perf = {r[0]: r for r in (page.get('pf') or [])}
    rows = []
    for r in page['sq']:
        pid, name, pos, birth, nats, height, foot, since, prev, mv = (r + [''] * 10)[:10]
        b = date_of(birth)
        if not pid or not b: continue
        pf = perf.get(pid, [pid, '0', '0', '0', '0', '0'])
        if 'nicht im Kader' in pf[2]: continue  # TM listet ihn, er gehörte in dieser Saison aber nicht dazu
        mins, apps, goals = num(pf[5]), num(pf[2]), num(pf[3])
        rows.append((pid, mins, apps, goals))
        d = P.setdefault(pid, {'name': name, 'birth': b, 'pos': POS.get(pos, 'ZM'), 'nats': nats, 'seasons': {}})
        hm = re.match(r'(\d),(\d\d)m', height or '')
        if hm: d['h'] = int(hm.group(1)) * 100 + int(hm.group(2))
        if foot in ('rechts', 'links', 'beidfüßig'): d['foot'] = {'rechts': 'R', 'links': 'L', 'beidfüßig': 'B'}[foot]
        old = d['seasons'].get(y)
        if old and old['mins'] >= mins and old['apps'] >= apps: continue
        d['seasons'][y] = {'club': g, 'tm': tm, 'mins': mins, 'apps': apps, 'goals': goals, 'since': date_of(since), 'prev': prev.split(':')[0] if prev else ''}
    # Anteil an der Spielzeit je Saison und Verein
    top = max([x[1] for x in rows] + [1]); topa = max([x[2] for x in rows] + [1])
    for pid, mins, apps, goals in rows:
        s = P[pid]['seasons'].get(y)
        if s and s['tm'] == tm:
            s['share'] = mins / top if top > 100 else apps / topa

# --- 2) Abgleich mit bestehenden Einträgen ---------------------------------------------
# Gleiche Person = gleicher Geburtstag und mindestens eine gemeinsame Saison beim selben Verein (Laufbahn im Datensatz).
def club_at(car, y):
    d = f'{y}-10-01'; c = None
    for frm, club in sorted(car):
        if frm <= d: c = club
    return c
BY_BIRTH = collections.defaultdict(list)
for l in exp['legends']:
    if l['car']: BY_BIRTH[l['b']].append(l)
def existing(d):
    for l in BY_BIRTH.get(d['birth'], []):
        for y, s in d['seasons'].items():
            c = club_at(l['car'], y)
            if c and (c == s['club'] or c == 'w_' + s['club'] or s['club'] == 'w_' + c): return l
    return None

# --- 3) Bewertung je Saison ------------------------------------------------------------
def role(share, age, pos, goals, apps):
    if share >= 0.75: r = 3.0
    elif share >= 0.55: r = 1.5
    elif share >= 0.35: r = 0.0
    elif share >= 0.15: r = -3.0
    elif share >= 0.03: r = -6.0
    else: r = -8.0 if age >= 21 else -10.0
    if pos == 'TW' and share < 0.15: r += 2  # Ersatztorhüter spielen kaum, sind aber nicht so weit weg
    if pos in ('MS', 'HS', 'LA', 'RA', 'OM') and apps >= 10:
        gpa = goals / apps
        r += 2 if gpa >= 0.5 else 1 if gpa >= 0.3 else 0
    if age <= 19 and share < 0.35: r -= 2
    return r
seas_players = collections.defaultdict(list)  # (club, y) -> [(pid, raw)]
for pid, d in P.items():
    by = int(d['birth'][:4])
    for y, s in d['seasons'].items():
        seas_players[(s['club'], y)].append((pid, role(s.get('share', 0), y - by, d['pos'], s['goals'], s['apps'])))
for (g, y), lst in seas_players.items():
    base = club_strength(g, y) or 66.0
    top = sorted((r for _, r in lst), reverse=True)[:14]
    off = base - sum(top) / len(top)
    for pid, r in lst:
        P[pid]['seasons'][y]['rt'] = max(42, min(91, round(r + off)))
for d in P.values():  # sanft glätten (Nachbarsaisons)
    ys = sorted(d['seasons'])
    raw_r = {y: d['seasons'][y]['rt'] for y in ys}
    for y in ys:
        a, b = raw_r.get(y - 1), raw_r.get(y + 1)
        vals = [raw_r[y]] * 2 + [v for v in (a, b) if v is not None]
        d['seasons'][y]['r'] = round(sum(vals) / len(vals))

# --- 4) Namen (wie Phase 1: nur Anklang) -----------------------------------------------
sys.path.insert(0, HERE)
from names import alias, set_real
set_real([d['name'] for d in P.values()], exp)

# --- 5) Laufbahn -----------------------------------------------------------------------
def career(d, matched):
    ys = sorted(d['seasons'])
    st = []
    by = int(d['birth'][:4])
    prev_club, prev_y = None, None
    for y in ys:
        s = d['seasons'][y]
        if s['club'] == prev_club and prev_y == y - 1:
            prev_y = y; continue
        if prev_club is not None and prev_y < y - 1:
            st.append(f'{prev_y + 1}-07-01 ?')
        frm = f'{y}-07-01'
        if s['since'] and f'{y}-05-01' <= s['since'] <= f'{y + 1}-04-30': frm = s['since']
        if s['since'] and prev_club is None and '1950' < s['since'] < frm: frm = s['since']  # erste Station: echtes Eintrittsdatum
        st.append(f'{frm} {s["club"]}' + (' J' if y - by <= 17 else ''))
        prev_club, prev_y = s['club'], y
    if prev_y < 2021 or not matched:
        st.append(f'{min(prev_y + 1, 2022)}-07-01 ' + ('-' if prev_y + 1 - by >= 35 else '?'))
    # gleiche Daten entzerren (zwei Stationen am selben Tag)
    seen = set(); out = []
    for x in st:
        dt, rest = x.split(' ', 1)
        while dt in seen: dt = dt[:8] + '%02d' % (int(dt[8:]) + 1)
        seen.add(dt); out.append(dt + ' ' + rest)
    return '|'.join(out)

def stars_of(peak):
    for lim, s in ((87, 4.5), (84, 4), (80, 3.5), (76, 3), (72, 2.5), (67, 2), (62, 1.5)):
        if peak >= lim: return s
    return 1

lines, patch, ids, mapping = [], [], set(), []
used = set(l['id'] for l in exp['legends'])
skipped_leg = 0
for pid, d in sorted(P.items(), key=lambda kv: (kv[1]['birth'], kv[0])):
    if pid in LEG_TM: skipped_leg += 1; continue
    rts = ' '.join(f'{y}:{d["seasons"][y]["r"]}' for y in sorted(d['seasons']))
    ex = existing(d)
    if ex:
        if ex['sq']: patch.append(f"{ex['id']};{rts}")
        else: skipped_leg += 1
        mapping.append((d['name'], ex['id'], ex['id'], 'ergänzt' if ex['sq'] else 'Starspieler', pid)); continue
    first_club = d['seasons'][min(d['seasons'])]['club']
    cc = nat_of(d['nats'], first_club)
    if cc == 'GER' and any(s['club'].startswith('ddr-') and y < 1990 for y, s in d['seasons'].items()): cc = 'DDR'
    parts = d['name'].split()
    first, last = (parts[0], ' '.join(parts[1:])) if len(parts) > 1 else ('', parts[0])
    nf, nl = alias(first, last, cc, pid)
    base = 'h-' + re.sub(r'[^a-z]', '', fold(nl))[:14]
    kid, i = base, 2
    while kid in used: kid = f'{base}-{i}'; i += 1
    used.add(kid)
    h = d.get('h', 0)
    foot = d.get('foot') or ('L' if H(pid) % 5 == 0 else 'R')
    peak = max(s['r'] for s in d['seasons'].values())
    by = int(d['birth'][:4])
    # junge Spieler: Potenzial aus der späteren Karriere (Höchstwert), sonst aus dem Höchstwert
    star = stars_of(peak)
    pos = d['pos'] if d['pos'] not in ('LIB',) or min(d['seasons']) < 2000 else 'IV'
    typ = ptype(pos, h, H(pid))
    lines.append(';'.join([kid, nf, nl, d['birth'], cc, pos, POS2.get(pos, ''), foot, typ, str(star), str(h or (188 if pos == 'TW' else 180)), '', rts, '', '', career(d, False)]))
    mapping.append((d['name'], f'{nf} {nl}'.strip(), kid, 'neu', pid))

# --- 6) Ausgabe ------------------------------------------------------------------------
CH = int(os.environ.get('CHUNK', '2500'))
files = []
for i in range(0, len(lines), CH):
    n = i // CH + 1
    name = f'hist-{n}'
    files.append((name, f'SQUAD_HIST_{n}'))
    with open(f'{OUT}/{name}.ts', 'w', encoding='utf-8') as f:
        f.write('// Echte Kader der Top-100-Vereine 1975–2021 (Format: format.ts). Erzeugt, im Editor bearbeitbar.\n')
        f.write(f'export const SQUAD_HIST_{n}: string[] = [\n')
        for ln in lines[i:i + CH]: f.write('  ' + json.dumps(ln, ensure_ascii=False) + ',\n')
        f.write('];\n')
with open(f'{OUT}/histPatch.ts', 'w', encoding='utf-8') as f:
    f.write('// Echte Kader 1975–2021: Stärke je Saison für Kaderspieler, die schon ab 2022 im Datensatz stehen (Kennung;Stärken je Saison).\n')
    f.write('export const SQUAD_HIST_PATCH_LINES: string[] = [\n')
    for ln in patch: f.write('  ' + json.dumps(ln, ensure_ascii=False) + ',\n')
    f.write('];\n')
with open(f'{OUT}/hist.ts', 'w', encoding='utf-8') as f:
    f.write('// Echte Kader der Top-100-Vereine 1975–2021 (Wunsch Pascal 8.12.2026): Register der Dateien hist-*.ts. Erzeugt.\n')
    for name, const in files: f.write(f"import {{ {const} }} from './{name}';\n")
    f.write('\nexport const SQUAD_HIST_LINES: string[] = ([' + ', '.join(c for _, c in files) + '] as string[][]).flat();\n')
with open(W + '/names-mapping.tsv', 'w', encoding='utf-8') as f:
    f.write('Vorbild (Transfermarkt)\tName im Spiel\tKennung\tArt\tTM-ID\n')
    for r in mapping: f.write('\t'.join(map(str, r)) + '\n')
print(f'{len(P)} Spieler, {skipped_leg} Starspieler (eigene Laufbahn), {len(patch)} ergänzt, {len(lines)} neu, Dateien {len(files)}')
if UNKNOWN_NAT: print('Unbekannte Nationen:', UNKNOWN_NAT.most_common(20))
