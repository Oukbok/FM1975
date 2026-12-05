// =============================================================================
// FANSZENE JE EPOCHE (Wunsch Pascal 12/2026)
// -----------------------------------------------------------------------------
// Die Anhänger des eigenen Vereins bestehen aus Gruppen, die je Epoche und Land
// entstehen, wachsen und wieder verschwinden:
//   • Fanclubs (Kutten, Schals, Busfahrten)       – immer, prägend bis Mitte 80er
//   • Hooligans („dritte Halbzeit“)               – ab Ende der 70er, Höhepunkt
//                                                   80er, nach Stadionverboten
//                                                   und Videoüberwachung kaum noch
//   • Ultras (Choreos, Gesänge, gegen Kommerz)   – Italien schon 1975, Südeuropa
//                                                   80er, Mitteleuropa Mitte 90er,
//                                                   England kaum
//   • Familienblock & Sitzplatzfans              – ab den 90ern (Eventisierung)
//   • Online-Fans (Foren, später soziale Medien) – ab 2005
// Jede Gruppe hat einen Anteil an der Kurve und eine eigene Laune, die auf
// unterschiedliche Dinge achtet. Die Mischung wirkt auf die Fan-Stimmung,
// auf das Risiko von Ausschreitungen und bringt seltene Ereignisse (Choreo,
// Stimmungsboykott, neue Gruppe, Auflösung).
// Quellen: Pilz/Wölki „Ultras und Hooligans in Deutschland“ (2006), Gabler
// „Die Ultras“ (2010), Taylor-Report (1990), Roversi „Ultrà“ (1992).
// =============================================================================

export type FanGroupKind = 'fanclub' | 'hools' | 'ultras' | 'familie' | 'online';

export const FAN_GROUP_LABEL: Record<FanGroupKind, string> = {
  fanclub: 'Fanclubs', hools: 'Hooligans', ultras: 'Ultras', familie: 'Familien & Sitzplatz', online: 'Online-Fans',
};

/** Worauf eine Gruppe achtet (Anzeige, ohne Zahlen). */
export const FAN_GROUP_CARES: Record<FanGroupKind, string> = {
  fanclub: 'Ergebnisse, Tradition und Spieler, die lange bleiben.',
  hools: 'Derbys und Rivalen – Niederlagen dort nehmen sie persönlich.',
  ultras: 'Günstige Stehplätze, Derbysiege, Vereinstreue. Investoren, Namensrechte und teure Karten lehnen sie ab.',
  familie: 'Sicherheit, Komfort und faire Preise. Ausschreitungen schrecken sie ab.',
  online: 'Die letzten Ergebnisse – Siege werden zum Hype, Niederlagen zur Krise.',
};

export interface FanGroup {
  kind: FanGroupKind;
  /** Name der Gruppe (erfunden aus Stadt/Farbe/Jahr). */
  name: string;
  /** Gründungsjahr. */
  founded: number;
  /** Anteil an der aktiven Fanszene (0–1, alle Gruppen zusammen 1). */
  share: number;
  /** Laune 0–100. */
  mood: number;
}

