// =============================================================================
// MEHRHEITSEIGNER (Wunsch Pascal 11/2026: „Mehrheitseigner können Probleme verursachen“)
// -----------------------------------------------------------------------------
// Ohne 50+1-Regel (data/ownershipRules.ts, z. B. England/Italien ab 1981, Spanien ab 1992)
// darf der Investor über 50 % der Profi-Gesellschaft kaufen. Ab dann bestimmt er mit –
// wie in echt bei Eigentümern, die Trainer feuern lassen, Stars fordern oder Geld abziehen.
// Art fest aus dem Namen (kein Zufall im Spielstand):
//   rendite   – Renditeinvestor: will Gewinn, drängt auf Sparkurs bei Gehältern.
//   maezen    – Mäzen: will Erfolg, schießt bei guter Laune Kapital nach.
//   spekulant – Spekulant: will Wertsteigerung, verlangt Gewinn und Gehaltsdisziplin.
// Ablauf (`majorityOwnerDaily` aus day.ts):
//   • 1. des Monats (außer Juli): Reaktion auf die bisherige Zufriedenheit, danach zieht sie zum
//     Zielwert aus Tabellenplatz gegen das Saisonziel und Finanzlage; unter 35 mischt er sich ein (Vorstandsvertrauen −4,
//     höchstens alle 60 Tage), unter 20 kürzt er die Transfermittel um 25 % (einmal je
//     Saison); ein zufriedener Mäzen (≥ 75) gibt einmal je Saison eine Kapitalspritze.
//   • 1. August: Forderung der Saison (Platz / Gewinn / Gehaltssumme −10 %).
//   • 29. Juni: Prüfung. Erfüllt → Zufriedenheit +15, Vertrauen +5. Verfehlt → −20, Vertrauen
//     −8, Verwarnung; zwei in Folge = Ultimatum, drei = er fordert Gesellschafterdarlehen
//     zurück (Buchung −8 % des Umsatzes) und der Vorstand steht vor dir als Manager auf
//     der Kippe (Vertrauen höchstens 18 → zum Saisonwechsel Transfermittel halbiert, Budget knapp).
// Rückkauf unter 50 % beendet alles (Zustand wird gelöscht). Nur der eigene Verein.
// =============================================================================
import type { Club, MajorityOwnerState, OwnerDemand, OwnerKind } from '../types';
import type { Game } from './state';
import { economyScale, formatMoney, yearOf } from '../engine/economy';
import { lastRevenue } from '../engine/clubEconomy';
import { book, totalExpense, totalIncome, weeklyWageBill } from '../engine/finances';
import { makeMessage, pushMessage } from '../engine/messages';
import { hashStr } from '../engine/leagues';
import { goalOf } from './dressingRoomGame';
import { personOf } from './person';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
export const MAJORITY_AT = 50;
const MEDDLE_GAP_DAYS = 60;

export const OWNER_KIND_LABEL: Record<OwnerKind, string> = { rendite: 'Renditeinvestor', maezen: 'Mäzen', spekulant: 'Spekulant' };
const OWNER_KIND_TEXT: Record<OwnerKind, string> = {
  rendite: 'will Gewinn sehen und achtet auf jede Gehaltserhöhung',
  maezen: 'will Erfolg und Schlagzeilen – läuft es, gibt er Geld nach',
  spekulant: 'will den Wert der Anteile steigern und hält die Kosten knapp',
};

export const isMajority = (club: Club): boolean => (club.corporate?.investorShare ?? 0) > MAJORITY_AT;
export const ownerOf = (club: Club): MajorityOwnerState | undefined => (isMajority(club) ? club.corporate?.owner : undefined);
export function ownerKindFor(name: string): OwnerKind {
  return (['rendite', 'maezen', 'spekulant'] as const)[hashStr(name) % 3];
}

function say(g: Game, from: string, subject: string, shortText: string, bodyText: string) {
  pushMessage(personOf(g).messages, makeMessage({ date: g.calendar.currentDate, category: 'board', from, subject, shortText, bodyText }));
}

const dayDiff = (a: string, b: string) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000);

/** Abstand zum Saisonziel (positiv = schlechter als verlangt); null vor dem 5. Ligaspiel. */
function goalGap(g: Game, club: Club): number | null {
  const goal = goalOf(g, club);
  return goal && goal.played >= 5 ? goal.pos - goal.expected : null;
}

/** Zielwert der Zufriedenheit aus Tabelle und Finanzen, je nach Art des Eigners. */
export function ownerTarget(g: Game, club: Club, kind: OwnerKind): number {
  const gap = goalGap(g, club) ?? 0;
  const fin = club.finances;
  const result = totalIncome(fin) - totalExpense(fin);
  const sport = kind === 'maezen' ? -6 * Math.max(0, gap) + 4 * Math.max(0, -gap) : -3 * Math.max(0, gap) + 2 * Math.max(0, -gap);
  const money = (fin.balance < 0 ? (kind === 'maezen' ? -6 : -15) : 0) + (result < 0 ? (kind === 'maezen' ? -2 : -10) : kind === 'maezen' ? 0 : 6);
  return clamp(60 + sport + money, 0, 100);
}

