// =============================================================================
// Spielstart in einem beliebigen Jahr / Land (Wunsch Pascal) – Bausteine für newGame.ts
// -----------------------------------------------------------------------------
// Ligen unterhalb der 2. Liga (Struktur des Jahres), Vereins-Pool, Europapokal-Starter
// der Startsaison, Historie vor dem Start aus den Weltdaten. Deutschland 1975 ohne
// Weltdaten läuft weiter über den alten Weg in newGame.ts.
// =============================================================================
import { isReserveId } from './reserveIds';
import { CLUB_SEEDS, SECOND_LIGA_NORD_SEEDS, SECOND_LIGA_SUED_SEEDS } from '../data/generate';
import { COUNTRY_SEEDS, EURO_EXCLUSIONS } from '../data/worldSeed';
import { COUNTRY_BY_CC, seasonLabelOf } from '../data/world/countries';
import { worldSeason } from '../data/world/index';
import { makePlaceholder, structureForSeason, LEAGUE_REFORMS } from '../data/reforms';
import { clubRegion, fitsGroup, preferredGroups } from '../data/regionGeo';
import { poolTownId, poolTownList, townKey, townTaken } from '../data/poolTowns';
import { POOL_COLORS } from './clubPool';
import { POOL_TIER } from '../data/history/historicClubs';
import { seasonStartYear } from '../data/timeline';
import { compPeriod } from '../data/competitions/overrides';
import { accessSlots } from '../data/euroFormats';
import type { EuroCompId } from '../data/europe';
import { buildDivision, hashStr, LeagueGroup, mulberry32, SimClub } from '../engine/leagues';
import { EURO_MAP } from '../engine/worldData';
import { addHistoricSeason, addHistoricTitle } from './clubRecords';
import { ComposedHome, countryLevelOf, poolClubsOf } from './worldCompose';
import type { Game } from './state';
import type { EuroComp } from '../data/world/types';

export const MIN_START_YEAR = 1975;
export const MAX_START_YEAR = 2027;
export const clampStartYear = (y?: number) => Math.max(MIN_START_YEAR, Math.min(MAX_START_YEAR, Math.round(y ?? 1975)));

/** Reformen, die zum Startjahr schon gelten (Deutschland) bzw. alle (andere Heimatländer). */
export function reformsAppliedAt(year: number, home: string): string[] {
  return LEAGUE_REFORMS.filter((r) => home !== 'ger' || seasonStartYear(r.effectiveSeason) <= year).map((r) => r.reformId);
}

/** Pool-Kandidaten bei Start mit Weltdaten: übrige Vereine des Landes + (Deutschland) Vereine von 1975. */
export function seedStartPool(g: Game, home: string, year: number): void {
  const known = (id: string) => !!g.clubs[id] || !!g.simClubs[id];
  const taken = new Set<string>([...Object.keys(g.clubs), ...Object.keys(g.simClubs)]);
  for (const s of poolClubsOf(home, year, taken, POOL_TIER)) if (!known(s.id)) g.simClubs[s.id] = s;
  if (home !== 'ger') return;
  // Erstligisten/Zweitligisten von 1975 ohne Platz: im Unterbau weiterführen.
  for (const s of CLUB_SEEDS) {
    if (known(s.id)) continue;
    g.simClubs[s.id] = { id: s.id, name: s.name, shortName: s.shortName, city: s.city, strength: 56, colors: { primary: s.primary, secondary: s.secondary }, tier: POOL_TIER, group: 'west' };
  }
  for (const [list, group] of [[SECOND_LIGA_NORD_SEEDS, 'nord'], [SECOND_LIGA_SUED_SEEDS, 'sued']] as const) {
    for (const s of list) {
      if (known(s.id)) continue;
      g.simClubs[s.id] = { id: s.id, name: s.name, shortName: s.shortName, city: s.city, strength: Math.min(56, s.strength - 4), colors: { primary: s.primary, secondary: s.secondary }, tier: POOL_TIER, group };
    }
  }
}

/** Besetzung der Ebenen ab Tier 3 (Struktur der Saison) aus dem Pool – nur echte Vereine, stärkste zuerst,
 *  bevorzugt aus der Staffel-Region. Gemeinsame Grundlage für den Spielstart (`fillLowerTiers`) und die
 *  Vorschau im Assistenten (game/lowerTierStart.ts), damit beide dieselben Vereine sehen. */
