// Teil von `npm run test:registration`: Arbeitserlaubnis je Epoche (engine/workPermit.ts) mit
// Grenzfällen, Ausnahmeprüfung/Panel, Punktesystem ab 2021 (auch EU-Bürger), ESC ab 2023,
// Schottland, Mindestgehalt Niederlande; Aufzeichnung der Pflichtländerspiele (intlRecord.ts),
// „Erlaubnis gilt im Land“ und Vermerk beim Wechsel.
import type { Game } from '../src/game/state';
import type { Player } from '../src/types';
import { decidePermit, gbePoints, type PermitFacts } from '../src/engine/workPermit';
import { lacksWorkPermit, needsWorkPermit, setRegHome, workPermitOf } from '../src/engine/registration';
import { intlShare, noteIntlMatch } from '../src/game/national/intlRecord';
import { notePermitTransfer } from '../src/game/workPermitFacts';
import { bindRegistration } from '../src/game/registrationGame';
import { domesticRulesFor } from '../src/data/registrationRules';

type Ok = (c: unknown, l: string) => void;
const F = (x: Partial<PermitFacts> = {}): PermitFacts => ({
  nat: 'BRA', rank: 24, comp: 16, apps: 0, months: 24, est: false, caps: 0, age: 26, club: 'Testverein', band: 6, minutes: 0.5,
  cc: 0, ccStage: 0, finish: 'mid', feePct: 0.3, wagePct: 0.3, wageRatio: 1, escUsed: 0, escMax: 4, ...x,
});

