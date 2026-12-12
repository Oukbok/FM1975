// Teil von `npm run test:registration`: Regeln je Land/Epoche (data/registrationAbroad.ts),
// KI-Quote im Ausland, Meldung je Wettbewerb (Frist, Trainerteam meldet, Popup-Logik ohne UI,
// Nachmeldung), Liga-Meldeliste in resolveLineup, Hinweise des Trainerteams ohne Spam.
import type { Game } from '../src/game/state';
import type { Player } from '../src/types';
import { domesticRulesFor } from '../src/data/registrationRules';
import { countsAsForeign, lacksWorkPermit, matchForeignCap, setLeagueLists, setRegHome } from '../src/engine/registration';
import { quotaFor, quotaRoom } from '../src/engine/foreignQuota';
import { resolveLineup } from '../src/engine/match/team';
import {
  checkLeagueList, compCheck, compDeadline, compSave, compSuggest, leagueConfirmed, leagueRegistered, regCompsDaily, regRows, suggestLeagueList,
} from '../src/game/registrationComps';
import { registrationHints, registrationHintsDaily } from '../src/game/registrationHints';
import { registrationBlocker, regState } from '../src/game/registrationGame';
import { addDaysISO } from '../src/engine/trainingPlan';
import { personOf } from '../src/game/person';

type Ok = (c: unknown, l: string) => void;
/** Etablierter Nationalspieler (30 Länderspiele, zuletzt 1985). */
const INTL = { intl: { caps: 30, goals: 0, last: '1985' } } as Partial<Player>;
const probe = (nat: string, overall = 60, extra: Partial<Player> = {}): Player =>
  ({ id: `probe_${nat}_${overall}`, nationality: nat, overall, age: 26, naturalPosition: 'ZM', history: { stations: [] }, ...extra }) as unknown as Player;

function countries(ok: Ok): void {
  // England
  setRegHome('ENG', 'eng');
  ok(matchForeignCap(1976) === 0 && !countsAsForeign(probe('SCO'), 1976) && !countsAsForeign(probe('IRL'), 1976) && countsAsForeign(probe('NED'), 1976),
    'England 1976: Britische Inseln einheimisch, Niederländer gesperrt');
  ok(matchForeignCap(1980) == null && !countsAsForeign(probe('NED'), 1980) && lacksWorkPermit(probe('BRA', 60), 1980) && !lacksWorkPermit(probe('BRA', 80, INTL), 1980),
    'England 1980: EG frei, Brasilianer ohne Länderspiele ohne Arbeitserlaubnis, Nationalspieler mit');
  ok(domesticRulesFor(2012, 'eng').listMax === 25 && lacksWorkPermit(probe('FRA', 60), 2022) && !lacksWorkPermit(probe('FRA', 60), 2015),
    'England 2012 Meldeliste 25, nach dem Brexit Arbeitserlaubnis auch für EU-Bürger');
  ok(!quotaRoom([], probe('BRA', 60), 1985) && quotaRoom([], probe('BRA', 85, INTL), 1985), 'KI England: ohne Arbeitserlaubnis kein Kauf');
  // Spanien
  setRegHome('ESP', 'esp');
  ok(matchForeignCap(1985) === 2 && matchForeignCap(1993) === 3, 'Spanien: 1985 zwei, 1993 drei Ausländer je Spiel');
  ok(!countsAsForeign(probe('FRA'), 2005) && countsAsForeign(probe('BRA'), 2005) && domesticRulesFor(2005, 'esp').listForeign === 3, 'Spanien 2005: EU frei, drei Nicht-EU-Plätze');
  ok(countsAsForeign(probe('POL'), 2000) && !countsAsForeign(probe('POL'), 2005), 'Spanien: Pole zählt bis zur EU-Erweiterung 2004');
  ok(!countsAsForeign(probe('SEN'), 2008) && countsAsForeign(probe('SEN'), 2005), 'Spanien: Cotonou ab 2007');
  ok(quotaFor(2005).foreign === 4, `KI Spanien 2005: höchstens ${quotaFor(2005).foreign} Nicht-EU unter Vertrag`);
  ok(countsAsForeign(probe('BRA', 60, { nationality2: 'ITA' } as Partial<Player>), 2005) === false, 'Spanien: zweiter EU-Pass befreit');
  // Italien, Frankreich, Schweiz
  setRegHome('ITA', 'ita');
  ok(matchForeignCap(1978) === 0 && matchForeignCap(1981) === 1 && matchForeignCap(1984) === 2 && matchForeignCap(1990) === 3, 'Italien: 0 → 1980 1 → 1982 2 → 1988 3');
  ok(domesticRulesFor(2005, 'ita').signNonEU === 2 && domesticRulesFor(2016, 'ita').listLocal?.[1] === 4, 'Italien: Kontingent 2003, Meldeliste 2015');
  setRegHome('FRA', 'fra');
  ok(!countsAsForeign(probe('CMR'), 2003) && countsAsForeign(probe('BRA'), 2003) && domesticRulesFor(2003, 'fra').listForeign === 4, 'Frankreich 2003: vier Nicht-EU, Kameruner frei (Cotonou)');
  setRegHome('SUI', 'sui');
  ok(countsAsForeign(probe('GER'), 1998) && !countsAsForeign(probe('GER'), 2003), 'Schweiz: Deutscher zählt 1998, frei ab 2002');
  // Rückfall
  setRegHome('POL', 'pol');
  ok(matchForeignCap(1980) === 0 && matchForeignCap(1992) === 3 && !countsAsForeign(probe('GER'), 2006) && countsAsForeign(probe('BRA'), 2006), 'Rückfall Polen: Ostblock 0, 1992 drei, EU ab 2004');
  setRegHome('TUR', 'tur');
  ok(matchForeignCap(1985) === 2 && matchForeignCap(2005) === 5 && countsAsForeign(probe('GER'), 2005), 'Rückfall Türkei: 2, außerhalb der EU 2005 fünf');
  setRegHome('GER', 'ger');
  ok(matchForeignCap(1980) === 2, 'zurück auf Deutschland');
}

