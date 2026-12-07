// =============================================================================
// Statistik = Ticker (Wunsch Pascal 7.12.2026: „Die Statistik zeigt Zahlen, die nicht zum Textmodus passen“).
// Viele Live-Spiele aus allen Epochen simulieren, erzählen und prüfen:
//  - jede gezählte Aktion ist ein Ereignis: Schüsse/aufs Tor/Großchancen/Tore = Chancen, Ecken, Fouls,
//    Abseits, Karten, Paraden – die Zähler der Engine stimmen genau mit den Ereignissen überein
//  - jedes gezählte Ereignis hat eine Zeile im Ticker (Chance mit Ausgang, Ecke, Foul, Abseits, Karte)
//  - umgekehrt: keine Zeile erzählt eine Ecke, die nicht gezählt wird
//  - der Zwischenstand je Ereignis (`statsAt`, Statistik im Textmodus ohne Vorgriff) passt zu den Ereignissen davor
//   npm run test:tickerstats        GAMES=… Spiele je Epoche (Standard 15)
// =============================================================================
import { createNewGame } from '../src/game/newGame';
import { leagueClubs } from '../src/game/season';
import { setEraYear } from '../src/engine/positions';
import { MatchSim } from '../src/engine/match/sim';
import type { SimEvent, Side, TeamStats } from '../src/engine/match/types';
import { Narrator, plainText, type Line } from '../src/data/ticker/narrator';