export interface FanScene {
  groups: FanGroup[];
  /** Zuletzt ein besonderes Ereignis (Choreo/Boykott) – Monat, damit es nicht jeden Monat kommt. */
  lastEvent?: string;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Erstes Jahr mit nennenswerter Ultraszene im Land. */
export function ultrasFrom(cc: string): number {
  if (cc === 'ita') return 1968;
  if (['esp', 'fra', 'por', 'gre', 'tur', 'yug', 'cro', 'srb', 'mar', 'tun', 'alg', 'arg', 'bra', 'uru', 'chi'].includes(cc)) return 1984;
  if (['ger', 'gdr', 'aut', 'sui', 'ned', 'bel', 'pol', 'cze', 'svk', 'hun', 'den', 'swe', 'nor', 'fin', 'rus', 'ukr', 'rou', 'bul'].includes(cc)) return 1995;
  if (['eng', 'sco', 'wal', 'nir', 'irl'].includes(cc)) return 2012;
  return 2000;
}

/** Stärke der Hooliganszene im Land (1 = England/Niederlande/Deutschland der 80er). */
function hoolStrength(cc: string): number {
  if (['eng', 'sco', 'ned', 'ger', 'bel', 'pol', 'srb', 'cro', 'yug', 'rus', 'ukr', 'arg'].includes(cc)) return 1;
  if (['gdr', 'ita', 'tur', 'gre', 'fra', 'esp', 'aut', 'sui', 'cze', 'hun', 'bul', 'rou', 'swe', 'den'].includes(cc)) return 0.7;
  return 0.4;
}

/** Gewicht je Gruppe im Jahr (vor dem Normieren); 0 = gibt es nicht. */
export function eraWeights(year: number, cc: string): Record<FanGroupKind, number> {
  const uFrom = ultrasFrom(cc);
  const hs = hoolStrength(cc);
  // Hooligans: ab 1977 im Kommen, Höhepunkt 1982–1992, danach Stadionverbote/Video → 2010 Rest.
  const hools = year < 1977 ? 0 : year < 1982 ? 0.08 + (year - 1977) * 0.02 : year <= 1992 ? 0.2 : year <= 2010 ? 0.2 - (year - 1992) * 0.009 : 0.03;
  // Ultras wachsen 15 Jahre lang nach dem Start bis zum vollen Anteil.
  const ultras = year < uFrom ? 0 : clamp(0.08 + (year - uFrom) * 0.022, 0.08, 0.4);
  const familie = year < 1990 ? 0 : clamp(0.08 + (year - 1990) * 0.01, 0.08, 0.28);
  const online = year < 2005 ? 0 : clamp(0.05 + (year - 2005) * 0.012, 0.05, 0.25);
  const fanclub = Math.max(0.2, 1 - hools * hs - ultras - familie - online);
  return { fanclub, hools: +(hools * hs).toFixed(3), ultras, familie, online };
}

// --- Namen ---------------------------------------------------------------------
function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
const pick = <T,>(xs: T[], seed: string): T => xs[hash(seed) % xs.length];

/** Farbwort aus dem Vereinsnamen („Frankfurt Rot“ → „Rot“), sonst null. */
const COLORS = ['Rot', 'Blau', 'Grün', 'Gelb', 'Schwarz', 'Weiß', 'Lila', 'Orange', 'Rotweiß', 'Blauweiß', 'Schwarzgelb', 'Grünweiß', 'Schwarzweiß', 'Rotblau', 'Blaugelb', 'Gold', 'Silber', 'Bordeaux', 'Himmelblau', 'Violett'];
export function colourWord(clubName: string): string | null {
  const w = clubName.split(/[\s-]+/).find((x) => COLORS.some((c) => c.toLowerCase() === x.toLowerCase().replace(/e[nrs]?$/, '')));
  return w ? w.replace(/e[nrs]?$/, '') : null;
}

/** Name einer neuen Gruppe – erfunden, nie der einer echten Gruppe (Muster aus Stadt/Farbe/Jahr). */
export function groupName(kind: FanGroupKind, city: string, clubName: string, year: number, seed: string): string {
  const col = colourWord(clubName) ?? pick(['Nord', 'Süd', 'West', 'Ost'], `${seed}|cd`);
  const yy = String(year).slice(2);
  const town = city.replace(/\s*\(.*\)$/, '');
  switch (kind) {
    case 'fanclub': return pick([`Fanclub ${col}e Löwen ${town}`, `${town}er Jungs ${year}`, `Fanclub Treue ${col}`, `Stammtisch ${col} ${town}`, `Fanclub Altstadt ${town}`], seed);
    case 'hools': return pick([`${col}e Front`, `Dritte Halbzeit ${town}`, `Bahnhofsjungs ${yy}`, `${town} Firm ${yy}`], seed);
    case 'ultras': return pick([`Sektion ${col} ${yy}`, `Kurvenkollektiv ${town}`, `Gruppo ${col} ${year}`, `Nordblock ${col}`, `Brigata ${town} ${yy}`, `Curva ${col} ${yy}`], seed);
    case 'familie': return pick([`Familienblock ${town}`, `Kids Club ${col}`, `Sitzplatzfreunde ${col}`], seed);
    case 'online': return pick([`${col}forum ${town}`, `Netzkurve ${col}`, `${town} Fan-Community`], seed);
  }
}

/** Typische Gruppe jeder Art in einem Jahr: Wann gegründet? (fürs erste Anlegen einer Szene) */
function foundedFor(kind: FanGroupKind, year: number, cc: string): number {
  const base = kind === 'fanclub' ? 1965 : kind === 'hools' ? 1978 : kind === 'ultras' ? ultrasFrom(cc) + 2 : kind === 'familie' ? 1991 : 2006;
  return Math.min(year, base);
}

/** Szene für ein Jahr anlegen (neues Spiel / alter Spielstand). */
export function initFanScene(year: number, cc: string, city: string, clubName: string, mood: number, seed: string): FanScene {
  const w = eraWeights(year, cc);
  const groups: FanGroup[] = [];
  for (const k of Object.keys(w) as FanGroupKind[]) {
    if (w[k] < 0.03) continue;
    const founded = foundedFor(k, year, cc);
    groups.push({ kind: k, name: groupName(k, city, clubName, founded, `${seed}|${k}`), founded, share: w[k], mood: Math.round(mood) });
  }
  normalise(groups);
  return { groups };
}

export function normalise(groups: FanGroup[]): void {
  const s = groups.reduce((a, x) => a + x.share, 0) || 1;
  for (const x of groups) x.share = +(x.share / s).toFixed(3);
}

// --- Monat -----------------------------------------------------------------------
export interface SceneInput {
  year: number;
  fanMood: number;
  /** Punkte je Spiel der letzten fünf (0..3), −1 = noch keine Spiele. */
  ppg: number;
  /** Ergebnisse gegen Derbygegner/Rivalen im Monat (+1/0/−1, gewichtet). */
  rivalry: number;
  /** Stehplatzpreis / fairer Preis. */
  standRatio: number;
  /** Gesamtpreis / fairer Preis. */
  priceRatio: number;
  tradition: number;
  /** Identifikationsfiguren im Kader (gewichtet: Publikumslieblinge halb). */
  icons: number;
  /** Investor oder Mehrheitseigner beteiligt. */
  investor: boolean;
  /** Stadion-Namensrechte verkauft. */
  naming: boolean;
  /** Ausschreitungen im Monat. */
  incidents: number;
  /** Komfort des Stadions gegen den Anspruch (−1..+1). */
  comfort: number;
}

/** Ziel-Laune einer Gruppe. */
export function groupTarget(kind: FanGroupKind, i: SceneInput): number {
  const base = i.fanMood;
  const form = i.ppg < 0 ? 0 : (i.ppg - 1.4) * 12;
  switch (kind) {
    case 'fanclub': return base + (i.tradition - 50) / 6 + i.icons * 4 + form * 0.5;
    case 'hools': return base + i.rivalry * 14 - (i.year >= 1993 ? 6 : 0);
    case 'ultras': return base + i.rivalry * 10 - Math.max(0, i.standRatio - 1.1) * 40 + i.icons * 3
      - (i.investor ? 12 : 0) - (i.naming ? 8 : 0);
    case 'familie': return base + i.comfort * 12 - i.incidents * 10 - Math.max(0, i.priceRatio - 1.15) * 30;
    case 'online': return 50 + form * 2.2 + (base - 50) * 0.6;
  }
}

/** Monatsschritt: Laune je Gruppe nähert sich ihrem Ziel. */
export function stepScene(scene: FanScene, i: SceneInput): void {
  for (const gr of scene.groups) {
    const t = clamp(groupTarget(gr.kind, i), 0, 100);
    const speed = gr.kind === 'online' ? 0.6 : gr.kind === 'fanclub' ? 0.25 : 0.35;
    gr.mood = Math.round(clamp(gr.mood + (t - gr.mood) * speed, 0, 100));
  }
}

/** Beitrag der Szene zum Zielwert der Fan-Stimmung (Punkte, etwa −6..+6). */
export function sceneMood(scene: FanScene | undefined, fanMood: number): number {
  if (!scene?.groups.length) return 0;
  const avg = scene.groups.reduce((a, gr) => a + gr.share * gr.mood, 0);
  return clamp((avg - fanMood) * 0.3, -6, 6);
}

/** Faktor auf das Risiko von Ausschreitungen bei Heimspielen (Hooligans, verärgerte Ultras). */
export function sceneRisk(scene: FanScene | undefined): number {
  if (!scene) return 1;
  let f = 1;
  for (const gr of scene.groups) {
    if (gr.kind === 'hools') f += gr.share * (gr.mood < 45 ? 2.2 : 1.2);
    if (gr.kind === 'ultras' && gr.mood < 35) f += gr.share * 0.8;
    if (gr.kind === 'familie') f -= gr.share * 0.5;
  }
  return clamp(f, 0.7, 1.8);
}

/** Lauteste Gruppe (größter Anteil, bei Gleichstand die zuerst gegründete). */
export function leadGroup(scene: FanScene | undefined): FanGroup | undefined {
  return scene?.groups.slice().sort((a, b) => b.share - a.share || a.founded - b.founded)[0];
}

/** Worte statt Zahl für die Laune einer Gruppe. */
export function groupMoodWord(m: number, kind?: FanGroupKind): string {
  if (m >= 75) return 'begeistert';
  if (m >= 58) return 'zufrieden';
  if (m >= 42) return 'abwartend';
  if (m >= 28) return 'unruhig';
  return kind === 'hools' ? 'auf Krawall gebürstet' : kind === 'ultras' ? 'im Protest' : kind === 'online' ? 'im Shitstorm' : 'verärgert';
}

/** Was sich in den nächsten Jahren an der Szene ändert (Anzeige „Was kommt“). */
export function upcomingShift(year: number, cc: string): string | null {
  const now = eraWeights(year, cc);
  for (let y = year + 1; y <= year + 12; y++) {
    const w = eraWeights(y, cc);
    if (!now.ultras && w.ultras) return `Um ${y} kommen die ersten Ultragruppen auf – Choreos, Gesänge, aber auch Protest gegen Kommerz.`;
    if (!now.hools && w.hools >= 0.04) return `Ab Ende der 70er tauchen Hooligans auf. Ordner und ein Fanprojekt halten das Risiko klein.`;
    if (!now.familie && w.familie) return `Anfang der 90er kommen Familien und Sitzplatzfans dazu – sie wollen Sicherheit und Komfort.`;
    if (!now.online && w.online) return `Um ${y} beginnen die Fans, im Netz zu diskutieren. Stimmungen schlagen dort schneller um.`;
    if (now.hools >= 0.1 && w.hools < now.hools * 0.6) return `Stadionverbote und Videoüberwachung drängen die Hooligans in den nächsten Jahren zurück.`;
  }
  return null;
}
