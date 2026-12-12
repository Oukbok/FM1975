// =============================================================================
// AUFGABEN AN MITARBEITER — die Arbeit selbst (Einstellungen: game/delegation.ts)
// -----------------------------------------------------------------------------
// Täglich aus game/day.ts (`delegationDaily`, vor den Vertragserinnerungen):
//   • Freundschaftsspiele: montags; in den fünf Wochen vor dem ersten Pflichtspiel
//     nach einer Pause (≥ 20 Tage) plant der Co-Trainer bis zu drei Testspiele.
//   • Verträge: 2.1., 1.3., 1.4. – Verhandlungstisch wie bei dir (submitRenewal),
//     ohne Zusagen; Obergrenze und Einstiegsgebot hängen von seiner Eignung ab.
//   • A-Jugend: 1.10., 1.2., 15.4. Folgeverträge; Angebote anderer Vereine sofort.
// Jede Runde endet mit einem Bericht der Person im Newscenter.
// =============================================================================
import { asStaff } from './managerSkills/effects';
import { addDaysUTC } from '../data/activities';
import type { ContractTerms } from '../engine/contractNegotiation';
import { seasonEndYear } from '../engine/contractTalks';
import { makeMessage, pushMessage } from '../engine/messages';
import type { StaffMember } from '../engine/staffPeople';
import type { Player } from '../types';
import { fmtDay, fmtWage } from '../ui/format';
import { busyDays, FORMAT_LABEL, friendlyMoney, friendlyOffers, planEvent, type FriendlyDeal, type FriendlyOffer } from './calendarPlans';
import { renewalState, submitRenewal } from './contractTalk';
import { delegatedTo, taskSkill, whoLabel } from './delegation';
import { chooseEventOption } from './eventsGame';
import type { Game } from './state';
import { FOLLOW_OFFER, withoutFollowUp } from './youthFollowUp';
import { clubMgmt } from './clubMgmt';
import { personOf } from './person';

const dayMs = 86400000;
const diff = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / dayMs);
const r10 = (v: number) => Math.round(v * 10) / 10;

export function delegationDaily(g: Game, today: string): void {
  const md = today.slice(5);
  if (new Date(`${today}T00:00:00Z`).getUTCDay() === 1) {
    const co = delegatedTo(g, 'friendlies');
    if (co) try { planFriendlies(g, today, co); } catch (e) { console.warn('delegation friendlies', e); }
  }
  if (md === '01-02' || md === '03-01' || md === '04-01') {
    const sd = delegatedTo(g, 'contracts');
    if (sd) try { asStaff(() => renewContracts(g, today, sd)); } catch (e) { console.warn('delegation contracts', e); }
  }
  const jl = delegatedTo(g, 'youth');
  if (jl) {
    try {
      answerYouthOffers(g, jl);
      if (md === '10-01' || md === '02-01' || md === '04-15') youthFollowUps(g, today, jl);
    } catch (e) { console.warn('delegation youth', e); }
  }
}

// -----------------------------------------------------------------------------
// Freundschaftsspiele
// -----------------------------------------------------------------------------
/** Nächstes eigenes Pflichtspiel nach `from` und das letzte davor (Kalender + eigene Paarungen). */
function matchDates(g: Game): { dates: string[]; busy: Map<string, string> } {
  const busy = busyDays(g);
  const me = g.managedClubId;
  for (const f of g.fixtures) if ((f.homeClubId === me || f.awayClubId === me) && !busy.has(f.date)) busy.set(f.date, 'Spiel');
  const dates = new Set<string>();
  for (const [d, label] of busy) if (label === 'Ligaspiel' || label === 'Pokalspiel' || label === 'Spiel') dates.add(d);
  return { dates: [...dates].sort(), busy };
}