export function pickLowerTiers(
  simClubs: Record<string, SimClub>, season: string,
  /** Schon voll angelegte Liga (Start in einer unteren Liga): Staffel-ID → Vereine mit Stadt (game/newGame.ts). */
  preset?: { id: string; clubs: { id: string; city: string }[] },
): { t: ReturnType<typeof structureForSeason>[number]; ids: string[] }[] {
  const targets = structureForSeason(season).filter((t) => t.tier >= 3);
  const pool = Object.values(simClubs).filter((s) => s.tier === POOL_TIER).sort((a, b) => b.strength - a.strength || a.id.localeCompare(b.id));
  const used = new Set<string>();
  const out = new Map<string, string[]>();
  const presetCities = new Set((preset?.clubs ?? []).map((c) => c.city));
  const presetIds = new Set((preset?.clubs ?? []).map((c) => c.id));
  // Je Ebene: stärkste Vereine zuerst in die Staffel ihrer Region, dann in die Nachbarstaffel
  // (zweite Wahl der Region). Wer auch dort keinen Platz findet, bleibt im Pool – Lücken füllen
  // Platzhalter (fillLowerTiers), statt Vereine quer durchs Land zu verteilen.
  for (const tier of [...new Set(targets.map((t) => t.tier))].sort((a, b) => a - b)) {
    const slots = targets.filter((t) => t.tier === tier);
    const ids = pool.filter((s) => !used.has(s.id) && !presetIds.has(s.id)).map((s) => s.id);
    const buckets: string[][] = slots.map((t) => (t.id === preset?.id ? preset.clubs.map((c) => c.id) : []));
    if (slots.length === 1 && slots[0].group == null) buckets[0] = ids.slice(0, slots[0].teamCount);
    else {
      const groups = slots.map((t) => t.group as LeagueGroup);
      // Oberligen vor 1991: DDR-Vereine (Nordost ohne Berlin) bleiben draußen.
      const ddrOut = groups.includes('berlin') && !groups.includes('nordost');
      let rest = ddrOut ? ids.filter((id) => clubRegion(simClubs[id].city, simClubs[id].group) !== 'nordost') : ids;
      for (let round = 0; round < 2 && rest.length; round++) {
        const next: string[] = [];
        for (const id of rest) {
          const want = preferredGroups(clubRegion(simClubs[id].city, simClubs[id].group), groups)[round];
          const k = slots.findIndex((t, i) => t.group === want && buckets[i].length < t.teamCount);
          if (k >= 0) buckets[k].push(id); else next.push(id);
        }
        rest = next;
      }
    }
    // Fehlen Vereine der Region, rücken Amateurvereine aus freien Pool-Städten der Region nach
    // (wie beim Saisonwechsel, game/clubPool.ts pickRegional) – erst danach Platzhalter.
    if (slots.length > 1) {
      const groups = slots.map((t) => t.group as LeagueGroup);
      const rnd = mulberry32(hashStr(`start-towns:${season}:${tier}`));
      const cities = new Set([...Object.values(simClubs).map((c) => c.city), ...presetCities]);
      const nameKeys = new Set(Object.values(simClubs).map((c) => townKey(c.name)));
      slots.forEach((t, i) => {
        if (t.id === preset?.id) return;
        const known = buckets[i].map((id) => simClubs[id].strength);
        const base = (known.length ? known.reduce((a, b) => a + b, 0) / known.length : 50) - 6;
        for (const { town, group: tg } of poolTownList()) {
          if (buckets[i].length >= t.teamCount) break;
          const id = poolTownId(town);
          if (townTaken(town, cities, nameKeys) || simClubs[id] || presetIds.has(id) || !fitsGroup(town, tg, t.group as LeagueGroup, groups)) continue;
          const [primary, secondary] = POOL_COLORS[Math.floor(rnd() * POOL_COLORS.length)];
          simClubs[id] = { id, name: town, shortName: town.slice(0, 3).toUpperCase(), city: town, strength: Math.round(Math.max(40, base + (rnd() - 0.5) * 6)), colors: { primary, secondary }, tier: POOL_TIER, group: tg } as SimClub;
          cities.add(town); buckets[i].push(id);
        }
      });
    }
    slots.forEach((t, i) => { buckets[i].forEach((id) => used.add(id)); out.set(t.id, buckets[i]); });
  }
  return targets.map((t) => ({ t, ids: out.get(t.id) ?? [] }));
}

/** Ebenen ab Tier 3 (Struktur des Startjahres, Deutschland) aus dem Pool füllen, Rest Platzhalter.
 *  Die Spielerliga (Start in einer unteren Liga, game/lowerTierStart.ts) ist schon voll besetzt und entfällt. */
