// =============================================================================
// MEDIZINCHECK VOR DEM TRANSFER (Wunsch Pascal 12/2026, Vorbild Konkurrenzvergleich Punkt 4)
// -----------------------------------------------------------------------------
// Nach der Einigung mit dem abgebenden Verein (bzw. zu Beginn eines ablösefreien
// Wechsels) untersucht dein medizinischer Stab den Spieler. Was er findet, hängt an
// der Epoche und am Fachwissen „Medizin“ des Stabs (game/trainerTeam.ts `teamSkill`):
//   1975–1982  Vereinsarzt schaut kurz drauf (abhören, abtasten, Gelenke prüfen)
//   1983–1999  gründliche Untersuchung mit Röntgen und Ultraschall
//   2000–2011  Kernspintomografie (MRT) der belasteten Gelenke + Leistungsdiagnostik
//   ab 2012    Komplettcheck: MRT, Herzultraschall/EKG, Bewegungsanalyse, Krankenakte
// Gekoppelt an den Verletzungskatalog (data/injuryCatalog.ts, engine/injuries.ts):
// eine aktuelle Verletzung sieht jeder Arzt; ein vorgemerkter Rückfall
// (`Player.injuryRecur`), ein drohendes Karriereende (`injuryCareerEnd`) und die
// verdeckte Verletzungsanfälligkeit findet erst die moderne Diagnostik zuverlässig.
// Übersehenes bleibt einfach im Spieler – wie in echt.
// Der Befund liegt am Gespräch (`TransferTalk.medical`, optional, kein Umbau alter
// Stände). Entscheidung: weiter, Ablöse nachverhandeln (einmal) oder abbrechen.
// Reine Rechnung ohne Zufall (hash01 aus Gespräch und Spieler) – erneutes Öffnen
// zeigt denselben Befund.
// =============================================================================
import { BODY_PART_LABEL, INJURY_BY_ID } from '../data/injuryCatalog';
import { yearOf } from '../engine/economy';
import { hash01 } from '../engine/transferMarket';
import type { Player } from '../types';
import { effectShare } from '../engine/staffPeople';
import { estimateHidden } from './hiddenTraits';
import { ensureStaff } from './staffGame';
import type { Game } from './state';
import { teamSkill } from './trainerTeam';
import { say, sellerOf, type TransferTalk } from './transferTalks';

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export type MedTier = 1 | 2 | 3 | 4;
export type MedFlag = 'ok' | 'warn' | 'bad';

export interface MedLine {
  /** Was untersucht wurde. */
  k: string;
  /** Befund in Worten. */
  v: string;
  flag: MedFlag;
}

export interface MedicalReport {
  /** Tag der Untersuchung. */
  d: string;
  tier: MedTier;
  /** Wer untersucht hat (Name + Stelle) bzw. Ersatz ohne Arzt. */
  by: string;
  /** Untersuchungsmethode der Epoche (Anzeige). */
  method: string;
  lines: MedLine[];
  /** Gesamturteil 0 = tauglich … 3 = dringend abzuraten. */
  risk: 0 | 1 | 2 | 3;
  /** Krankenakte, soweit der Stab sie kennt: [Datum, Diagnose, Tage, Rückfall]. */
  file?: [string, string, number, boolean][];
  /** Was der Stab in dieser Epoche nicht prüfen kann (Anzeige, ehrlicher Hinweis). */
  blind?: string;
  /** Deine Entscheidung. */
  ack?: 'go' | 'renego';
  /** Ergebnis der Nachverhandlung: neue Ablöse bzw. 0 = abgelehnt. */
  renego?: number;
}

export const MED_TIER_LABEL: Record<MedTier, string> = {
  1: 'Kurze Untersuchung durch den Vereinsarzt',
  2: 'Röntgen und Ultraschall',
  3: 'Kernspintomografie und Leistungsdiagnostik',
  4: 'Komplettcheck mit Daten aus der Krankenakte',
};