function rules(ok: Ok): void {
  // 1978–1998: etablierter Nationalspieler
  ok(decidePermit('uk78', F({ apps: 8 }), 1985).ok, '1985: Stammspieler (8 von 16 = 50 %) – Erlaubnis');
  ok(!decidePermit('uk78', F({ apps: 7, caps: 12 }), 1985).ok, '1985: 7 von 16, 12 Länderspiele – keine Erlaubnis');
  ok(decidePermit('uk78', F({ apps: 2, caps: 30 }), 1985).ok, '1985: 30 Länderspiele, zuletzt dabei – Erlaubnis');
  ok(!decidePermit('uk78', F({ apps: 0, caps: 40 }), 1985).ok, '1985: 40 Länderspiele, aber nicht mehr nominiert – keine');
  ok(decidePermit('uk78', F({ apps: 1, feePct: 0.95 }), 1985).route === 'panel', '1985: Spitzentransfer mit Länderspiel – Ausnahme');
  // 1999–2014: 75 %, Top 70 (im Spiel Platz 54)
  ok(decidePermit('uk99', F({ apps: 12 }), 2005).route === 'auto', '2005: 12 von 16 (75 %), Platz 24 – automatisch');
  ok(!decidePermit('uk99', F({ apps: 11 }), 2005).ok, '2005: 11 von 16 (69 %) – keine Erlaubnis');
  ok(!decidePermit('uk99', F({ apps: 16, rank: 55 }), 2005).ok, '2005: alle Spiele, aber Platz 55 (≈ FIFA 72) – keine');
  ok(decidePermit('uk99', F({ apps: 16, rank: 54 }), 2005).ok, '2005: Platz 54 (≈ FIFA 70) – Erlaubnis');
  const ap = decidePermit('uk99', F({ apps: 4, feePct: 0.8, wagePct: 0.8 }), 2005);
  ok(ap.ok && ap.route === 'panel' && ap.points === 6, `2005: Panel mit Ablöse + Gehalt im oberen Viertel (${ap.points} Punkte)`);
  ok(!decidePermit('uk99', F({ apps: 4, feePct: 0.8 }), 2005).ok, '2005: Panel nur 3 Punkte – keine');
  ok(decidePermit('uk99', F({ apps: 4, feePct: 0.8, band: 1, minutes: 0.85 }), 2005).points === 4, '2005: + Stammspieler Spitzenliga = 4 Punkte – Erlaubnis');
  // 2015–2020: Ranggruppen
  ok(decidePermit('fa15', F({ rank: 8, apps: 5 }), 2017).ok && !decidePermit('fa15', F({ rank: 8, apps: 4 }), 2017).ok, '2017: Top 10 – 5/16 (31 %) ja, 4/16 (25 %) nein');
  ok(decidePermit('fa15', F({ rank: 15, apps: 8 }), 2017).ok && !decidePermit('fa15', F({ rank: 15, apps: 7 }), 2017).ok, '2017: Platz 11–20 – 50 % ja, 44 % nein');
  ok(decidePermit('fa15', F({ rank: 25, apps: 10 }), 2017).ok && !decidePermit('fa15', F({ rank: 25, apps: 9 }), 2017).ok, '2017: Platz 21–30 – 63 % ja, 56 % nein');
  ok(decidePermit('fa15', F({ rank: 40, apps: 12 }), 2017).ok && !decidePermit('fa15', F({ rank: 40, apps: 11 }), 2017).ok, '2017: Platz 31–50 – 75 % ja, 69 % nein');
  ok(!decidePermit('fa15', F({ rank: 46, apps: 16 }), 2017).ok, '2017: außerhalb der Top 50 (≈ FIFA 54) keine automatische Erlaubnis');
  ok(decidePermit('fa15', F({ rank: 46, apps: 16, feePct: 0.9, wagePct: 0.6 }), 2017).route === 'panel', '2017: Exceptions Panel (5 Punkte) – Erlaubnis');
  // ab 2021: Punktesystem
  ok(decidePermit('gbe21', F({ rank: 5, apps: 5, band: 6 }), 2022).route === 'auto', '2022: Top 10, 31 % – Auto-Pass');
  const big = gbePoints(F({ rank: 60, apps: 0, band: 1, minutes: 0.85, cc: 1, ccStage: 5, finish: 'cc1g' }));
  ok(big.pts === 42, `2022: Stammspieler Band 1 mit Champions League (${big.pts} Punkte, erwartet 11+9+5+5+12)`);
  const mid = F({ rank: 60, apps: 0, band: 4, minutes: 0.85 });
  ok(gbePoints(mid).pts === 11, `2022: Stammspieler Band 4 (${gbePoints(mid).pts} Punkte)`);
  ok(decidePermit('gbe21', { ...mid, feePct: 0.8 }, 2021).route === 'panel', 'Sommer 2021: 11 Punkte + hoher Marktwert – Panel: Erlaubnis');
  ok(!decidePermit('gbe21', { ...mid, feePct: 0.8 }, 2022).ok, '2022: Exceptions Panel abgeschafft – 11 Punkte reichen nicht');
  ok(!decidePermit('gbe21', mid, 2022).ok, '2022: 11 Punkte ohne besondere Umstände – keine');
  ok(gbePoints(F({ rank: 60, band: 3, minutes: 0.95 })).pts === 16 && decidePermit('gbe21', F({ rank: 60, band: 3, minutes: 0.95 }), 2022).route === 'points', '2022: Stammspieler Band 3 (8 + 8 = 16) – Erlaubnis');
  ok(gbePoints(F({ rank: 60, band: 3, minutes: 0.85 })).pts === 15, '2022: Band 3, 85 % Minuten = genau 15 Punkte');
  ok(!decidePermit('gbe21', F({ rank: 60, band: 3, minutes: 0.75, feePct: 0.3 }), 2022).ok, '2022: 14 Punkte ohne Panel-Grund – keine');
  ok(decidePermit('gbe21', mid, 2024).route === 'esc', '2024: 11 Punkte – ESC-Platz');
  ok(!decidePermit('gbe21', { ...mid, escUsed: 4 }, 2024).ok, '2024: alle vier ESC-Plätze belegt – keine');
  ok(!decidePermit('gbe21', F({ rank: 60, band: 6, minutes: 0.06, apps: 0 }), 2024).ok, '2024: Ersatzspieler Band 6 – nicht ESC-berechtigt');
  // Schottland ab 2021
  const sc = F({ rank: 25, apps: 7, band: 6, minutes: 0.85 });
  ok(!gbePoints(sc, true).auto && gbePoints(sc, true).pts === 12, `Schottland 2022: 44 % bei Platz 25 kein Auto-Pass, ${gbePoints(sc, true).pts} Punkte`);
  ok(decidePermit('sfa21', sc, 2022).route === 'panel' && !decidePermit('gbe21', sc, 2022).ok, 'Schottland: Ermessens-Panel ab 10 Punkten – England nicht');
  ok(decidePermit('sfa21', F({ rank: 15, apps: 5 }), 2022).route === 'auto' && decidePermit('gbe21', F({ rank: 15, apps: 5 }), 2022).route !== 'auto', 'Schottland: Platz 11–20 schon ab 30 % automatisch');
  // Mindestgehalt Niederlande
  ok(decidePermit('wageNL', F({ wageRatio: 1.6 }), 2010).ok && !decidePermit('wageNL', F({ wageRatio: 1.4 }), 2010).ok && decidePermit('wageNL', F({ wageRatio: 0.8, age: 20 }), 2010).ok, 'Niederlande: 150 % des Ligaschnitts, 19/20 Jahre die Hälfte');
}