function competitions(g: Game, ok: Ok): void {
  const me = g.clubs[g.managedClubId];
  const s = regState(g);
  delete s.league; s.hints = {};
  const dl = compDeadline(g, 'league');
  ok(!!dl && dl < (g.fixtures.filter((m) => m.homeClubId === me.id || m.awayClubId === me.id).map((m) => m.date).sort()[0] ?? ''), `Liga-Frist ${dl} vor dem ersten Spiel`);
  ok(!leagueConfirmed(g) && regRows(g)[0].status === 'offen', 'Liga: Status offen');
  ok(leagueRegistered(g).length === me.playerIds.length, 'Deutschland: Vorschlag = ganzer Kader');
  // Hinweis: Frist läuft ab (eine Woche vorher), kein zweites Mal
  const before = addDaysISO(dl!, -3);
  const n0 = personOf(g).messages.length;
  registrationHintsDaily(g, before);
  registrationHintsDaily(g, addDaysISO(before, 1));
  const hints = personOf(g).messages.slice(0, personOf(g).messages.length - n0);
  ok(hints.length === 1 && /Frist/.test(hints[0].bodyText), `Hinweis „Frist läuft ab“ genau einmal (${hints.length})`);
  // Frist: Trainerteam meldet
  regCompsDaily(g, dl!);
  ok(leagueConfirmed(g) && s.league?.auto && regRows(g)[0].statusText.includes('Trainerteam'), 'Zur Frist meldet das Trainerteam');
  // Popup-Logik: abwählen, speichern, Engine filtert
  const keep = leagueRegistered(g).slice(0, 14);
  ok(compSave(g, 'league', keep) === null, 'Popup: verkleinerte Liste gespeichert (Frist offen)');
  setLeagueLists({ [me.id]: keep });
  const lu = resolveLineup(me, g.players, false, 3, { year: 1975, league: true });
  ok(lu.xi.every((x) => keep.includes(x.p.id)) && lu.bench.every((p) => keep.includes(p.id)), 'Liga: nur Gemeldete in Startelf und Bank');
  setLeagueLists({});
  // Nach der Frist außerhalb des Fensters: kein Profi nachmeldbar
  const sept = `${g.season.slice(0, 4)}-10-05`;
  const real = g.calendar.currentDate;
  g.calendar.currentDate = sept;
  const extra = me.playerIds.find((id) => !keep.includes(id) && !(g.players[id].age <= 21))!;
  ok(!!compSave(g, 'league', [...keep, extra]), 'Oktober: Nachmeldung eines Profis gesperrt');
  g.calendar.currentDate = real;
  // Hinweis Torhüter: ein Torhüter weniger im Kader
  const gks = me.playerIds.filter((id) => g.players[id].naturalPosition === 'TW');
  const saved = gks.map((id) => g.players[id].naturalPosition);
  gks.slice(1).forEach((id) => { g.players[id].naturalPosition = 'IV'; });
  const h = registrationHints(g, addDaysISO(dl!, -10));
  ok(h.some((x) => x.topic === 'gk:league'), 'Hinweis: zu wenig Torhüter');
  gks.forEach((id, i) => { g.players[id].naturalPosition = saved[i]; });
  // England 2012 im selben Kader: Liste 25 + Pflichtplätze, Fehler bei zu vielen
  setRegHome('ENG', 'eng');
  const season = g.season; (g as { season: string }).season = '2012/13';
  const sug = suggestLeagueList(g);
  const chk = checkLeagueList(g, sug);
  ok(chk.ok && chk.effMax != null && chk.effMax <= 25, `England 2012: Vorschlag gültig (${chk.count}/${chk.effMax})`);
  const allIds = me.playerIds.filter((id) => !(g.players[id].age <= 21));
  const bad = checkLeagueList(g, allIds);
  ok(allIds.length <= (bad.effMax ?? 99) || (!bad.ok && bad.counters.find((c) => c.key === 'size')?.ok === false), `England 2012: ${allIds.length} Spieler → Zähler rot`);
  setRegHome('ESP', 'esp'); (g as { season: string }).season = '2005/06';
  const ps = me.playerIds.slice(0, 5).map((id) => g.players[id]);
  const nats = ps.map((p) => p.nationality);
  ps.forEach((p) => { p.nationality = 'BRA'; });
  const esp = checkLeagueList(g, me.playerIds);
  ok(!esp.ok && esp.counters.find((c) => c.key === 'foreign')?.value === '5 / 3', 'Spanien 2005: 5 Nicht-EU auf der Liste → Verstoß');
  ok(suggestLeagueList(g).filter((id) => g.players[id].nationality === 'BRA').length === 3, 'Spanien: Vorschlag nimmt drei Nicht-EU');
  const hintsEsp = registrationHints(g, `2005-08-01`);
  ok(hintsEsp.some((x) => x.topic === 'foreign:league'), 'Hinweis: zu viele Nicht-EU-Spieler zum Melden');
  ps.forEach((p, i) => { p.nationality = nats[i]; });
  setRegHome('ITA', 'ita');
  const far = { ...g.players[me.playerIds[0]], id: 'probe_far', clubId: 'w_bra', nationality: 'ARG', overall: 80 } as Player;
  ok(registrationBlocker(g, far) === null, 'Italien 2005: Nicht-EU-Spieler verhandelbar, solange Kontingent frei');
  (g as { season: string }).season = season;
  setRegHome('GER', 'ger');
  // Europapokal-Zähler ohne Teilnahme berechenbar
  ok(compCheck(g, 'euro', compSuggest(g, 'euro')).counters.length > 0, 'Europapokal-Zähler ohne UI');
}

export function runAbroadChecks(g: Game, ok: Ok): void {
  countries(ok);
  competitions(g, ok);
}
