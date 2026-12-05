// =============================================================================
// Verletzungen aus dem Katalog (data/injuryCatalog.ts): Diagnose würfeln,
// Ausfallzeit nach Studie ziehen, Behandlung der Epoche, Rückfälle, bleibende
// Schäden. Alle Stellen, an denen sich ein Spieler verletzt (Spiel, Training,
// Trainingslager, Halle, Nationalmannschaft), erzeugen ihre Verletzung hier.
// =============================================================================
import { INJURY_BY_ID, INJURY_DEFS, careOptions, eraFrequency, type InjuryDef, type Treatment } from '../data/injuryCatalog';
import type { Injury, InjurySeverity, Player } from '../types';
import { refreshOverall } from './development';
import { seqId } from './idSeq';

export type InjuryCtx = 'match' | 'training';
type Rng = () => number;

/**
 * Häufigkeit (Wunsch Pascal 12/2026: echt wie in den Studien [E11]): 27,5 Verletzungen
 * je 1000 Spielstunden, 4,1 je 1000 Trainingsstunden. Im UEFA-Bericht 2013/14 trainiert
 * ein Verein 213 Einheiten je Saison zu ≈ 1,4 h; im Spiel wird an 260 Werktagen gewürfelt
 * → 4,1/1000 × 1,4 × 213/260 ≈ 0,47 % je Spieler und Trainingstag.
 */
export const TRAINING_RISK_PER_DAY = 0.0047;
let rateScale = 1;
/** Anteil der echten Häufigkeit (1 = wie in den Studien). */
export function setInjuryRateScale(f: number | undefined): void { rateScale = f ?? 1; }
export function injuryRateScale(): number { return rateScale; }

const addDays = (iso: string, n: number) => new Date(Date.parse(iso.slice(0, 10) + 'T00:00:00Z') + n * 86_400_000).toISOString().slice(0, 10);

/** Altersfaktor je Diagnose: Wade/Achillessehne treffen Ältere häufiger, Ermüdungsbrüche Junge [L16]. */
function ageFactor(def: InjuryDef, age: number | undefined): number {
  if (age == null) return 1;
  if (def.id === 'wade' || def.id === 'wade_f' || def.id === 'achilles' || def.id === 'achilles_r') return age >= 30 ? 1.6 : age < 24 ? 0.7 : 1;
  if (def.id === 'mittelfuss') return age <= 22 ? 2 : 0.8;
  return 1;
}

/** Diagnose würfeln – gewichtet nach Häufigkeit in der Studie, Ort (Spiel/Training), Epoche, Alter. */
export function pickDiagnosis(ctx: InjuryCtx, year: number, rng: Rng, p?: Player): InjuryDef {
  let total = 0;
  const w = INJURY_DEFS.map((d) => {
    const x = d.n * eraFrequency(d, year) * (ctx === 'match' ? d.match : 1 - d.match) * ageFactor(d, p?.age);
    total += x;
    return x;
  });
  let r = rng() * total;
  for (let i = 0; i < INJURY_DEFS.length; i++) { r -= w[i]; if (r <= 0) return INJURY_DEFS[i]; }
  return INJURY_DEFS[0];
}

/** Ausfalltage aus Median und Mittel (Log-Normalverteilung wie in den Studien: wenige sehr lange Fälle). */
export function sampleDays(days: [number, number], rng: Rng): number {
  const [med, mean] = days;
  const sigma = mean > med ? Math.sqrt(2 * Math.log(mean / med)) : 0.15;
  const u = Math.max(1e-9, rng()), v = rng();
  const z = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  return Math.max(1, Math.min(Math.round(mean * 6), Math.round(med * Math.exp(sigma * z))));
}

export function severityOfDays(days: number): InjurySeverity {
  return days <= 7 ? 'minor' : days <= 28 ? 'moderate' : days <= 90 ? 'severe' : 'critical';
}

export function treatmentOf(inj: Injury, year: number): Treatment | undefined {
  const def = inj.code ? INJURY_BY_ID[inj.code] : undefined;
  if (!def) return undefined;
  const opts = careOptions(def, year);
  return opts.find((t) => t.id === inj.treat) ?? opts[0];
}

export interface BuildOpts {
  date: string;
  rng?: Rng;
  fromTraining: boolean;
  /** Behandlung (Id); fehlt = Empfehlung des Arztes. */
  treat?: string;
  /** Feste Ausfalltage (z. B. aus der Match-Engine). */
  days?: number;
  /** Rückfall: Ausfall im Mittel 20 % länger [E19, Tab. 2]. */
  recur?: boolean;
  player?: Player;
}

/** Vollständige Verletzung zu einer Diagnose. */
export function buildInjury(def: InjuryDef, o: BuildOpts): Injury {
  const rng = o.rng ?? Math.random;
  const year = Number(o.date.slice(0, 4));
  const opts = careOptions(def, year);
  const t = opts.find((x) => x.id === o.treat) ?? opts[0];
  let days = o.days ?? sampleDays(t.days ?? def.days, rng);
  if (o.recur) days = Math.round(days * 1.2);
  const inj: Injury = {
    id: seqId('inj_'), type: def.type, severity: severityOfDays(days), description: def.name,
    startDate: o.date, expectedReturnDate: addDays(o.date, days), daysRemaining: days, totalDays: days,
    fromTraining: o.fromTraining, code: def.id, treat: t.id,
  };
  if (o.recur) inj.recur = true;
  applyOutlook(inj, t, rng, o.player);
  return inj;
}

