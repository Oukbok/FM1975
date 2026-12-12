// =============================================================================
// SPIELERGESPRÄCH „BERATER WECHSELN“ (Wunsch Pascal 12/2026)
// -----------------------------------------------------------------------------
// Im Spielergespräch (views/squad/talk/PlayerTalkModal.tsx) kannst du einem eigenen
// Spieler raten, sich einen anderen Berater zu suchen. Annahme wahrscheinlicher bei
// gierigem Berater und gutem Charakter des Spielers (Professionalität, Loyalität,
// wenig Geldgier), schwerer bei mächtigen Beratern. Bei Erfolg:
//   • neuer Berater (seriös, mit gutem Verhältnis zu dir bevorzugt), alter Berater −12;
//   • gescheiterte Vertragsgespräche lassen sich sofort neu aufnehmen;
//   • kleiner Bonus in den nächsten Verhandlungen (120 Tage: −4 % Forderung, +15 Geduld,
//     game/contractTalk.ts `renewCtx` über `agentBoost`).
// Bei Misserfolg: Vertragszufriedenheit −5, der alte Berater erfährt davon (−8).
// Zählt wie jedes Einzelgespräch (Abklingzeit, Wochenlimit). Einmal je Jahr und Spieler.
// Daten des Managers im Schreibtisch `deskOf` (game/agents.ts).
// =============================================================================
import { AGENT_KINDS } from '../data/agents';
import { CalendarEngine } from '../engine/calendar';
import { moraleScoreOf } from '../engine/dressingRoom';
import { yearOf } from '../engine/economy';
import { personaOf } from '../engine/persona';
import { hash01 } from '../engine/transferMarket';
import { activeAgents, Agent, agentFor, agentPower, deskOf, ensureAgents, managerKey, noteAgent, relOf } from './agents';
import { addBoostJolt, logRoom, roomOf, talkState, talkWeek } from './dressingRoomGame';
import type { TalkOutcome } from './playerTalk';
import type { Game } from './state';
import { personOf } from './person';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export const AGENT_TALK = 'berater_wechsel';
export type AgentTalkKind = typeof AGENT_TALK;
export const isAgentTalk = (k: string): k is AgentTalkKind => k === AGENT_TALK;

/** Bonus nach einem Beraterwechsel: bis zu diesem Tag gilt er (oder undefined). */
export function agentBoost(g: Game, pid: string): boolean {
  const until = g.agents?.desks?.[managerKey(g)]?.boost?.[pid];
  return !!until && until >= g.calendar.currentDate;
}

/** Chance, dass er den Rat annimmt (0–1). */
export function switchChance(g: Game, pid: string): number {
  const p = g.players[pid];
  const a = p ? agentFor(g, p) : null;
  if (!p || !a) return 0;
  const pe = personaOf(p);
  const prof = p.development.professionalism ?? 50;
  const trust = personOf(g).promiseTrust ?? 70;
  const pow = agentPower(a, yearOf(g.calendar.currentDate));
  return clamp(0.12 + (a.gier - 45) / 110 + (prof - 50) / 220 + (pe.loyalitaet - 50) / 250 - (pe.geld - 50) / 220
    + (100 - a.serioes) / 400 + (trust - 60) / 400 - pow * 0.18, 0.05, 0.85);
}

/** Thema im Spielergespräch, wenn es passt (eigener Spieler mit Berater, nicht im letzten Jahr gewechselt). */
export function agentTopics(g: Game, pid: string): { kind: AgentTalkKind; say: string; info: string; hint: string; needed: boolean }[] {
  const p = g.players[pid];
  if (!p || p.clubId !== g.managedClubId || p.isYouth) return [];
  const a = agentFor(g, p);
  if (!a) return [];
  const last = g.agents?.desks?.[managerKey(g)]?.switched?.[pid];
  if (last && CalendarEngine.addDays(last, 365) > g.calendar.currentDate) return [];
  const failed = p.contract.talks?.neg?.status === 'failed' || !!p.contract.talks?.blockedUntil;
  const rel = relOf(g, a);
  // Nur zeigen, wenn es einen Anlass gibt: gieriger Berater, schlechtes Verhältnis oder gescheiterte Gespräche.
  if (a.gier < 60 && rel > -20 && !failed) return [];
  const ch = switchChance(g, pid);
  return [{
    kind: AGENT_TALK, say: `Ich glaube, ${a.name.split(' ').slice(-1)[0]} vertritt deine Interessen nicht gut. Such dir einen anderen Berater.`,
    info: `Rat zum Beraterwechsel: Gierige Berater und Spieler mit gutem Charakter machen es wahrscheinlicher, mächtige Berater halten ihre Klienten fester. Klappt es, könnt ihr gescheiterte Vertragsgespräche sofort neu aufnehmen, und die nächsten Verhandlungen laufen etwas leichter. ${a.name} wird davon erfahren.`,
    hint: ch >= 0.55 ? 'gute Aussichten' : ch >= 0.3 ? 'unsicher' : 'kaum Aussichten', needed: failed || rel <= -20,
  }];
}