export function fillLowerTiers(g: Game, year: number, ligaStart: string): void {
  const season = seasonLabelOf(year);
  const own = g.leagues.playerDivision.id;
  const pd = g.leagues.playerDivision;
  const preset = pd.tier >= 3 && pd.tier < 100 ? { id: own, clubs: Object.values(g.clubs).filter((c) => !c.id.startsWith('am') && c.playerIds?.length).map((c) => ({ id: c.id, city: c.city })) } : undefined;
  for (const { t, ids } of pickLowerTiers(g.simClubs, season, preset)) {
    if (t.id === own) continue;
    while (ids.length < t.teamCount) {
      const ph = makePlaceholder(`start:${season}`, t.tier, t.group);
      g.simClubs[ph.id] = ph;
      ids.push(ph.id);
    }
    for (const id of ids) { g.simClubs[id].tier = t.tier; g.simClubs[id].group = t.group as LeagueGroup; }
    g.leagues.otherDivisions.push(buildDivision({ id: t.id, name: t.name, tier: t.tier, group: t.group }, ids, g.pointSystem, season, ligaStart));
  }
}

/** Grober Rang des Landes in der Fünfjahreswertung beim Start (nach Grundniveau). */
export function startCountryRank(home: string, year: number): number {
  const mine = countryLevelOf(home, year);
  const others = [...COUNTRY_SEEDS.map((s) => s.name), 'Deutschland'].filter((k) => k !== COUNTRY_BY_CC[home]?.key);
  const lvl = (key: string) => key === 'Deutschland' ? 68 : countryLevelOf(Object.values(COUNTRY_BY_CC).find((c) => c.key === key)?.cc ?? '', year);
  return 1 + others.filter((k) => lvl(k) > mine).length;
}

/**
 * Europapokal-Starter des Heimatlandes in der Startsaison: aus den Weltdaten (`euro`),
 * sonst nach Ansehen mit den Startplätzen des Formats.
 */
export function startEuroQualifiers(g: Pick<Game, 'clubs' | 'simClubs'>, home: string, year: number, comp: ComposedHome | null): Record<EuroCompId, string[]> {
  const exists = (id: string) => !!g.clubs[id] || !!g.simClubs[id];
  const out: Record<EuroCompId, string[]> = { ec: [], cwc: [], uefa: [] };
  if (homeExcluded(home, year)) return out;
  const euro = (comp?.row ?? worldSeason(home, year))?.euro;
  if (euro) {
    for (const [k, ids] of Object.entries(euro) as [EuroComp, string[]][]) {
      const c = EURO_MAP[k];
      for (const id of ids ?? []) if (exists(id) && !out.ec.includes(id) && !out.cwc.includes(id) && !out.uefa.includes(id)) out[c].push(id);
    }
    if (out.ec.length + out.cwc.length + out.uefa.length) return withDatasetSlots(g, out, home, year, comp);
  }
  const slots = accessSlots(year, startCountryRank(home, year));
  const t1 = (comp?.tier1.map((s) => s.id) ?? Object.keys(g.clubs)).filter((id) => g.clubs[id] && !id.startsWith('am'));
  const ranked = [...t1].sort((a, b) => (g.clubs[b]?.reputation ?? 0) - (g.clubs[a]?.reputation ?? 0));
  const take = (n: number) => ranked.splice(0, n);
  out.ec = take(slots.ec);
  out.cwc = take(slots.cwc);
  out.uefa = take(slots.uefa);
  return out;
}

/**
 * Startplätze aus dem Datensatz (Editor › Wettbewerbe) auch für die echten Starter der
 * Startsaison: je Wettbewerb mit eigener Periode werden überzählige Starter gestrichen bzw.
 * fehlende nach Ansehen aus der 1. Liga ergänzt. Ohne Datensatz-Periode unverändert.
 */
function withDatasetSlots(g: Pick<Game, 'clubs' | 'simClubs'>, out: Record<EuroCompId, string[]>, home: string, year: number, comp: ComposedHome | null): Record<EuroCompId, string[]> {
  const own = (['ec', 'cwc', 'uefa'] as const).filter((c) => compPeriod(c, year)?.slots);
  if (!own.length) return out;
  const slots = accessSlots(year, startCountryRank(home, year));
  const used = new Set([...out.ec, ...out.cwc, ...out.uefa]);
  const t1 = (comp?.tier1.map((s) => s.id) ?? Object.keys(g.clubs)).filter((id) => (g.clubs[id] || g.simClubs[id]) && !id.startsWith('am'));
  const rep = (id: string) => g.clubs[id]?.reputation ?? (g.simClubs[id] as { strength?: number } | undefined)?.strength ?? 0;
  const free = t1.filter((id) => !used.has(id)).sort((a, b) => rep(b) - rep(a));
  for (const c of own) {
    while (out[c].length > slots[c]) free.unshift(out[c].pop()!);
    while (out[c].length < slots[c] && free.length) out[c].push(free.shift()!);
  }
  return out;
}

