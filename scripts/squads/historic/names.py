# Namen nur im Anklang (aus current-squads/process.py übernommen, Wunsch Pascal 12/2026)
import json, os, re, hashlib
def H(s): return int(hashlib.md5(s.encode()).hexdigest()[:8], 16)
exp = {'corigin': {}, 'origins': {'eng': {'first': ['John']}}}
# --- Namen -------------------------------------------------------------------------------
LANG = {}
for c in 'GER AUT SUI'.split(): LANG[c] = 'de'
for c in 'ENG SCO WAL IRL NIR USA CAN AUS NZL JAM'.split(): LANG[c] = 'en'
for c in 'ESP ARG URU COL MEX CHI PER ECU PAR VEN CRC BOL HON PAN SLV GUA DOM CUB'.split(): LANG[c] = 'es'
for c in 'ITA'.split(): LANG[c] = 'it'
for c in 'FRA BEL LUX'.split(): LANG[c] = 'fr'
for c in 'POR BRA CPV ANG GNB MOZ'.split(): LANG[c] = 'pt'
for c in 'NED SUR CUW'.split(): LANG[c] = 'nl'
for c in 'POL CZE SVK CRO SRB SVN BIH MNE MKD UKR RUS BLR BUL KOS'.split(): LANG[c] = 'sl'
for c in 'DEN SWE NOR FIN ISL FRO'.split(): LANG[c] = 'sc'
for c in 'TUR AZE'.split(): LANG[c] = 'tr'
for c in 'SEN CIV MLI CMR GUI BFA GAB TOG BEN COD CGO CTA NIG MTN COM MAD EQG GHA NGA GAM SLE LBR KEN UGA RSA ZAM ZIM TAN'.split(): LANG[c] = 'af'
for c in 'MAR ALG TUN EGY LBY KSA QAT UAE IRQ SYR JOR LBN PLE IRN'.split(): LANG[c] = 'ar'
for c in 'GRE CYP'.split(): LANG[c] = 'gr'
for c in 'HUN'.split(): LANG[c] = 'hu'
for c in 'ROU MDA'.split(): LANG[c] = 'ro'
SUF = {
 'de': ['mann','inger','ling','bach','hofer','rath','kamp','wald','berger','meier','huber','sen','ke','dorf','brink','lehner','stätter'],
 'en': ['ton','ley','field','well','ford','by','worth','son','ham','wood','more','dale','stone','hurst'],
 'es': ['ero','ado','illa','ales','era','eño','ano','ares','ondo','ueta','arro','ino'],
 'it': ['etti','ini','ello','oni','ucci','ari','esi','otti','ani','one','uzzi'],
 'fr': ['ier','ard','aud','elle','ot','in','eau','on','ac','ette','ès'],
 'pt': ['eiro','inho','ares','elo','alho','ado','ira','ães','ito','oso'],
 'nl': ['sma','stra','ink','ers','man','huis','enga','kens','veld','hout'],
 'sl': ['ović','ić','ski','ek','ov','enko','ac','iak','ar','ec'],
 'sc': ['sen','gren','lund','berg','ström','vik','dal','qvist','heim'],
 'tr': ['oğlu','er','kan','tan','ay','soy','dağ','ci'],
 'af': ['é','ou','ba','ko','ga','mba','ra','dou','ssé','ny'],
 'ar': ['i','aoui','ani','ari','ouni','ali','imi'],
 'gr': ['opoulos','idis','akis','iou','atos'],
 'hu': ['ai','és','ényi','ász','ós'],
 'ro': ['escu','eanu','aru','ilă','oiu'],
 'xx': ['a','o','ani','ez','ov'],
}
def lev(a, b):
    a, b = a.lower(), b.lower()
    d = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        prev, d[0] = d[0], i
        for j, cb in enumerate(b, 1):
            cur = d[j]
            d[j] = min(d[j] + 1, d[j - 1] + 1, prev + (ca != cb))
            prev = cur
    return d[-1]
VOW = set('aeiouyäöüéèáíóúàìòùâêîôûãõ')
def stem(s):
    s = s.strip()
    if len(s) <= 4: return s[:max(2, len(s) - 1)]
    n = max(3, min(len(s) - 2, (len(s) + 1) // 2))
    st = s[:n]
    while len(st) > 3 and st[-1].lower() in VOW and len(st) > n - 1: st = st[:-1]
    return st
def fit(st, suf):
    if st and suf and st[-1].lower() in VOW and suf[0].lower() in VOW: st = st[:-1]
    if st and suf and st[-1].lower() == suf[0].lower(): suf = suf[1:]
    return st + suf

realSur = set(); realFull = set()
DENY = {'first': ['Matthäus', 'Karl-Heinz', 'Rüdiger', 'Keegan', 'Cristiano', 'Rubens', 'Lothar', 'Jupp', 'Berti', 'Clinton', 'Michelangelo', 'Xavi', 'Brecht', 'Aílton'], 'last': ['Neuberger', 'Castilla'], 'salt': []}
def alias(first, last, nat, pid):
    if pid in DENY['salt']: pid = pid + '#2'
    lang = LANG.get(nat, 'xx')
    sufs = SUF[lang]
    h = H(pid)
    # Nachname: Partikel behalten (de, van, da, Mac), Stamm + neue Endung
    m = re.match(r"^((?:(?:de|van|der|den|da|do|dos|di|del|della|von|le|la|el|al|ben|mac|mc|ter|ten)\s+)*)(.+)$", last, re.I)
    part, core = (m.group(1), m.group(2)) if m else ('', last)
    core = core.split('-')[0].split(' ')[0] if lang not in ('es', 'pt') else core.split(' ')[0]
    cand = None
    for k in range(len(sufs) * 2):
        suf = sufs[(h + k) % len(sufs)]
        st = stem(core) if k < len(sufs) else stem(core)[:-1]
        c = fit(st, suf)
        c = c[0].upper() + c[1:]
        if lev(c, core) >= 3 and c.lower() != core.lower() and c.lower() not in realSur and c not in DENY['last']:
            cand = c; break
    if not cand: cand = fit(stem(core), sufs[h % len(sufs)]).capitalize()
    newLast = (part + cand).strip()
    # Vorname: gleicher Anfangsbuchstabe aus dem Namenspool der Herkunft, nicht derselbe
    org = exp['corigin'].get(nat) or {'es': 'esp', 'pt': 'por', 'fr': 'fra', 'it': 'ita', 'de': 'ger', 'en': 'eng', 'nl': 'ned', 'sl': 'srb', 'sc': 'swe', 'tr': 'tur', 'af': 'civ', 'ar': 'mar', 'gr': 'gre', 'hu': 'hun', 'ro': 'yug'}.get(lang, 'eng')
    pool = exp['origins'].get(org, exp['origins']['eng'])['first']
    f0 = (first or 'A')[0].upper()
    same = [x for x in pool if x not in DENY['first'] and x[:1].upper() == f0 and x.lower() != (first or '').lower() and lev(x, first or '') >= 2]
    if not same: same = [x for x in pool if x.lower() != (first or '').lower()]
    newFirst = same[(h >> 4) % len(same)] if same else first
    if (newFirst + ' ' + newLast).lower() in realFull: newLast = newLast + ('i' if lang in ('it',) else 'e')
    return newFirst, newLast


def set_real(names, e):
    global exp
    exp = e
    for n in names:
        p = n.split()
        if len(p) > 1: realSur.add(p[-1].lower())
        realFull.add(n.lower())
    for l in e['legends']: realFull.add((l['f'] + ' ' + l['l']).lower())