export function planFriendlies(g: Game, today: string, co: StaffMember): number {
  const { dates, busy } = matchDates(g);
  const next = dates.find((d) => d > today);
  if (!next || diff(today, next) < 8) return 0;
  const prev = [...dates].reverse().find((d) => d <= today) ?? addDaysUTC(today, -30);
  const gap = diff(prev, next);
  if (gap < 20) return 0; // nur echte Pausen (Sommer, Winter), keine Länderspielwochen
  // Nur die letzten fünf Wochen vor dem Spiel (keine Testspiele mitten im Urlaub).
  const from = [addDaysUTC(today, 3), addDaysUTC(prev, 4), addDaysUTC(next, -35)].sort().pop()!;
  const to = addDaysUTC(next, -4);
  if (from > to) return 0;
  const want = Math.max(1, Math.min(3, Math.floor(Math.min(gap, 35) / 9)));
  const acts = (clubMgmt(g).activities ?? []).filter((a) => a.type === 'friendly' && a.startDate > prev && a.startDate < next);
  let need = want - acts.length;
  if (need <= 0) return 0;
  // Termine: vom Spiel rückwärts, mindestens 5 Tage Abstand zu allem anderen Geplanten.
  const taken = [...acts.map((a) => a.startDate)];
  const near = (d: string) => taken.some((x) => Math.abs(diff(x, d)) < 5) || [...busy.keys()].some((x) => Math.abs(diff(x, d)) < 3);
  const used = new Set(acts.map((a) => a.plan?.oppId).filter(Boolean) as string[]);
  const offers = friendlyOffers(g).filter((o) => !used.has(o.club.id));
  const q = taskSkill(co, 'friendlies');
  const planned: string[] = [];
  for (let d = to; d >= from && need > 0; d = addDaysUTC(d, -1)) {
    if (busy.has(d) || near(d)) continue;
    const last = !taken.some((x) => x > d); // das Spiel direkt vor dem Pflichtspiel
    const o = pickOpponent(g, offers, last, q);
    if (!o) break;
    const deal = pickDeal(g, o);
    if (!deal) { offers.splice(offers.indexOf(o), 1); continue; }
    const m = friendlyMoney(g, o, deal);
    const format = last ? 'f90' : gap >= 30 ? 'f2x60' : 'f3x30';
    const label = `Testspiel gegen ${o.club.name}`;
    const err = planEvent(g, 'friendly', d, 1, 0, { oppId: o.club.id, deal, format, home: m.home, money: m.money }, label, (iso) => busy.get(iso));
    if (err) continue;
    const msg = personOf(g).messages[0];
    if (msg?.subject?.includes('eingeplant')) {
      msg.from = whoLabel(co);
      msg.bodyText = `${msg.bodyText ?? ''}\nSpielform: ${FORMAT_LABEL[format]}\n\nIch habe das Testspiel für dich angesetzt (Aufgaben › Freundschaftsspiele). Absagen kannst du es im Kalender.`;
    }
    taken.push(d); planned.push(`${fmtDay(d)}: ${label}`);
    offers.splice(offers.indexOf(o), 1);
    need--;
  }
  return planned.length;
}

/** Vor dem Pflichtspiel ein starker Gegner, sonst ein leichterer; ein schwacher Co-Trainer greift öfter daneben. */
function pickOpponent(g: Game, offers: FriendlyOffer[], last: boolean, q: number): FriendlyOffer | undefined {
  if (!offers.length) return undefined;
  const me = g.clubs[g.managedClubId].reputation;
  const score = (o: FriendlyOffer) => (last ? -Math.abs(o.strength - (me + 4)) : -Math.abs(o.strength - (me - 8)))
    + (1 - q) * ((o.club.id.length * 7 + o.strength * 13) % 11);
  return [...offers].sort((a, b) => score(b) - score(a))[0];
}

function pickDeal(g: Game, o: FriendlyOffer): FriendlyDeal | null {
  const bal = g.clubs[g.managedClubId].finances.balance;
  const ok = o.deals.map((d) => ({ d, m: friendlyMoney(g, o, d).money })).filter((x) => x.m >= 0 || -x.m <= bal * 0.1);
  return ok.sort((a, b) => b.m - a.m)[0]?.d ?? null;
}