/** Neuer Berater: seriös, passend zur Stärke, gutes Verhältnis zu dir bevorzugt (fest aus Spieler und Tag). */
function pickNewAgent(g: Game, pid: string, old: Agent): Agent | null {
  const p = g.players[pid];
  const w = ensureAgents(g);
  const list = activeAgents(w).filter((a) => a.id !== old.id && a.kind !== 'super' && AGENT_KINDS[a.kind].fee <= 1.15);
  if (!list.length) return null;
  const score = (a: Agent) => a.serioes / 100 + relOf(g, a) / 80 - a.gier / 200 + hash01(`${pid}|${a.id}|neu`) * 0.4 + (p.overall >= 78 && a.kind === 'agentur' ? 0.2 : 0);
  return list.sort((x, y) => score(y) - score(x))[0];
}

/** Gespräch führen. */
export function holdAgentTalk(g: Game, pid: string): TalkOutcome {
  const p = g.players[pid];
  const club = g.clubs[g.managedClubId];
  const fail = (text: string): TalkOutcome => ({ ok: false, text, success: false, needed: false, before: 0, after: 0, quote: '', gesture: '', effects: [] });
  if (!p || !club || p.clubId !== club.id) return fail('Der Spieler ist nicht mehr im Kader.');
  const old = agentFor(g, p);
  if (!old) return fail(`${p.lastName} hat keinen Berater.`);
  const st = talkState(g, pid);
  if (st.nextOn) return fail(`Ihr habt gerade erst gesprochen – wieder ab ${st.nextOn.split('-').reverse().join('.')}.`);
  const wk = talkWeek(g);
  if (wk.left <= 0) return fail(`Diese Woche hast du keine Zeit mehr für Einzelgespräche – wieder ab ${wk.resets.split('-').reverse().join('.')}.`);
  const today = g.calendar.currentDate;
  const dr = roomOf(club);
  (dr.talks ??= {})[pid] = [...(dr.talks[pid] ?? []), today];
  const before = p.moraleScore ?? moraleScoreOf(p.morale);
  const needed = p.contract.talks?.neg?.status === 'failed' || !!p.contract.talks?.blockedUntil || relOf(g, old) <= -20;
  const success = hash01(`${pid}|${today}|berater`) < switchChance(g, pid);
  const desk = deskOf(g);
  const effects: string[] = [];
  let quote: string, text: string;
  if (success) {
    const neu = pickNewAgent(g, pid, old);
    if (neu && g.agents) g.agents.clients[pid] = neu.id;
    (desk.switched ??= {})[pid] = today;
    (desk.boost ??= {})[pid] = CalendarEngine.addDays(today, 120);
    noteAgent(g, old, -12, `${p.fullName} hat sich auf deinen Rat von ihm getrennt`);
    noteAgent(g, neu, 6, `${p.fullName} kam auf deinen Rat zu ihm`);
    const tk = p.contract.talks;
    if (tk) { tk.blockedUntil = undefined; tk.attempts = 0; if (tk.neg?.status === 'failed') tk.neg = undefined; }
    addBoostJolt(g, dr, pid, 2 * st.wear, 'Rat zum Beraterwechsel', today, 30);
    effects.push(`Neuer Berater: ${neu?.name ?? 'keiner'}`, 'Vertragsgespräche wieder offen', 'Verhandlungsbonus für 120 Tage');
    quote = 'Du hast recht. Ich kümmere mich darum – mit jemandem, dem ich vertraue.';
    text = `${p.lastName} trennt sich von ${old.name}${neu ? ` und lässt sich künftig von ${neu.name} vertreten` : ''}.`;
  } else {
    p.contract.satisfaction = clamp((p.contract.satisfaction ?? 60) - 5, 0, 100);
    noteAgent(g, old, -8, `Du hast ${p.fullName} geraten, ihn zu verlassen`);
    addBoostJolt(g, dr, pid, -2 * st.wear, 'Rat zum Beraterwechsel abgelehnt', today, 30);
    effects.push('Vertragszufriedenheit −5', `${old.name} erfährt davon`);
    quote = hash01(`${pid}|${today}|q`) < 0.5 ? 'Er ist seit Jahren an meiner Seite. Das lasse ich mir nicht ausreden.' : 'Mein Berater kümmert sich um meine Sachen. Halt dich da raus, Trainer.';
    text = `${p.lastName} bleibt bei ${old.name}.`;
  }
  logRoom(dr, today, `Gespräch über den Berater – ${p.lastName}: ${text}`);
  return { ok: true, text, success, needed, before, after: p.moraleScore ?? before, quote, gesture: success ? 'Er nickt nachdenklich.' : 'Er schüttelt den Kopf.', effects };
}