const METHOD: Record<MedTier, string> = {
  1: 'Abhören, Blutdruck, Gelenke abtasten, ein paar Kniebeugen.',
  2: 'Gründliche Untersuchung, Röntgenbilder der Gelenke, Ultraschall der Muskeln.',
  3: 'MRT von Knie, Sprunggelenk und Leiste, Laktattest auf dem Laufband.',
  4: 'MRT, Herzultraschall und EKG, Bewegungsanalyse, Belastungsdaten des alten Vereins.',
};

const BLIND: Partial<Record<MedTier, string>> = {
  1: 'Innere Verletzungen und Knorpelschäden kann der Arzt mit bloßem Auge nicht sehen.',
  2: 'Weichteile und Knorpel zeigt das Röntgenbild nur unscharf.',
};

/** Stufe der Untersuchung: Epoche, ab 2000 nur mit eigenem Mannschaftsarzt die volle Technik. */
export function medTierOf(year: number, hasDoctor: boolean): MedTier {
  const t: MedTier = year >= 2012 ? 4 : year >= 2000 ? 3 : year >= 1983 ? 2 : 1;
  return (!hasDoctor && t > 1 ? t - 1 : t) as MedTier;
}

/** Trefferquote je Stufe: [Rückfall vorgemerkt, Karriereende droht, Anfälligkeit (Kenntnis 0–1)]. */
export const FIND: Record<MedTier, [number, number, number]> = {
  1: [0.12, 0.2, 0.3],
  2: [0.4, 0.45, 0.55],
  3: [0.75, 0.75, 0.8],
  4: [0.92, 0.9, 0.95],
};

const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);

/** Fachwissen Medizin (1–99) → Zuschlag auf jede Trefferquote, ±0,12 (Spitzenkraft 84 = +0,12, Durchschnitt ≈ 0). */
export function medSkillBonus(skill: number): number {
  return clamp((effectShare(skill) - 0.5) * 0.24, -0.12, 0.12);
}

export interface MedExam {
  lines: MedLine[];
  risk: MedicalReport['risk'];
  file: [string, string, number, boolean][];
}

/**
 * Die Untersuchung selbst (für dich und die KI-Vereine, game/aiMedical.ts): Stufe, Zuschlag aus dem
 * Fachwissen und ein fester Schlüssel für die Trefferwürfe – kein Zufall, kein Eingriff in Zufallsfolgen.
 */