// -----------------------------------------------------------------------------
// Verhandeln (Verlängerung und Folgevertrag) wie am Verhandlungstisch
// -----------------------------------------------------------------------------
/** Verhandelt höchstens vier Runden ohne Zusagen. Ergebnis: unterschrieben oder Grund. */
export function staffNegotiate(g: Game, p: Player, q: number): { ok: boolean; why?: string } {
  const s0 = renewalState(g, p.id);
  if (s0.blocked || !s0.d || !s0.st) return { ok: false, why: s0.blocked ?? 'will gerade nicht reden' };
  if (s0.st.status !== 'open') return { ok: false, why: 'Gespräch läuft schon' };
  const fair: ContractTerms = { ...s0.d.fair, promises: [] };
  // Gute Verhandler steigen tiefer ein und zahlen weniger drauf.
  const cap = fair.wage * (1.25 - 0.12 * q);
  let t: ContractTerms = { ...fair, wage: r10(fair.wage * (0.98 - 0.08 * q)) };
  for (let round = 0; round < 4; round++) {
    const res = submitRenewal(g, p.id, t);
    if (res.ok) return { ok: true };
    if (res.refused) return { ok: false, why: 'der Vorstand gibt das Gehalt nicht frei' };
    if (res.done) return { ok: false, why: 'er hat die Gespräche abgebrochen' };
    const ask = renewalState(g, p.id).st?.ask;
    if (!ask) break;
    const plain: ContractTerms = { ...ask, promises: [], wage: r10(ask.wage * (ask.promises.length ? 1.05 : 1)) };
    if (plain.wage > cap) return { ok: false, why: `er will ${fmtWage(ask.wage)} – mehr, als ich ausgeben wollte` };
    t = round === 0 ? { ...plain, wage: r10((t.wage + plain.wage) / 2) } : plain;
  }
  return { ok: false, why: 'keine Einigung' };
}

/** Würde der Sportdirektor ihn halten? */
export function worthKeeping(p: Player, squad: Player[]): boolean {
  const rank = [...squad].sort((a, b) => b.overall - a.overall).findIndex((x) => x.id === p.id);
  if (p.age <= 23 && p.potentialStars >= 3.5) return true;
  if (rank >= 0 && rank < 11) return p.age <= 33;
  if (rank >= 0 && rank < 18) return p.age <= 30;
  return false;
}

export function renewContracts(g: Game, today: string, sd: StaffMember): void {
  const club = g.clubs[g.managedClubId];
  const squad = club.playerIds.map((id) => g.players[id]).filter((p): p is Player => !!p && !p.isYouth);
  const endYear = seasonEndYear(today);
  const expiring = squad.filter((p) => p.contract.expiryDate <= `${endYear}-06-30` && !p.contract.preContractClubId && !p.loan && !p.retireAnnounced)
    .sort((a, b) => b.overall - a.overall);
  if (!expiring.length) return;
  const q = taskSkill(sd, 'contracts');
  const signed: string[] = [], failed: string[] = [], left: string[] = [];
  for (const p of expiring) {
    if (!worthKeeping(p, squad)) { left.push(`• ${p.fullName} (${p.naturalPosition}, ${p.age} J., Stärke ${p.overall})`); continue; }
    const r = staffNegotiate(g, p, q);
    if (r.ok) signed.push(`• ${p.fullName} – bis ${p.contract.expiryDate.slice(0, 4)}, ${fmtWage(p.contract.weeklyWage)}`);
    else failed.push(`• ${p.fullName}: ${r.why}`);
  }
  if (!signed.length && !failed.length && today.slice(5) !== '01-02') return;
  pushMessage(personOf(g).messages, makeMessage({
    date: today, category: 'contract', from: whoLabel(sd), relatedId: failed.length ? expiring[0].id : undefined,
    subject: `Verträge: ${signed.length} verlängert${failed.length ? `, ${failed.length} ohne Einigung` : ''}`,
    shortText: `Auslaufende Verträge zum 30.06.${endYear} – mein Stand.`,
    bodyText: [
      signed.length ? `Verlängert:\n${signed.join('\n')}` : '',
      failed.length ? `Ohne Einigung (du kannst selbst verhandeln):\n${failed.join('\n')}` : '',
      left.length ? `Nicht verlängert – aus meiner Sicht verzichtbar. Willst du sie halten, verhandle selbst:\n${left.join('\n')}` : '',
      'Ich verhandle ohne Zusagen und im Rahmen des Gehaltsbudgets (Trainerteam › Aufgaben).',
    ].filter(Boolean).join('\n\n'),
  }));
}

