// =============================================================================
// MANAGER-AUTOPILOT, Teil Kalender (tests/simManager.ts, MANAGER=1)
// -----------------------------------------------------------------------------
// Wunsch Pascal 12/2026: Die Test-Vorlagen sollen aussehen, als hätte ein Mensch
// den Verein geführt – auch im Kalender, über dieselben Funktionen wie die
// Oberfläche (game/calendarPlans.ts `planEvent`, wie Kalender › Planen):
//   • Testspiele in Sommer- und Winterpause (wie Aufgaben › Freundschaftsspiele,
//     game/delegationWork.ts `planFriendlies`, mit dem besten Co-Trainer);
//   • einmal im Jahr ein Jugendsichtungstag an einem freien Wochenende;
//   • Sommertournee, wenn eine Einladung passt und die Kasse ein Plus braucht;
//   • Weihnachtsfeier im Dezember (mittlerer Ort, Familie dabei);
//   • Teambuilding, wenn die Kabine schwächelt (höchstens einmal je Halbjahr).
// =============================================================================
import { addDaysUTC, type ActivityType } from '../src/data/activities';
import { xmasDefs } from '../src/data/clubTrips';
import { yearOf } from '../src/engine/economy';
import { busyDays, nominal, type PlanMeta, planEvent, tbIdeas, tbInHalf, youthDayInYear, YOUTH_EFFORT } from '../src/game/calendarPlans';
import { tourInSeason, tourOffers, tourOpen, tourWindow, xmasCost, xmasGate, xmasInSeason, xmasWindow } from '../src/game/clubTrips';
import { planFriendlies } from '../src/game/delegationWork';
import { closePlanResult, pendingPlanResult } from '../src/game/calendarPlanFinish';
import { ensureStaff } from '../src/game/staffGame';
import type { Game } from '../src/game/state';
import { ownCampDays, ownIndoorDays } from '../src/game/winterShared';

export const planStats = { friendlies: 0, youthDays: 0, tours: 0, xmas: 0, team: 0 };

const clubOf = (g: Game) => g.clubs[g.managedClubId];

/** Belegte Tage wie im Kalender: Pflichtspiele, Pläne, Spiele aller Wettbewerbe. */
function blockedDays(g: Game): Map<string, string> {
  const out = new Map(busyDays(g));
  for (const ev of g.calendar.events) if (ev.type === 'matchday' || ev.type === 'cup_matchday') out.set(ev.date, 'Spiel');
  const me = g.managedClubId;
  for (const m of g.fixtures) if ((m.homeClubId === me || m.awayClubId === me)) out.set(m.date, 'Spiel');
  for (const d of ownIndoorDays(g).keys()) out.set(d, 'Hallenturnier');
  for (const d of ownCampDays(g).keys()) out.set(d, 'Trainingslager');
  return out;
}

function tryPlan(g: Game, type: ActivityType, from: string, to: string, days: number, cost: number, plan: PlanMeta, label: string, weekend = false): boolean {
  const blocked = blockedDays(g);
  const near = (d: string) => [-1, 0, 1].some((k) => blocked.has(addDaysUTC(d, k)));
  for (let d = from; d <= to; d = addDaysUTC(d, 1)) {
    if (weekend && ![0, 6].includes(new Date(`${d}T00:00:00Z`).getUTCDay())) continue;
    let free = true;
    for (let i = 0; i < days; i++) if (near(addDaysUTC(d, i))) { free = false; break; }
    if (!free) continue;
    if (!planEvent(g, type, d, days, cost, plan, label, (iso) => blocked.get(iso))) return true;
  }
  return false;
}

/** Bester Co-Trainer (plant die Testspiele wie unter Aufgaben › Freundschaftsspiele). */
function bestCo(g: Game) {
  return ensureStaff(g).filter((m) => m.roleId === 'cotrainer' || m.roleId === 'cheftrainer').sort((a, b) => b.quality - a.quality)[0];
}

