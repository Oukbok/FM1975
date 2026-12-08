// =============================================================================
// GEGNERBERICHT JE EPOCHE (Wunsch Pascal 12/2026, Konkurrenzvergleich Punkt 5)
// -----------------------------------------------------------------------------
// Was dein Stab vor dem nächsten Spiel über den Gegner weiß – gezeigt in der Vorschau
// „Nächstes Spiel“ (screens/prematch/OppReportCard.tsx). Drei Stufen, je Epoche und Stab:
//   1  Notiz von der Tribüne   bis 1992 (später ohne Videoanalyst): ein Beobachter sah
//      ein, mit Gegnerbeobachter zwei Spiele. Formation nur „vermutlich“, Spieler in Worten.
//   2  Videoanalyse            ab 1993 mit Videoanalyst/Spielanalyst: Szenen der letzten
//      Spiele, sichere Formation, Stärken je Spieler, Schwachstelle, Standards, Empfehlung.
//   3  Datenbericht            ab 2013 mit Daten-/Spielanalyst: dazu Zahlen zu Pressing,
//      Abwehrlinie, Flügelspiel, Aufbau, Toren je Spiel und Saisonwerte der Spieler.
// Fachwissen „Analyse“ des Stabs (game/trainerTeam.ts `teamSkill`) bestimmt, wie oft die
// Formation stimmt, wie genau die Zahlen sind und wie viel im Bericht steht.
// Liest nur: Taktik des Gegners (`club.tactics`, KI-Trainer setzen sie), voraussichtliche
// Elf (engine/match/team.ts `resolveLineup`), Tabelle. Kein Zufall – fester Wert aus hash01.
// Nur Anzeige, keine Wirkung auf die Match-Engine.
// =============================================================================
import { getFormation, FORMATIONS } from '../data/formations';
import { positionGroup } from '../engine/positions';
import { yearOf } from '../engine/economy';
import { eraRules } from '../engine/match/era';
import { resolveLineup } from '../engine/match/team';
import { hash01 } from '../engine/transferMarket';
import type { AttributeKey, Club, Player, Position } from '../types';
import { ATTRIBUTE_LABELS_DE } from '../types';
import { ensureStaff } from './staffGame';
import type { Game } from './state';
import { teamSkill } from './trainerTeam';

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export type ReportTier = 1 | 2 | 3;

export interface ReportPlayer {
  id: string;
  name: string;
  pos: Position;
  /** Einschätzung in Worten (Stufe 1) bzw. Stärken (ab Stufe 2). */
  note: string;
  /** Saisonwerte (Stufe 3). */
  stat?: string;
}

export interface ReportNumber {
  k: string;
  v: string;
  /** Balken 0–100 (optional). */
  bar?: number;
}

export interface OppReport {
  tier: ReportTier;
  title: string;
  /** Wer den Bericht geschrieben hat. */
  by: string;
  /** Grundlage (wie viele Spiele, wie gesehen). */
  basis: string;
  formation: { label: string; sure: boolean };
  /** Spielweise in Sätzen. */
  style: string[];
  danger: ReportPlayer[];
  weak?: string;
  setPiece?: string;
  numbers?: ReportNumber[];
  advice?: string[];
  /** Voraussichtliche Elf nach Mannschaftsteilen (Tor, Abwehr, Mittelfeld, Angriff). */
  xi: { id: string; name: string; pos: Position }[][];
}

export const REPORT_TITLE: Record<ReportTier, string> = {
  1: 'Notiz von der Tribüne',
  2: 'Videoanalyse',
  3: 'Datenbericht',
};

/** Stufe nach Jahr und Stab. */
export function reportTierOf(year: number, roles: Set<string>): ReportTier {
  if (year >= 2013 && (roles.has('datenanalyst') || roles.has('spielanalyst') || roles.has('dateningenieur'))) return 3;
  if (year >= 1993 && (roles.has('videoanalyst') || roles.has('spielanalyst') || roles.has('datenanalyst'))) return 2;
  return 1;
}