export function examinePlayer(p: Player, today: string, tier: MedTier, bonus: number, seed: string): MedExam {
  const [fRe, fEnd, fKnow] = FIND[tier];
  const lines: MedLine[] = [];
  let risk = 0;
  // 1) Aktuelle Verletzung: sieht jeder.
  if (p.injury) {
    const def = p.injury.code ? INJURY_BY_ID[p.injury.code] : undefined;
    const left = Math.max(0, p.injury.daysRemaining ?? 0);
    lines.push({ k: 'Aktuell', v: `${def?.name ?? p.injury.description ?? 'verletzt'}, noch etwa ${left} Tage Pause`, flag: left > 30 ? 'bad' : 'warn' });
    risk = Math.max(risk, left > 60 ? 2 : 1);
  } else {
    lines.push({ k: 'Aktuell', v: 'Keine Beschwerden, voll belastbar', flag: 'ok' });
  }

  // 2) Vorgeschichte: lange Ausfälle der letzten drei Jahre (Krankenakte erst ab Stufe 2 vollständig).
  const past = (p.history?.injuries ?? []).filter((r) => daysBetween(r.date, today) <= 3 * 365 && r.days >= 21);
  const seen = tier >= 2 ? past : past.filter((r) => r.days >= 60); // 1975: nur, was in der Zeitung stand
  if (seen.length) {
    const worst = [...seen].sort((a, b) => b.days - a.days)[0];
    const def = worst.code ? INJURY_BY_ID[worst.code] : undefined;
    const name = def?.name ?? worst.description;
    lines.push({ k: 'Vorgeschichte', v: `${seen.length === 1 ? 'Ein langer Ausfall' : `${seen.length} lange Ausfälle`} in drei Jahren, zuletzt ${name} (${worst.days} Tage)`, flag: seen.length >= 3 || worst.days >= 120 ? 'bad' : 'warn' });
    risk = Math.max(risk, seen.length >= 3 || worst.days >= 120 ? 2 : 1);
  } else {
    lines.push({ k: 'Vorgeschichte', v: tier >= 2 ? 'Keine langen Ausfälle in den letzten drei Jahren' : 'Nichts bekannt', flag: 'ok' });
  }

  // 3) Verdeckter Rückfall (engine/injuries.ts `healInjury`): nicht ausgeheilt.
  if (p.injuryRecur && hash01(seed + 're') < clamp(fRe + bonus, 0.02, 0.98)) {
    const def = INJURY_BY_ID[p.injuryRecur.c];
    const part = def ? BODY_PART_LABEL[def.part] : 'Gewebe';
    lines.push({ k: tier >= 3 ? 'Bildgebung' : 'Befund', v: `${part}: ${def?.name ?? 'alte Verletzung'} nicht ausgeheilt – hohe Rückfallgefahr in den nächsten Monaten`, flag: 'bad' });
    risk = Math.max(risk, 2);
  }

  // 4) Drohendes Karriereende nach einer schweren Verletzung.
  if (p.injuryCareerEnd && hash01(seed + 'end') < clamp(fEnd + bonus, 0.02, 0.98)) {
    lines.push({ k: tier >= 3 ? 'Bildgebung' : 'Befund', v: 'Schwerer Folgeschaden – ob er noch einmal auf hohem Niveau spielt, ist offen', flag: 'bad' });
    risk = 3;
  }

  // 5) Verletzungsanfälligkeit als Urteil (nie als Zahl), Treffsicherheit nach Stufe und Fachwissen.
  const est = estimateHidden(p, 'verletzung', clamp(fKnow + bonus, 0.2, 0.98), false);
  if (est.word) {
    const flag: MedFlag = est.level >= 4 ? 'bad' : est.level >= 3 ? 'warn' : 'ok';
    lines.push({ k: 'Körperlich', v: `wirkt ${est.word}${tier <= 1 ? ' (erster Eindruck)' : ''}`, flag });
    if (flag === 'bad') risk = Math.max(risk, 2);
    else if (flag === 'warn') risk = Math.max(risk, 1);
  }

  // 6) Ausdauer/Herz ab Stufe 3: Fitnesswerte als Wort.
  if (tier >= 3) {
    const st = p.attributes?.stamina ?? 50;
    lines.push({ k: tier >= 4 ? 'Herz und Kreislauf' : 'Laktattest', v: st >= 70 ? 'sehr gute Ausdauerwerte' : st >= 45 ? 'Ausdauer im Normalbereich' : 'Ausdauer unterdurchschnittlich', flag: st >= 45 ? 'ok' : 'warn' });
  }

  // 7) Alter: ab 31 Verschleiß, ab Stufe 2 als Befund.
  if (p.age >= 31 && tier >= 2) {
    lines.push({ k: 'Gelenke', v: p.age >= 33 ? 'deutlicher Verschleiß, Belastung steuern' : 'erste Abnutzung, altersgerecht', flag: p.age >= 33 ? 'warn' : 'ok' });
    if (p.age >= 33) risk = Math.max(risk, 1);
  }

  // Krankenakte: ab Stufe 2 alle Ausfälle ab einer Woche (fünf Jahre), 1975 nur die langen aus der Zeitung.
  const file = (p.history?.injuries ?? [])
    .filter((r) => daysBetween(r.date, today) <= 5 * 365 && r.days >= (tier >= 2 ? 7 : 60))
    .sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8)
    .map((r): [string, string, number, boolean] => [r.date, (r.code ? INJURY_BY_ID[r.code]?.name : undefined) ?? r.description, r.days, !!r.recur]);

  return { lines, risk: risk as MedicalReport['risk'], file };
}

/** Befund erzeugen (einmal je Gespräch). */
export function runMedical(g: Game, t: TransferTalk): MedicalReport | null {
  const p = g.players[t.playerId];
  if (!p) return null;
  const today = g.calendar.currentDate;
  const year = yearOf(today);
  const staff = ensureStaff(g);
  const doc = staff.find((m) => m.roleId === 'mannschaftsarzt');
  const tier = medTierOf(year, !!doc);
  const bonus = medSkillBonus(teamSkill(staff, 'medizin', year));
  const { lines, risk, file } = examinePlayer(p, today, tier, bonus, `${t.id}|${p.id}|med`);
  return {
    d: today, tier, risk, file,
    by: doc ? `${doc.name}, Mannschaftsarzt` : tier >= 2 ? 'Vertragsarzt einer Klinik' : 'Hausarzt des Vereins',
    method: METHOD[tier], lines, blind: BLIND[tier],
  };
}