export function managerPlansDaily(g: Game): void {
  const club = clubOf(g);
  if (!club) return;
  const today = g.calendar.currentDate, md = today.slice(5), year = yearOf(today);
  const bal = club.finances.balance;
  // Ergebnisfenster geplanter Termine gelesen und geschlossen (wie „Schließen“ in PlanResultModal).
  for (let i = 0; i < 5 && pendingPlanResult(g); i++) closePlanResult(g);
  // Testspiele: einmal pro Woche schauen, ob in der Pause noch Termine fehlen.
  if (new Date(`${today}T00:00:00Z`).getUTCDay() === 1) {
    const co = bestCo(g);
    if (co) planStats.friendlies += planFriendlies(g, today, co);
  }
  // Jugendsichtungstag: im Februar für den Frühling planen (Wochenende ohne Spiel).
  if (md === '02-05' && !youthDayInYear(g, String(year))) {
    const effort = bal > nominal(g, YOUTH_EFFORT[2]?.costBase ?? 0) * 20 ? Math.min(2, YOUTH_EFFORT.length - 1) : 1;
    const cost = nominal(g, YOUTH_EFFORT[effort].costBase);
    if (cost < Math.max(0, bal) * 0.05 && tryPlan(g, 'youthday', `${year}-03-01`, `${year}-05-31`, 1, cost, { area: club.reputation >= 70 ? 2 : 1, ages: 'alle', effort } as PlanMeta, `Jugendsichtungstag`, true)) planStats.youthDays++;
  }
  // Sommertournee: Anfang Juli, wenn eine Einladung da ist (die mit der höchsten Gage, die noch passt).
  if (md === '07-02' && !tourInSeason(g) && tourOpen(g)) {
    const w = tourWindow(g);
    const offers = tourOffers(g).filter((o) => o.injRisk < 2).sort((a, b) => b.fee - a.fee);
    for (const o of offers.slice(0, 2)) {
      if (tryPlan(g, 'tour', addDaysUTC(today, 3) > w.from ? addDaysUTC(today, 3) : w.from, addDaysUTC(w.to, -(o.days - 1)), o.days, 0, { tourId: o.def.id, money: o.fee } as PlanMeta, `Sommertournee: ${o.name}`)) { planStats.tours++; break; }
    }
  }
  // Weihnachtsfeier: Mitte November planen, mittlerer Ort, Familie dabei (Sponsoren ab 1990).
  if (md === '11-15' && !xmasInSeason(g)) {
    const defs = [...xmasDefs(year)].sort((a, b) => a.costBase - b.costBase);
    const d = defs[Math.min(defs.length - 1, club.reputation >= 75 ? 2 : 1)];
    const guests = (year >= 1990 ? ['family', 'sponsors'] : ['family']) as Parameters<typeof xmasCost>[2];
    const cost = xmasCost(g, d, guests);
    const w = xmasWindow(g);
    if (cost < Math.max(0, bal) * 0.03 && tryPlan(g, 'xmas', w.from, w.to, 1, cost, { xmasId: d.id, guests, money: xmasGate(g, d) || undefined } as PlanMeta, `Weihnachtsfeier: ${d.label}`)) planStats.xmas++;
  }
  // Teambuilding: wenn die Kabinenstimmung absackt, ein Abend im Halbjahr.
  const mood = club.dressingRoom?.mood ?? 60;
  if (md.endsWith('-10') && mood < 45 && !tbInHalf(g, today).length) {
    const idea = tbIdeas(year)[0];
    const cost = nominal(g, idea.costBase);
    if (cost < Math.max(0, bal) * 0.02 && tryPlan(g, 'teambuilding', addDaysUTC(today, 2), addDaysUTC(today, 30), idea.days, cost, { goal: 'zusammenhalt', idea: idea.id } as PlanMeta, `Teambuilding: ${idea.label}`)) planStats.team++;
  }
}

export function managerPlansReport(): string {
  const r = `   PLANEN Testspiele ${planStats.friendlies} | Sichtungstag ${planStats.youthDays} | Tournee ${planStats.tours} | Weihnachtsfeier ${planStats.xmas} | Teambuilding ${planStats.team}`;
  planStats.friendlies = planStats.youthDays = planStats.tours = planStats.xmas = planStats.team = 0;
  return r;
}