function newDemand(g: Game, club: Club, o: MajorityOwnerState): OwnerDemand {
  const goal = goalOf(g, club);
  const size = g.table.rows.length || 18;
  const exp = goal?.expected ?? Math.round(size / 2);
  if (o.kind === 'maezen') return { kind: 'platz', season: g.season, target: clamp(exp - 1, 1, size) };
  if (o.kind === 'rendite') return { kind: 'gewinn', season: g.season, target: 0 };
  return { kind: 'sparkurs', season: g.season, target: Math.round(weeklyWageBill(club, g.players) * 0.9) };
}

export function demandText(d: OwnerDemand): string {
  if (d.kind === 'platz') return `mindestens Platz ${d.target} in der Liga`;
  if (d.kind === 'gewinn') return 'die Saison mit Gewinn abschließen';
  return 'Gehaltssumme bis Saisonende um 10 % senken';
}

function demandMet(g: Game, club: Club, d: OwnerDemand): boolean {
  if (d.kind === 'platz') { const goal = goalOf(g, club); return !!goal && goal.pos <= d.target; }
  if (d.kind === 'gewinn') return totalIncome(club.finances) - totalExpense(club.finances) >= 0;
  return weeklyWageBill(club, g.players) <= d.target;
}

function ensureOwner(g: Game, club: Club): MajorityOwnerState {
  const corp = club.corporate!;
  if (corp.owner) return corp.owner;
  const name = corp.investorName ?? 'Investor';
  const kind = ownerKindFor(name);
  corp.owner = { kind, mood: 60, since: g.calendar.currentDate, strikes: 0 };
  say(g, 'Vorstand', `${name} ist jetzt Mehrheitseigner (${corp.investorShare} %)`, `${OWNER_KIND_LABEL[kind]} – er ${OWNER_KIND_TEXT[kind]}.`,
    `Mit ${corp.investorShare} % hält ${name} die Mehrheit an der Profi-Gesellschaft. Der Verein kann ihn nicht mehr überstimmen. `
    + `${name} gilt als ${OWNER_KIND_LABEL[kind]}: er ${OWNER_KIND_TEXT[kind]}. Zu jeder Saison stellt er eine Forderung; `
    + 'wird sie verfehlt, wächst der Druck auf Vorstand und Manager – nach zwei Verfehlungen in Folge stellt er ein Ultimatum, '
    + 'nach der dritten zieht er Geld ab. Ist er unzufrieden, mischt er sich ein und kürzt die Transfermittel. '
    + 'Zurückkaufen lassen sich die Anteile unter Finanzen › Kredite (Rechtsform & Anteile).');
  return corp.owner;
}

function monthly(g: Game, club: Club, o: MajorityOwnerState, today: string, name: string): void {
  const year = yearOf(today);
  const month = Number(today.slice(5, 7));
  if (month === 8 && o.demand?.season !== g.season) {
    o.demand = newDemand(g, club, o);
    say(g, name, `Forderung des Mehrheitseigners: ${demandText(o.demand)}`, `Prüfung zum Saisonende. Verwarnungen bisher: ${o.strikes}.`,
      `${name} erwartet für die Saison ${g.season}: ${demandText(o.demand)}. Am Saisonende wird abgerechnet – `
      + (o.strikes >= 1 ? `nach der letzten Verfehlung ist die Geduld knapp (${o.strikes} Verwarnung${o.strikes > 1 ? 'en' : ''}).` : 'erfüllst du sie, stärkt er dir den Rücken.'));
  }
  if (o.mood < 35 && (!o.meddled || dayDiff(o.meddled, today) >= MEDDLE_GAP_DAYS)) {
    o.meddled = today;
    club.boardConfidence = clamp((club.boardConfidence ?? 60) - 4, 0, 100);
    const what = o.kind === 'maezen' ? 'verlangt öffentlich einen Star-Transfer und stellt die Aufstellung infrage'
      : o.kind === 'rendite' ? 'fordert Gehaltskürzungen und will jede Vertragsverlängerung sehen'
        : 'drängt darauf, Leistungsträger mit Gewinn zu verkaufen';
    say(g, name, `${name} mischt sich ein`, `Zufriedenheit ${o.mood}. Vorstandsvertrauen −4.`,
      `${name} ${what}. Der Vorstand gerät unter Druck (Vertrauen −4, jetzt ${club.boardConfidence}). Bessere Ergebnisse und ein Plus in der Kasse beruhigen ihn.`);
  }
  if (o.mood < 20 && o.cutSeason !== g.season) {
    o.cutSeason = g.season;
    const before = club.finances.transferBudget;
    club.finances.transferBudget = Math.round((before * 0.75) / 1000) * 1000;
    say(g, name, `${name} kürzt die Transfermittel`, 'Transferbudget −25 %.',
      `Unzufrieden mit der Entwicklung zieht ${name} Geld aus dem Etat ab: Das Transferbudget sinkt um ein Viertel `
      + `(${formatMoney(Math.round((before - club.finances.transferBudget) * economyScale(year)), year)}).`);
  }
  if (o.kind === 'maezen' && o.mood >= 75 && o.boostSeason !== g.season && (month >= 8 || month === 1)) {
    o.boostSeason = g.season;
    const amt = Math.round((lastRevenue(club, year) * 0.05) / 10000) * 10000;
    if (amt > 0) {
      book(club.finances, today, amt, 'other', `Kapitalspritze von ${name}`, true);
      club.finances.transferBudget = Math.round((club.finances.transferBudget + amt / economyScale(year)) / 1000) * 1000;
      say(g, name, `Kapitalspritze: ${formatMoney(amt, year)}`, 'Mehr Geld für Transfers.',
        `${name} ist begeistert und schießt ${formatMoney(amt, year)} nach – der Betrag kommt ins Transferbudget.`);
    }
  }
  // Erst reagieren (Laune des Vormonats), dann zum neuen Zielwert ziehen.
  o.mood = Math.round(o.mood + (ownerTarget(g, club, o.kind) - o.mood) * 0.35);
}