/** Befund am Gespräch sicherstellen (beim ersten Öffnen nach der Einigung mit dem Verein). */
export function ensureMedical(g: Game, t: TransferTalk): MedicalReport | null {
  if (t.medical) return t.medical;
  if (t.phase !== 'player') return null;
  const r = runMedical(g, t);
  if (!r) return null;
  t.medical = r;
  say(t, g.calendar.currentDate, 'info', `Medizincheck: ${RISK_WORD[r.risk]}.`);
  return r;
}

export const RISK_WORD: Record<MedicalReport['risk'], string> = {
  0: 'tauglich, keine Bedenken',
  1: 'tauglich mit kleinen Auffälligkeiten',
  2: 'bedenklich, der Arzt rät zur Vorsicht',
  3: 'der Arzt rät dringend ab',
};

/** Muss der Medizincheck noch angesehen werden, bevor das Spielergespräch beginnt? */
export function medicalPending(t: TransferTalk): boolean {
  return t.phase === 'player' && !t.pRound && (!t.medical || !t.medical.ack);
}

/** Weiter zum Spielergespräch. */
export function acceptMedical(t: TransferTalk): void {
  if (t.medical && !t.medical.ack) t.medical.ack = 'go';
}

/** Kann die Ablöse nach dem Befund nachverhandelt werden? (einmal, nur mit Ablöse und bedenklichem Befund) */
export function canRenegotiate(t: TransferTalk): boolean {
  return !!t.medical && !t.medical.ack && t.medical.risk >= 2 && !t.freeAgent && !!t.pkg && t.pkg.fee > 0;
}

/**
 * Ablöse nach dem Befund nachverhandeln: Der Verkäufer gibt je nach Schwere 10–25 % nach –
 * je härter er verhandelt, desto eher lehnt er ab. Ein Versuch; danach geht es weiter.
 */
export function renegotiateAfterMedical(g: Game, t: TransferTalk): string {
  const m = t.medical;
  if (!m || !canRenegotiate(t) || !t.pkg) return 'Keine Nachverhandlung möglich.';
  const today = g.calendar.currentDate;
  const seller = sellerOf(g, t.sellerId);
  const cut = m.risk >= 3 ? 0.25 : 0.12;
  const chance = clamp(0.85 - t.hardness * 0.45 + (m.risk >= 3 ? 0.15 : 0), 0.15, 0.95);
  m.ack = 'renego';
  const who = seller?.shortName ?? seller?.name ?? 'Der Verein';
  if (hash01(`${t.id}|renego`) < chance) {
    const fee = Math.round((t.pkg.fee * (1 - cut)) / 5000) * 5000;
    m.renego = fee;
    t.pkg = { ...t.pkg, fee };
    say(t, today, 'verein', `${who} sieht den Befund ein und geht mit der Ablöse um ${Math.round(cut * 100)} % herunter.`);
    return `${who} senkt die Ablöse um ${Math.round(cut * 100)} %.`;
  }
  m.renego = 0;
  say(t, today, 'verein', `${who} bleibt bei der vereinbarten Ablöse: „Der Junge ist kerngesund.“`);
  return `${who} lehnt eine Nachverhandlung ab.`;
}

/** Für Tests/Anzeige: wie viele Befunde mit Warnung oder rot. */
export function medFlags(r: MedicalReport): { warn: number; bad: number } {
  return { warn: r.lines.filter((l) => l.flag === 'warn').length, bad: r.lines.filter((l) => l.flag === 'bad').length };
}

/** Kurzer Satz für die Akte nach dem Wechsel. */
export function medSummary(p: Player, r: MedicalReport): string {
  return `${p.lastName}: ${RISK_WORD[r.risk]} (${MED_TIER_LABEL[r.tier]}).`;
}
