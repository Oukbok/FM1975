// =============================================================================
// Presse: rechte Seite der Zeitung (Entwurf „Klassisch · Fraktur-Kopf“, Wunsch Pascal) –
// „International“ (Bericht aus den Auslandsligen, Europapokal der Woche, Spitzenreiter
// im Ausland) und „Top Talente“ der eigenen Liga. Nur lesen: die laufenden Auslandsligen
// stehen in `g.world.live` (game/worldLeagues.ts), nichts wird angelegt oder nachgeholt.
// =============================================================================
import { COUNTRY_BY_KEY } from '../../data/world/countries';
import { euroCompName } from '../../data/euroFormats';
import { countryRanking } from '../../engine/world';
import { homeCountryKey, type Game } from '../state';
import { potentialSpan } from '../knowledge';
import { leanDivKey, leanTable } from '../worldLeagues';
import type { PressCtx } from './context';
import { cupResults } from './newsStories';
import type { PressIntl, PressTalent } from './types';

/** „in England“, „in den Niederlanden“, „in der Schweiz“ … */
export function inCountry(name: string): string {
  const special: Record<string, string> = {
    Niederlande: 'in den Niederlanden', 'Färöer': 'auf den Färöern', USA: 'in den USA', 'Vereinigte Arabische Emirate': 'in den Emiraten',
  };
  if (special[name]) return special[name];
  if (/^(Schweiz|Türkei|DDR|UdSSR|Ukraine|Slowakei|Tschechoslowakei|Mongolei)$/.test(name)) return `in der ${name}`;
  return `in ${name}`;
}

const pts = (n: number) => n === 1 ? 'einen Punkt' : `${n} Punkte`;
/** Dativ: „mit einem Punkt“, „mit 17 Punkten“. */
const ptsDat = (n: number) => n === 1 ? 'einem Punkt' : `${n} Punkten`;