function seasonEnd(g: Game, club: Club, o: MajorityOwnerState, today: string, name: string): void {
  const d = o.demand;
  if (!d || d.season !== g.season) return;
  o.demand = undefined;
  const year = yearOf(today);
  if (demandMet(g, club, d)) {
    o.mood = clamp(o.mood + 15, 0, 100);
    o.strikes = Math.max(0, o.strikes - 1);
    club.boardConfidence = clamp((club.boardConfidence ?? 60) + 5, 0, 100);
    say(g, name, `${name} ist zufrieden`, `Forderung erfüllt: ${demandText(d)}.`,
      `Die Forderung der Saison ist erfüllt (${demandText(d)}). ${name} stärkt dem Vorstand den Rücken (Vertrauen +5).`);
    return;
  }
  o.mood = clamp(o.mood - 20, 0, 100);
  o.strikes += 1;
  club.boardConfidence = clamp((club.boardConfidence ?? 60) - 8, 0, 100);
  if (o.strikes >= 3) {
    const amt = Math.round((lastRevenue(club, year) * 0.08) / 10000) * 10000;
    book(club.finances, today, -amt, 'other', `${name} fordert Gesellschafterdarlehen zurück`, true);
    club.boardConfidence = Math.min(club.boardConfidence ?? 60, 18);
    o.strikes = 1;
    say(g, name, `${name} zieht Geld ab: ${formatMoney(amt, year)}`, 'Dritte Verfehlung – der Vorstand stellt dich infrage.',
      `Zum dritten Mal in Folge verfehlt (${demandText(d)}). ${name} fordert Gesellschafterdarlehen über ${formatMoney(amt, year)} zurück. `
      + `Im Aufsichtsrat wird offen über deine Zukunft als Manager gesprochen: Das Vorstandsvertrauen fällt auf ${club.boardConfidence} – `
      + 'die Transfermittel werden halbiert, das nächste Budget fällt knapp aus.');
    return;
  }
  say(g, name, o.strikes >= 2 ? `Ultimatum von ${name}` : `${name} ist verärgert`, `Forderung verfehlt: ${demandText(d)}. Verwarnung ${o.strikes} von 3.`,
    `Die Forderung der Saison wurde verfehlt (${demandText(d)}). Vorstandsvertrauen −8. `
    + (o.strikes >= 2 ? `Das ist die zweite Verfehlung in Folge: ${name} stellt ein Ultimatum. Wird auch die nächste Forderung verfehlt, zieht er Geld ab und stellt deine Position offen infrage.`
      : 'Eine weitere Verfehlung, und er stellt ein Ultimatum.'));
}

/** Täglich aus day.ts (billig: nur am Monatsersten und am 29.6. etwas zu tun). */
export function majorityOwnerDaily(g: Game, today: string): void {
  const club = g.clubs[g.managedClubId];
  const corp = club?.corporate;
  if (!corp) return;
  if (!isMajority(club)) { if (corp.owner) corp.owner = undefined; return; }
  const o = ensureOwner(g, club);
  const name = corp.investorName ?? 'Investor';
  if (today.slice(5) === '06-29') seasonEnd(g, club, o, today, name);
  else if (today.slice(8) === '01' && today.slice(5, 7) !== '07') monthly(g, club, o, today, name);
}