const GAMES = Number(process.env.GAMES ?? 15);
const YEARS = [1975, 1985, 1995, 2005, 2015, 2025];
const g = createNewGame({ managedClubId: 'mgl', manager: { name: 'S', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' } as any, difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300 });
const clubs = leagueClubs(g);

let errors = 0;
const fail = (msg: string) => { if (++errors <= 25) console.log(`FEHLER: ${msg}`); };

type Count = { goals: number; shots: number; shotsOnTarget: number; bigChances: number; corners: number; fouls: number; offsides: number; yellow: number; red: number; saves: number; xg: number };
const zero = (): Count => ({ goals: 0, shots: 0, shotsOnTarget: 0, bigChances: 0, corners: 0, fouls: 0, offsides: 0, yellow: 0, red: 0, saves: 0, xg: 0 });
/** Zähler aus den Ereignissen nachrechnen (so, wie der Ticker sie erzählt). */
function tally(c: Record<Side, Count>, ev: SimEvent): void {
  if (!ev.side) return;
  const T = c[ev.side], O = c[ev.side === 'home' ? 'away' : 'home'];
  if (ev.kind === 'chance' && ev.chance) {
    const ch = ev.chance;
    T.shots++; T.xg += ch.xg;
    if (ch.big) T.bigChances++;
    const goal = ch.outcome === 'goal' && !ch.disallowed;
    if (goal) T.goals++;
    if (goal || ch.outcome === 'saved') T.shotsOnTarget++;
    if (ch.outcome === 'saved') O.saves++;
  } else if (ev.kind === 'corner') T.corners++;
  else if (ev.kind === 'foul') T.fouls++;
  else if (ev.kind === 'offside') T.offsides++;
  else if (ev.kind === 'card') {
    if (ev.card === 'yellow') T.yellow++;
    else if (ev.card === 'yellowRed') { T.yellow++; T.red++; } else T.red++;
  }
}
const KEYS: (keyof Count)[] = ['shots', 'shotsOnTarget', 'bigChances', 'corners', 'fouls', 'offsides', 'yellow', 'red', 'saves'];
const CORNER_WORDS = /Eckball|Eckstoß|Ecke für|zur Ecke|(?<!falsche |richtige )Ecke\.|lenkt .*(um den Pfosten|über die Latte)/;

let matches = 0;
const tot = zero();
for (const year of YEARS) {
  setEraYear(year);
  for (let n = 0; n < GAMES; n++) {
    const home = clubs[(n * 5 + year) % clubs.length];
    const away = clubs[(n * 11 + year + 3) % clubs.length];
    if (home === away) continue;
    const human = n % 2 === 0;
    const sim = new MatchSim(home, away, g.players, { year, seed: year * 31 + n, live: true, knockout: n % 4 === 0, humanSides: human ? ['home'] : [], humanClubIds: human ? [home.id] : [] });
    const nar = new Narrator(sim, { mySide: human ? 'home' : null, suspense: n % 3 === 0 });
    const lines: Line[] = [];
    let guard = 0;
    while (!sim.finished && guard++ < 900) lines.push(...nar.narrate(sim.step()));
    matches++;
    const tag = `${year} ${home.name}–${away.name}`;
    const evs = sim.events;

    // 1) Zähler der Engine = Ereignisse; Zwischenstand je Ereignis = Ereignisse bis dahin
    const c: Record<Side, Count> = { home: zero(), away: zero() };
    for (const ev of evs) {
      tally(c, ev);
      const snap = sim.statsAt(ev.seq);
      for (const side of ['home', 'away'] as Side[]) {
        for (const k of ['shots', 'corners', 'fouls', 'yellow', 'red'] as const) {
          if (snap[side][k] !== c[side][k]) { fail(`${tag}: Zwischenstand ${side} ${k} nach Ereignis ${ev.seq} (${ev.kind}) ${snap[side][k]} statt ${c[side][k]}`); break; }
        }
      }
      if (snap.goals[0] !== c.home.goals || snap.goals[1] !== c.away.goals) fail(`${tag}: Zwischenstand Tore nach ${ev.seq}`);
    }
    for (const side of ['home', 'away'] as Side[]) {
      const st = sim.team(side).stats as TeamStats;
      for (const k of KEYS) if ((st as any)[k] !== c[side][k]) fail(`${tag}: ${side} ${k} Statistik ${(st as any)[k]}, Ticker-Ereignisse ${c[side][k]}`);
      if (Math.abs(st.xg - c[side].xg) > 0.006 * Math.max(1, c[side].shots)) fail(`${tag}: ${side} xG ${st.xg.toFixed(2)} statt ${c[side].xg.toFixed(2)}`);
      if (sim.team(side).goals !== c[side].goals) fail(`${tag}: ${side} Tore ${sim.team(side).goals} statt ${c[side].goals}`);
      for (const k of Object.keys(tot) as (keyof Count)[]) tot[k] += c[side][k];
    }

    // 2) Jedes gezählte Ereignis steht im Ticker
    const bySeq = new Map<number, Line[]>();
    for (const l of lines) if (l.seq != null) { const a = bySeq.get(l.seq) ?? []; a.push(l); bySeq.set(l.seq, a); }
    for (let i = 0; i < evs.length; i++) {
      const ev = evs[i];
      const ls = bySeq.get(ev.seq) ?? [];
      if (ev.kind === 'chance') { if (!ls.some((l) => l.end)) fail(`${tag}: Chance ${ev.minute}' ohne Ausgang im Ticker`); }
      else if (ev.kind === 'corner') {
        const nx = evs[i + 1];
        const viaChance = nx?.kind === 'chance' && nx.build === 'ecke' && (bySeq.get(nx.seq) ?? []).length > 0;
        if (!ls.length && !viaChance) fail(`${tag}: Ecke ${ev.minute}' nicht im Ticker`);
      } else if (ev.kind === 'foul' || ev.kind === 'offside' || ev.kind === 'card') {
        if (!ls.length) fail(`${tag}: ${ev.kind} ${ev.minute}' nicht im Ticker`);
      }
    }

    // 3) Keine erzählte Ecke ohne gezählte Ecke
    const evBySeq = new Map(evs.map((e, i) => [e.seq, i] as const));
    for (const l of lines) {
      if (!CORNER_WORDS.test(plainText(l.text)) || l.seq == null || l.evk === 'shootout_kick') continue;
      const i = evBySeq.get(l.seq)!;
      const ev = evs[i];
      const ok = ev.kind === 'corner' || (ev.kind === 'attack_fail' && ev.build === 'ecke')
        || (ev.kind === 'chance' && (ev.chance?.sp === 'corner' || ev.build === 'ecke' || (evs[i + 1]?.kind === 'corner' && evs[i + 1].side === ev.side)));
      if (!ok) fail(`${tag}: Zeile nennt eine Ecke, die nicht gezählt wird (${ev.kind}): „${plainText(l.text)}“`);
    }
  }
}

const per = (k: keyof Count) => (tot[k] / Math.max(1, matches)).toFixed(1);
console.log(`${matches} Spiele – je Spiel: Schüsse ${per('shots')}, aufs Tor ${per('shotsOnTarget')}, Großchancen ${per('bigChances')}, Ecken ${per('corners')}, Fouls ${per('fouls')}, Abseits ${per('offsides')}, Gelb ${per('yellow')}`);
console.log(errors ? `${errors} Fehler` : 'OK – Statistik und Ticker passen zusammen');
process.exit(errors ? 1 : 0);