// Starke Seite eines Spielers in Worten (Stufe 1, Umgangssprache der Zeit) und als Fähigkeit (ab Stufe 2).
const PHRASE: Partial<Record<AttributeKey, string>> = {
  speed: 'pfeilschnell', acceleration: 'antrittsstark', strength: 'bärenstark im Zweikampf', jumping: 'springt höher als alle',
  technique: 'feiner Techniker', shooting: 'eiskalt vor dem Tor', shotPower: 'hat einen Hammer im Fuß', longShots: 'schießt aus allen Lagen',
  passing: 'lenkt das Spiel', longPassing: 'schlägt weite Pässe genau', crossing: 'gefährliche Flanken', dribbling: 'kaum vom Ball zu trennen',
  heading: 'kopfballstark', tackling: 'beißt sich in jeden Zweikampf', marking: 'klebt am Gegenspieler', positioning: 'steht immer richtig',
  vision: 'sieht die Lücken', composure: 'die Ruhe selbst', workRate: 'läuft für zwei', flair: 'unberechenbar', offTheBall: 'findet die Räume',
  reflexes: 'reaktionsschnell auf der Linie', handling: 'sichere Hände', stamina: 'hält 90 Minuten Tempo', ballControl: 'perfekte Ballannahme',
};
const KEYS_FIELD: AttributeKey[] = ['speed', 'acceleration', 'strength', 'jumping', 'technique', 'shooting', 'shotPower', 'longShots', 'passing', 'longPassing', 'crossing', 'dribbling', 'heading', 'tackling', 'marking', 'positioning', 'vision', 'workRate', 'flair', 'offTheBall', 'stamina', 'ballControl'];
const KEYS_GK: AttributeKey[] = ['reflexes', 'handling'];

const attr = (p: Player, k: AttributeKey) => (p.attributes as unknown as Record<string, number>)[k] ?? 0;
function topAttrs(p: Player, n: number): AttributeKey[] {
  const keys = p.naturalPosition === 'TW' ? KEYS_GK : KEYS_FIELD;
  return [...keys].sort((a, b) => attr(p, b) - attr(p, a)).slice(0, n);
}

/** Sätze zur Spielweise je Stufe (Stufe 1 Umgangssprache, Stufe 3 Fachbegriffe). */
function styleLines(club: Club, tier: ReportTier, depth: number): string[] {
  const t = club.tactics;
  if (!t) return ['Über die Spielweise war nichts Genaues zu erkennen.'];
  const out: string[] = [];
  const st = t.style;
  out.push(tier === 1
    ? st === 'defensive' ? 'Stehen hinten dicht und warten ab.' : st === 'attacking' ? 'Rennen von Anfang an nach vorn.' : st === 'counter' ? 'Lauern auf Fehler und kontern schnell.' : 'Spielen ordentlich, ohne großes Risiko.'
    : st === 'defensive' ? 'Tiefer Block, wenig Risiko im Spiel nach vorn.' : st === 'attacking' ? 'Offensive Grundordnung, viele Spieler vor dem Ball.' : st === 'counter' ? 'Konterspiel: Ballgewinn, dann sofort in die Tiefe.' : 'Ausgewogene Grundordnung, Angriffe mit Maß.');
  const press = t.pressing ?? 50;
  if (depth >= 2) out.push(tier === 1
    ? press >= 65 ? 'Gehen früh drauf, lassen einen kaum zur Ruhe kommen.' : press <= 35 ? 'Lassen einen in der eigenen Hälfte in Ruhe.' : 'Greifen erst an der Mittellinie an.'
    : press >= 65 ? 'Hohes Angriffspressing, Ballgewinne oft schon im letzten Drittel.' : press <= 35 ? 'Kein Pressing, Zugriff erst in der eigenen Hälfte.' : 'Mittelfeldpressing ab der Mittellinie.');
  const b = t.buildup ?? 'mixed';
  if (depth >= 3) out.push(tier === 1
    ? b === 'long' ? 'Hauen die Bälle lang nach vorn.' : b === 'short' ? 'Spielen sich mit kurzen Pässen nach vorn.' : 'Mal kurz, mal lang.'
    : b === 'long' ? 'Direkter Aufbau, viele lange Bälle auf die Spitzen.' : b === 'short' ? 'Flacher Aufbau über die Innenverteidiger.' : 'Gemischter Aufbau, kurz und lang.');
  const w = t.widthFocus ?? 50;
  if (depth >= 4) out.push(tier === 1
    ? w >= 62 ? 'Kommen viel über die Flügel.' : w <= 38 ? 'Drängen durch die Mitte.' : 'Kein fester Weg nach vorn.'
    : w >= 62 ? 'Angriffe vor allem über die Außenbahnen, viele Flanken.' : w <= 38 ? 'Angriffe zentral, Kombinationen durch die Mitte.' : 'Angriffe gleichmäßig verteilt.');
  if (depth >= 5 && (t.tackleHardness ?? 50) >= 70) out.push(tier === 1 ? 'Gehen hart rein, da gibt es was auf die Knochen.' : 'Sehr körperbetont, viele Fouls.');
  return out;
}

const fmtPct = (x: number) => `${Math.round(x)} %`;