// -----------------------------------------------------------------------------
// A-Jugend: Folgeverträge und Angebote anderer Vereine
// -----------------------------------------------------------------------------
function youthWorth(g: Game, p: Player): boolean {
  const club = g.clubs[g.managedClubId];
  const pros = club.playerIds.map((id) => g.players[id]).filter((x): x is Player => !!x && !x.isYouth).map((x) => x.overall).sort((a, b) => b - a);
  const bar = (pros[17] ?? pros[pros.length - 1] ?? 55) - 5;
  return p.potentialStars >= 3 || p.overall >= bar;
}

export function youthFollowUps(g: Game, today: string, jl: StaffMember): void {
  const list = withoutFollowUp(g).sort((a, b) => b.overall - a.overall);
  if (!list.length) return;
  const q = taskSkill(jl, 'youth');
  const signed: string[] = [], failed: string[] = [], left: string[] = [];
  for (const p of list) {
    if (!youthWorth(g, p)) { left.push(`• ${p.fullName} (${p.naturalPosition}, Stärke ${p.overall})`); continue; }
    const r = staffNegotiate(g, p, q);
    if (r.ok) signed.push(`• ${p.fullName} (${p.naturalPosition}) – ab 1. Juli im Profikader, ${fmtWage(p.followUp?.wage ?? p.contract.weeklyWage)}`);
    else failed.push(`• ${p.fullName}: ${r.why}`);
  }
  if (!signed.length && !failed.length && today.slice(5) !== '10-01') return;
  pushMessage(personOf(g).messages, makeMessage({
    date: today, category: 'training', from: whoLabel(jl),
    subject: `A-Jugend: ${signed.length} Folgevertr${signed.length === 1 ? 'ag' : 'äge'}${failed.length ? `, ${failed.length} offen` : ''}`,
    shortText: 'Mein Stand beim letzten A-Jugend-Jahrgang.',
    bodyText: [
      signed.length ? `Profivertrag unterschrieben:\n${signed.join('\n')}` : '',
      failed.length ? `Noch keine Einigung:\n${failed.join('\n')}` : '',
      left.length ? `Reicht aus meiner Sicht nicht für die Profis – ich lasse sie zum 1. Juli gehen, wenn du nichts anderes entscheidest:\n${left.join('\n')}` : '',
    ].filter(Boolean).join('\n\n'),
  }));
}

/** Angebote anderer Vereine für Talente ohne Folgevertrag: halten (Vertrag) oder ziehen lassen. */
export function answerYouthOffers(g: Game, jl: StaffMember): void {
  const q = taskSkill(jl, 'youth');
  for (const m of [...personOf(g).messages]) {
    const ref = m.eventRef;
    if (!ref || ref.resolved || ref.type !== FOLLOW_OFFER || !ref.playerId) continue;
    const p = g.youthPlayers[ref.playerId] ?? g.players[ref.playerId];
    if (!p) continue;
    const keep = youthWorth(g, p);
    const r = keep ? staffNegotiate(g, p, q) : { ok: false, why: 'reicht aus meiner Sicht nicht für die Profis' };
    if (r.ok) continue; // settleFollowUpMessages hat die Nachricht erledigt
    chooseEventOption(g, m, 'let');
    m.resultText = `${whoLabel(jl)} hat entschieden: ziehen lassen (${r.why}). ${m.resultText ?? ''}`.trim();
  }
}