function inGame(g: Game, ok: Ok): void {
  bindRegistration(g); // Fakten aus dem Spielstand (game/workPermitFacts.ts)
  setRegHome('ENG', 'eng');
  const base = { age: 29, overall: 60, naturalPosition: 'ZM', history: { stations: [] }, development: { basePotential: 60 }, contract: {} };
  const p = (id: string, nat: string, clubId: string) => ({ ...base, id, nationality: nat, clubId }) as unknown as Player;
  ok(domesticRulesFor(1999, 'eng').permitRule === 'uk99' && domesticRulesFor(2015, 'eng').permitRule === 'fa15' && domesticRulesFor(2021, 'eng').permitRule === 'gbe21' && domesticRulesFor(2021, 'sco').permitRule === 'sfa21', 'Epochen der Regel England/Schottland');
  ok(needsWorkPermit(p('a', 'FRA', ''), 2022) && !needsWorkPermit(p('b', 'FRA', ''), 2015) && !needsWorkPermit(p('c', 'IRL', ''), 2022), 'EU-Bürger brauchen erst ab 2021 eine Erlaubnis, Iren nie');
  const own = g.clubs[g.managedClubId];
  const inLand = p('perm_in', 'BRA', own.id);
  ok(!lacksWorkPermit(inLand, 2005) && workPermitOf(inLand, 2005).route === 'held', 'Spieler eines Vereins im Land hat die Erlaubnis');
  ok(lacksWorkPermit(inLand, 2005, { ignoreHeld: true }), '… neu geprüft (Startkader) ohne Länderspiele: keine');
  // Aufzeichnung: 16 Pflichtspiele in zwei Jahren, davon 12 mit dem Spieler
  const gg = g as Game & { permitIntl?: unknown };
  delete gg.permitIntl;
  const dates: string[] = [];
  for (let i = 0; i < 16; i++) dates.push(new Date(Date.UTC(1973, 8, 1) + i * 45 * 864e5).toISOString().slice(0, 10));
  dates.forEach((d, i) => noteIntlMatch(g, 'URU', d, i % 4 === 3 ? ['x'] : ['perm_rec', 'x']));
  const last = dates[dates.length - 1];
  const sh = intlShare(g, 'URU', 'perm_rec', last, 24);
  ok(sh.comp === 16 && sh.apps === 12, `Aufzeichnung: ${sh.apps} von ${sh.comp} Pflichtspielen`);
  const later = new Date(Date.UTC(1976, 6, 1)).toISOString().slice(0, 10);
  noteIntlMatch(g, 'URU', later, ['x']);
  const sh2 = intlShare(g, 'URU', 'perm_rec', later, 24);
  ok(sh2.comp < 17 && sh2.apps < 12 && sh2.apps >= 0, `Termine älter als zwei Jahre fallen heraus (${sh2.apps}/${sh2.comp})`);
  delete gg.permitIntl;
  // Vermerk beim Wechsel aus dem Ausland (Regel 1985: Nationalspieler)
  const season = g.season; (g as { season: string }).season = '1985/86';
  const star = { ...p('perm_star', 'BRA', 'w_bra_test'), intl: { caps: 40, goals: 3, last: String(g.calendar.currentDate.slice(0, 4)) } } as unknown as Player;
  notePermitTransfer(g, star, 'w_bra_test', own.id, '1985-07-15');
  if (!star.permit) console.log('  Erlaubnis:', JSON.stringify(workPermitOf(star, 1985, { ignoreHeld: true, seller: 'w_bra_test' })));
  ok(star.permit?.y === 1985 && star.permit.c === own.id, `Wechsel ins Land: Erlaubnis vermerkt (${star.permit?.t ?? '–'})`);
  (g as { season: string }).season = season;
  setRegHome('GER', 'ger');
  ok(!needsWorkPermit(p('d', 'BRA', ''), 2005), 'Deutschland: keine Arbeitserlaubnis');
}

export function runPermitChecks(g: Game, ok: Ok): void {
  rules(ok);
  inGame(g, ok);
}