/** Bericht über den Gegner bauen (nur Anzeige). */
export function buildOppReport(g: Game, oppId: string): OppReport | null {
  const club = g.clubs[oppId];
  if (!club) return null;
  const year = yearOf(g.calendar.currentDate);
  const staff = ensureStaff(g);
  const roles = new Set(staff.map((m) => m.roleId));
  const tier = reportTierOf(year, roles);
  const skill = teamSkill(staff, 'analyse', year); // 0–20
  const seed = `${oppId}|${g.calendar.currentDate}|rep`;
  const pick = (ids: string[]) => ids.map((id) => staff.find((m) => m.roleId === id)).find(Boolean);
  const writer = tier === 3 ? pick(['datenanalyst', 'spielanalyst', 'dateningenieur'])
    : tier === 2 ? pick(['videoanalyst', 'spielanalyst', 'datenanalyst'])
      : pick(['gegnerbeobachter', 'scout_1975', 'chefscout', 'cotrainer']);
  const watcher = tier === 1 && roles.has('gegnerbeobachter');
  const roleName: Record<string, string> = {
    datenanalyst: 'Datenanalyst', spielanalyst: 'Spielanalyst', dateningenieur: 'Dateningenieur', videoanalyst: 'Videoanalyst',
    gegnerbeobachter: 'Gegnerbeobachter', scout_1975: 'Scout', chefscout: 'Chefscout', cotrainer: 'Co-Trainer',
  };
  const by = writer ? `${writer.name}, ${roleName[writer.roleId] ?? 'Stab'}` : 'Du selbst';
  // Umfang: Stufe + Fachwissen (0–20) + Beobachter.
  const depth = clamp(tier * 1.5 + skill / 8 + (watcher ? 1 : 0), 1, 6);
  const basis = tier === 3 ? 'Alle Saisonspiele ausgewertet, Lauf- und Positionsdaten'
    : tier === 2 ? `${skill >= 12 ? 'Vier' : 'Drei'} Spiele auf Video, Szenen geschnitten`
      : watcher ? 'Zwei Spiele von der Tribüne gesehen' : 'Ein Spiel von der Tribüne gesehen';

  // Formation: ab Video sicher; auf der Tribüne je nach Analyse-Wissen auch mal daneben.
  const real = getFormation(club.tactics?.formation);
  let formation = { label: real.label, sure: tier >= 2 };
  if (tier === 1 && hash01(seed + 'f') > clamp(0.55 + skill * 0.02 + (watcher ? 0.12 : 0), 0.3, 0.95)) {
    const alt = FORMATIONS.filter((f) => f.id !== real.id && f.libero === real.libero);
    if (alt.length) formation = { label: alt[Math.floor(hash01(seed + 'fa') * alt.length)].label, sure: false };
  }

  // Voraussichtliche Elf.
  let xi: { p: Player; pos: Position; slot?: string }[] = [];
  try { xi = resolveLineup(club, g.players, false, eraRules(year).benchSize, { year }).xi; } catch { /* Anzeige */ }
  const field = xi.filter((x) => x.p.naturalPosition !== 'TW');
  const nDanger = tier === 1 ? 2 : 3;
  // Gefahr: Stärke, Angreifer und Torschützen zuerst.
  const threat = (x: { p: Player; pos: Position }) => x.p.overall + ({ ATT: 5, MID: 2.5, DEF: -3, GK: -9 } as const)[positionGroup(x.pos)] + (x.p.seasonStats?.goals ?? 0) * 0.8;
  const best = [...field].sort((a, b) => threat(b) - threat(a)).slice(0, nDanger);
  const danger: ReportPlayer[] = best.map(({ p, pos }) => {
    const top = topAttrs(p, tier === 1 ? 1 : 2);
    const s = p.seasonStats;
    return {
      id: p.id, name: tier === 1 ? p.lastName : p.fullName, pos,
      note: tier === 1 ? (PHRASE[top[0]] ?? 'gefährlich') : top.map((k) => ATTRIBUTE_LABELS_DE[k]).join(', '),
      stat: tier === 3 && s && s.appearances > 0 ? `${s.appearances} Sp. · ${s.goals} Tore · ${s.assists} Vorl.` : undefined,
    };
  });

  // Schwachstelle: langsamster Verteidiger (Seite aus der Position).
  let weak: string | undefined;
  if (tier >= 2 || watcher) {
    const defs = xi.filter((x) => positionGroup(x.pos) === 'DEF');
    const slow = [...defs].sort((a, b) => attr(a.p, 'speed') + attr(a.p, 'acceleration') - attr(b.p, 'speed') - attr(b.p, 'acceleration'))[0];
    if (slow) {
      const side = slow.pos === 'LV' ? 'links' : slow.pos === 'RV' ? 'rechts' : 'innen';
      weak = tier === 1 ? `${slow.p.lastName} hinten ${side} ist nicht der Schnellste.` : `${slow.p.fullName} (${slow.pos}) ist im Laufduell anfällig – Tempo auf seine Seite.`;
    }
  }

  // Standards: Schütze + Kopfballspieler.
  let setPiece: string | undefined;
  if (tier >= 2 || depth >= 4) {
    const fk = club.tactics?.freeKickTakerId ? g.players[club.tactics.freeKickTakerId] : undefined;
    const head = [...field].sort((a, b) => attr(b.p, 'heading') + attr(b.p, 'jumping') - attr(a.p, 'heading') - attr(a.p, 'jumping'))[0]?.p;
    const parts = [fk && xi.some((x) => x.p.id === fk.id) ? `Freistöße schießt ${fk.lastName}` : '', head ? `bei Ecken auf ${head.lastName} achten` : ''].filter(Boolean);
    if (parts.length) setPiece = parts.join(', ') + '.';
  }

  // Zahlen (Stufe 3): mit kleinem Messfehler je nach Analyse-Wissen.
  let numbers: ReportNumber[] | undefined;
  if (tier === 3) {
    const err = (k: string) => (hash01(seed + k) * 2 - 1) * (20 - skill) * 0.5;
    const t = club.tactics;
    const row = g.table.rows.find((r) => r.clubId === oppId);
    const played = row?.played ?? 0;
    const press = clamp((t?.pressing ?? 50) + err('p'), 5, 98);
    const line = 25 + ((t?.defensiveLine ?? 50) / 100) * 22 + err('l') / 5;
    const wide = clamp((t?.widthFocus ?? 50) * 0.6 + 20 + err('w'), 10, 90);
    const long = clamp((t?.buildup === 'long' ? 42 : t?.buildup === 'short' ? 12 : 24) + err('b') / 2, 4, 70);
    numbers = [
      { k: 'Pressinghöhe', v: fmtPct(press), bar: press },
      { k: 'Abwehrlinie (Abstand zum Tor)', v: `${line.toFixed(0)} m`, bar: clamp(((line - 20) / 30) * 100, 0, 100) },
      { k: 'Angriffe über die Flügel', v: fmtPct(wide), bar: wide },
      { k: 'Anteil langer Bälle', v: fmtPct(long), bar: long },
      ...(played > 0 && row ? [
        { k: 'Tore je Spiel', v: (row.goalsFor / played).toFixed(1).replace('.', ',') },
        { k: 'Gegentore je Spiel', v: (row.goalsAgainst / played).toFixed(1).replace('.', ',') },
      ] : []),
    ];
  }

  // Empfehlung (ab Stufe 2, auf der Tribüne nur mit viel Wissen).
  let advice: string[] | undefined;
  if (tier >= 2 || depth >= 5) {
    const t = club.tactics;
    const a: string[] = [];
    if ((t?.defensiveLine ?? 50) >= 62) a.push('Hohe Abwehrlinie: schnelle Spieler und Pässe in die Tiefe.');
    if ((t?.pressing ?? 50) >= 65) a.push('Sie pressen früh: schnell spielen, auch mal lang über die erste Linie.');
    if (t?.style === 'counter' || t?.style === 'defensive') a.push('Sie lauern auf Konter: hinten absichern, Geduld im Aufbau.');
    if ((t?.widthFocus ?? 50) >= 62) a.push('Viel über außen: Flügel doppeln, Flanken früh verhindern.');
    const defs = xi.filter((x) => positionGroup(x.pos) === 'DEF');
    const air = defs.length ? defs.reduce((s, x) => s + attr(x.p, 'heading') + attr(x.p, 'jumping'), 0) / defs.length / 2 : 60;
    if (air < 55) a.push('Schwach in der Luft: hohe Flanken und Standards suchen.');
    if (!a.length) a.push('Kein klares Muster: eigene Stärken ausspielen.');
    advice = a.slice(0, tier === 3 ? 3 : 2);
  }

  const groups: ('GK' | 'DEF' | 'MID' | 'ATT')[] = ['GK', 'DEF', 'MID', 'ATT'];
  const lines = groups.map((gr) => xi.filter((x) => positionGroup(x.pos) === gr).map(({ p, pos }) => ({ id: p.id, name: tier === 1 ? p.lastName : p.fullName, pos })));

  return {
    tier, title: REPORT_TITLE[tier], by, basis, formation,
    style: styleLines(club, tier, Math.round(depth)), danger, weak, setPiece, numbers, advice, xi: lines,
  };
}