/** Karriere-Gefahr und bleibender Schaden der Behandlung (beim Entstehen gewürfelt, wirkt bei der Rückkehr). */
function applyOutlook(inj: Injury, t: Treatment, rng: Rng, p?: Player): void {
  delete inj.loss; delete inj.ends;
  let loss = t.loss ? Math.round(t.loss[0] + rng() * (t.loss[1] - t.loss[0])) : 0;
  if (t.careerEnd && rng() < t.careerEnd) {
    if ((p?.age ?? 25) >= 29) inj.ends = true;
    else loss = Math.max(loss * 2, 3);
  }
  if (loss > 0) inj.loss = loss;
}

/** Andere Behandlung wählen (Entscheidung des Managers): Dauer und Aussichten neu. */
export function changeTreatment(inj: Injury, treatId: string, p: Player, today: string, rng: Rng = Math.random): void {
  const def = inj.code ? INJURY_BY_ID[inj.code] : undefined;
  if (!def) return;
  const t = careOptions(def, Number(inj.startDate.slice(0, 4))).find((x) => x.id === treatId);
  if (!t || t.id === inj.treat) return;
  const passed = inj.totalDays - inj.daysRemaining;
  const days = Math.max(passed + 1, sampleDays(t.days ?? def.days, rng));
  inj.treat = t.id;
  inj.totalDays = days;
  inj.daysRemaining = days - passed;
  inj.expectedReturnDate = addDays(today, inj.daysRemaining);
  inj.severity = severityOfDays(days);
  applyOutlook(inj, t, rng, p);
}

/** Verletzung im Spiel oder Training würfeln (inkl. Diagnose und Behandlung). */
export function rollInjury(ctx: InjuryCtx, date: string, p: Player | undefined, rng: Rng = Math.random): Injury {
  const def = pickDiagnosis(ctx, Number(date.slice(0, 4)), rng, p);
  return buildInjury(def, { date, rng, fromTraining: ctx === 'training', player: p });
}

/** Tägliches Trainingsrisiko eines Spielers (Anfälligkeit 0–100, Faktor aus Stab/Belastung). */
export function trainingRisk(p: Player, factor = 1): number {
  return TRAINING_RISK_PER_DAY * rateScale * factor * (0.6 + (p.development?.injuryProneness ?? 40) / 100);
}

// -----------------------------------------------------------------------------
// Rückkehr, Rückfall, bleibender Schaden
// -----------------------------------------------------------------------------

/** Wahrscheinlichkeit eines Rückfalls nach der Rückkehr (Anteil Rückfälle r → r/(1−r) je Verletzung). */
export function recurChance(inj: Injury): number {
  const def = inj.code ? INJURY_BY_ID[inj.code] : undefined;
  if (!def) return 0;
  const t = treatmentOf(inj, Number(inj.startDate.slice(0, 4)));
  const r = (t?.re ?? def.re) / 100;
  // Zu früh zurückgeholt: Rückfall deutlich wahrscheinlicher (Spielregel; 69 % der Rückfälle kommen binnen 2 Monaten [E23]).
  return Math.min(0.75, (r / (1 - r)) * (inj.early ? 1.8 : 1));
}

/** Rückfallgefahr in Worten (ohne Prozent). */
export function recurWord(inj: Injury): string {
  const q = recurChance(inj);
  return q >= 0.4 ? 'hoch – kommt oft wieder' : q >= 0.15 ? 'spürbar' : q >= 0.06 ? 'gering' : 'sehr gering';
}

/**
 * Spieler wieder gesund: bleibenden Schaden anwenden, Rückfall vormerken (69 % in den
 * ersten 60 Tagen, der Rest bis ein Jahr [E23]), Karriereende vormerken.
 */
export function healInjury(p: Player, today?: string, rng: Rng = Math.random): void {
  const inj = p.injury;
  p.injury = null;
  p.availability = 'available';
  p.attributes.fitness = Math.max(p.attributes.fitness, 70);
  p.frische = 100;
  if (!inj) return;
  const back = today ?? inj.expectedReturnDate;
  if (inj.loss) applyLoss(p, inj.loss);
  if (inj.ends && !p.injuryCareerEnd) p.injuryCareerEnd = back;
  delete p.injuryRecur;
  if (inj.code && !inj.recur && rng() < recurChance(inj)) {
    const off = rng() < 0.69 ? 3 + Math.floor(rng() * 57) : 60 + Math.floor(rng() * 305);
    p.injuryRecur = { c: inj.code, d: addDays(back, off) };
  }
}

/** Bleibender Verlust: Schnelligkeit, Antritt, Beweglichkeit (bei Achillessehne/Wade auch Ausdauer). */
export function applyLoss(p: Player, n: number): void {
  const a = p.attributes;
  const keys: ('speed' | 'acceleration' | 'agility')[] = ['acceleration', 'speed', 'agility'];
  for (let i = 0; i < n; i++) { const k = keys[i % 3]; a[k] = Math.max(1, a[k] - 1); }
  refreshOverall(p);
}

/** Fälliger Rückfall heute? Liefert die neue Verletzung (Aufrufer setzt sie). */
export function dueRecurrence(p: Player, today: string, rng: Rng = Math.random): Injury | null {
  const r = p.injuryRecur;
  if (!r || p.injury || r.d > today) return null;
  delete p.injuryRecur;
  const def = INJURY_BY_ID[r.c];
  if (!def) return null;
  return buildInjury(def, { date: today, rng, fromTraining: true, recur: true, player: p });
}