/** Endplätze/Titel der Saisons vor dem Start aus den Weltdaten in die Vereins-Historie. */
export function seedPreStartHistory(g: Game, home: string, year: number): void {
  for (let y = Math.max(1975, year - 25); y < year; y++) {
    const row = worldSeason(home, y);
    if (!row) continue;
    const season = seasonLabelOf(y);
    const known = (ids: string[]) => ids.filter((id) => g.clubs[id] || g.simClubs[id]);
    addHistoricSeason(g, season, '1. Liga', 1, row.t1);
    if (row.t2b?.length) {
      addHistoricSeason(g, season, '2. Liga Nord', 2, row.t2 ?? []);
      addHistoricSeason(g, season, '2. Liga Süd', 2, row.t2b);
    } else if (row.t2?.length) addHistoricSeason(g, season, '2. Liga', 2, row.t2);
    if (known([row.t1[0]]).length) addHistoricTitle(g, row.t1[0], 'meister', season);
    if (row.cup && known([row.cup]).length) addHistoricTitle(g, row.cup, 'pokal', season);
  }
  if (home === 'ger') {
    for (let y = Math.max(1975, year - 25); y < Math.min(year, 1991); y++) {
      const row = worldSeason('gdr', y);
      if (!row) continue;
      addHistoricSeason(g, seasonLabelOf(y), 'DDR-Oberliga', 101, row.t1);
      addHistoricTitle(g, row.t1[0], 'ddr', seasonLabelOf(y));
    }
  }
}

/** Städte für Pokal-Amateure eines Landes (ohne Städte der Ligavereine). */
export function amateurTownsFor(home: string, usedCities: Set<string>): string[] | undefined {
  if (home === 'ger') return undefined;
  const seed = COUNTRY_SEEDS.find((s) => s.name === COUNTRY_BY_CC[home]?.key);
  const towns = (seed?.cities ?? []).filter((c) => !usedCities.has(c));
  return towns.length >= 6 ? towns : [...towns, ...['Nord', 'Süd', 'Ost', 'West', 'Mitte', 'Hafen', 'Altstadt', 'Neustadt'].map((x) => `${COUNTRY_BY_CC[home]?.name ?? ''} ${x}`.trim())];
}

/** Heimatland in der Saison vom Europapokal ausgeschlossen (z. B. England 1985–1990). */
export function homeExcluded(home: string, year: number): boolean {
  const key = COUNTRY_BY_CC[home]?.key;
  return home !== 'ger' && EURO_EXCLUSIONS.some((e) => e.country === key && year >= e.from && year <= e.to);
}

/**
 * Deutschland mit Weltdaten: hat die simulierte 2. Liga weniger Vereine als die Struktur des
 * Spiels (Datenlücken, Datensatz-Änderungen), mit den stärksten Pool-Vereinen auffüllen – sonst
 * verschieben die Größenkorrekturen beim Saisonwechsel ungerade Zahlen in die Regionalligen.
 */
export function padSecondTier(g: Game, year: number, ligaStart: string): void {
  const season = seasonLabelOf(year);
  for (const t of structureForSeason(season).filter((x) => x.tier === 2)) {
    const i = g.leagues.otherDivisions.findIndex((d) => d.id === t.id);
    if (i < 0) continue;
    const d = g.leagues.otherDivisions[i];
    if (d.clubIds.length >= t.teamCount) continue;
    const pool = Object.values(g.simClubs).filter((s) => s.tier === POOL_TIER && !isReserveId(s.id)).sort((a, b) => b.strength - a.strength || a.id.localeCompare(b.id));
    const ids = [...d.clubIds];
    for (const s of pool) { if (ids.length >= t.teamCount) break; s.tier = 2; s.group = t.group as LeagueGroup; ids.push(s.id); }
    g.leagues.otherDivisions[i] = buildDivision({ id: d.id, name: d.name, tier: d.tier, group: d.group }, ids, g.pointSystem, season, ligaStart);
  }
}