/** Seite International aus Auslandsligen und Europapokal; null ohne Hintergrund-Welt. */
export function pressInternational(c: PressCtx): PressIntl | null {
  const g = c.g, w = g.world;
  if (!w) return null;
  const home = homeCountryKey(g);
  const live = w.live?.season === g.season ? w.live : null;
  const ranked = countryRanking(w, c.year).filter((x) => x.name !== home);
  const leaders: PressIntl['leaders'] = [];
  let isLive = false;
  if (live) {
    for (const x of ranked) {
      const key = leanDivKey(x.name, 0);
      const d = live.divs[key];
      if (!d || d.md < 1) continue;
      const t = leanTable(d, x.name, live.season);
      if (t.length < 2) continue;
      leaders.push({ country: COUNTRY_BY_KEY[x.name]?.name ?? x.name, first: t[0].clubId, firstPts: t[0].pts, second: t[1].clubId, secondPts: t[1].pts });
      if (leaders.length >= 8) break;
    }
    isLive = leaders.length > 0;
  }
  if (!isLive) {
    // Vor dem ersten Spieltag: Meister der Vorsaison.
    for (const x of ranked) {
      if (!x.lastChampion) continue;
      leaders.push({ country: COUNTRY_BY_KEY[x.name]?.name ?? x.name, first: x.lastChampion, second: x.lastCupWinner && x.lastCupWinner !== x.lastChampion ? x.lastCupWinner : undefined });
      if (leaders.length >= 8) break;
    }
  }

  // Europapokal: alle Spiele der Woche (auch ohne Vereine des eigenen Landes).
  const cups: PressIntl['cups'] = [];
  if (g.euroCups) {
    for (const k of ['ec', 'cwc', 'uefa'] as const) {
      const cup = g.euroCups[k];
      if (!cup) continue;
      const comp = euroCompName(k, Number(cup.season.slice(0, 4)));
      for (const rd of cupResults(c, cup, () => true)) cups.push({ comp, round: rd.round, results: rd.res.map((x) => x.r) });
    }
  }
  if (!leaders.length && !cups.length) return null;

  const n = c.name;
  let headline = 'Blick über die Grenzen';
  const body: string[] = [];
  const [a, b] = leaders;
  if (isLive && a) {
    const lead = (a.firstPts ?? 0) - (a.secondPts ?? 0);
    headline = lead >= 4 ? `${n(a.first)} zieht ${inCountry(a.country)} davon`
      : lead === 0 ? `${a.country}: ${n(a.first)} und ${n(a.second)} gleichauf`
      : `${n(a.first)} führt ${inCountry(a.country)}`;
    const s1 = `${inCountry(a.country)[0].toUpperCase()}${inCountry(a.country).slice(1)} steht ${n(a.first)} mit ${ptsDat(a.firstPts ?? 0)} an der Spitze, ${lead === 0 ? 'punktgleich mit' : 'vor'} ${n(a.second)} (${a.secondPts}).`;
    const s2 = b ? ` ${inCountry(b.country)[0].toUpperCase()}${inCountry(b.country).slice(1)} ${(b.firstPts ?? 0) - (b.secondPts ?? 0) === 0 ? `liegt ${n(b.first)} nur dank der Tordifferenz vor ${n(b.second)}` : `hat ${n(b.first)} ${pts((b.firstPts ?? 0) - (b.secondPts ?? 0))} Vorsprung auf ${n(b.second)}`}.` : '';
    body.push(s1 + s2);
  } else if (a) {
    headline = `${n(a.first)} geht als Meister ${a.country === 'Niederlande' ? 'der Niederlande' : `von ${a.country}`} ins Rennen`;
    body.push(`Die Titelverteidiger im Ausland: ${leaders.slice(0, 4).map((x) => `${inCountry(x.country)} ${n(x.first)}`).join(', ')}.`);
  }
  if (cups.length) {
    const own = (id: string) => !!g.clubs[id] || !!g.simClubs?.[id];
    const all = cups.flatMap((x) => x.results.map((r) => ({ ...x, r })));
    const pick = [...all.filter((x) => own(x.r.home) || own(x.r.away)), ...all.filter((x) => !own(x.r.home) && !own(x.r.away))].slice(0, 3);
    const first = pick[0];
    body.push(`${first.comp}, ${first.round}: ${pick.map((x) => `${n(x.r.home)} – ${n(x.r.away)} ${x.r.hg}:${x.r.ag}`).join(', ')}.`);
  } else if (isLive && leaders.length > 2) {
    const rest = leaders.slice(2, 4);
    body.push(`Weitere Spitzenreiter: ${rest.map((x) => `${n(x.first)} ${inCountry(x.country)} (${pts(x.firstPts ?? 0)})`).join(' und ')}.`);
  }
  if (!body.length) body.push('Die Woche im Ausland verlief ohne Überraschungen.');
  return { kicker: 'Blick über die Grenzen', headline, body, cups, leaders, live: isLive };
}

/** Top Talente: junge Spieler der eigenen Liga mit der besten Potenzial-Einschätzung (Wissenssystem). */
export function pressTalents(g: Game, clubIds: string[], max = 12): PressTalent[] {
  const clubs = new Set(clubIds.filter((id) => g.clubs[id]));
  if (!clubs.size) for (const id of Object.keys(g.clubs)) clubs.add(id);
  const pick = (maxAge: number) => {
    const out: (PressTalent & { mid: number; ovr: number })[] = [];
    for (const id of clubs) {
      for (const pid of g.clubs[id].playerIds) {
        const p = g.players[pid];
        if (!p || p.age > maxAge) continue;
        const [lo, hi] = potentialSpan(g, p);
        out.push({ id: p.id, name: p.fullName, clubId: id, pos: p.naturalPosition, age: p.age, lo, hi, apps: p.seasonStats?.appearances ?? 0, goals: p.seasonStats?.goals ?? 0, mid: (lo + hi) / 2, ovr: p.overall });
      }
    }
    return out.sort((x, y) => y.mid - x.mid || y.ovr - x.ovr || x.id.localeCompare(y.id));
  };
  let list = pick(20);
  if (list.length < max) list = pick(21);
  return list.slice(0, max).map(({ mid: _m, ovr: _o, ...t }) => t);
}
