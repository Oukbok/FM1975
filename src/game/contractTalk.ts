// =============================================================================
// VERTRAGSVERHANDLUNG 2.0 — Spielablauf (Verlängerung eigener Spieler)
// -----------------------------------------------------------------------------
// Rechnung: engine/contractNegotiation.ts. Hier: Lage aus dem Spielstand
// (Stellenwert, Tabelle, Berater, echte Interessenten), Gesprächszustand am
// Spieler (`contract.talks.neg`), Runden mit Geduld, Abbruch mit Sperre und
// Moral-Sprung, Abschluss mit Buchung von Handgeld/Provision und Zusagen.
// Transfer-Gespräche nutzen denselben Bildschirm über game/contractTransfer.ts.
// Bildschirm: screens/contract/.
// =============================================================================
import { mgrWageFactor } from './managerSkills/effects';
import { CLAUSE_BY_KEY, ClauseKey } from '../data/contractClauses';
import { CONTRACT_GRAMMAR } from '../data/contractTalkLines';
import { Speaker } from '../data/ticker/grammar';
import { calcAgeRank } from './contractCtx';
import { CalendarEngine, seasonLabel } from '../engine/calendar';
import {
  answer, buildDemand, ContractTerms, MAX_ROUNDS, NegCtx, NegDemand, packageValue, startPatience,
} from '../engine/contractNegotiation';
import { contractDemand, monthsLeft, seasonEndYear } from '../engine/contractTalks';
import { economyScale, yearOf } from '../engine/economy';
import { book } from '../engine/finances';
import { makeMessage, pushMessage } from '../engine/messages';
import { personaOf } from '../engine/persona';
import { promiseWeights, signingWeeks } from '../engine/playerWishes';
import { agentBoost } from './agentTalk';
import { agentFor, agentRef, agentTerms, bindAgent, noteAgentOf, noteDeal, relOf } from './agents';
import { hash01, PROMISES, PromiseType } from '../engine/transferMarket';
import { Player } from '../types';
import { fmtPrice, fmtWage } from '../ui/format';
import { wageLimitFactor } from './budgetPlan';
import { moraleJolt } from './moraleJolt';
import { trustOf } from './promises';
import { Game } from './state';
import { logRenewal } from './transferLog';
import { roleDemandFor, setRole } from './squadRolesGame';
import { ROLE_DEF, roleNeed } from '../engine/squadRoles';
const year0 = (g: Game) => Number(g.season.slice(0, 4));
import { applyContractExtras, termsSummary } from './contractClausesGame';
import { rivalInterest, staffAccuracy } from './contractCtx';
import { isLastYearYouth, normalizeYouthEnd, ownTalkPlayer, settleFollowUpMessages } from './youthFollowUp';
import { personOf } from './person';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export interface NegLog { d: string; who: 'du' | 'spieler' | 'berater' | 'info'; text: string }

/** Laufendes Gespräch (gespeichert in `contract.talks.neg`). */
export interface NegState {
  v: 1;
  started: string;
  last: string;
  round: number;
  patience: number;
  start: number;
  /** Aktuelle Forderung (nach Gegenangeboten). */
  ask: ContractTerms;
  /** Aufschlag wegen echter Konkurrenz. */
  boost: number;
  log: NegLog[];
  status: 'open' | 'agreed' | 'failed';
  /** Verlauf je Runde: [Wert deines Angebots, Wert seiner Forderung danach] in Wochengehalt-Gegenwert (für die Positionsanzeige). */
  hist?: [number, number][];
  /** Wert der Eröffnungsforderung (Maßstab der Positionsanzeige). */
  open0?: number;
  /** Vereinbartes Paket bzw. Grund des Abbruchs (Anzeige im Abschluss). */
  deal?: ContractTerms;
  endNote?: string;
}

/** Promise-Typen, die bei einer Verlängerung Sinn ergeben. */
export const RENEW_PROMISES: PromiseType[] = ['stammplatz', 'wunschposition', 'kapitaen', 'entwicklung', 'titel', 'europa', 'stars', 'freigabe', 'keinRivale'];

/** Gehaltsfaktor je Bleibewunsch bei einer Verlängerung. */
export const RENEW_MOOD_FACTOR = { gern: 0.9, offen: 1, zögerlich: 1.12, ablehnend: 1.18 } as const;

export function agentLabel(year: number): string {
  return agentRef(null, year);
}
/** „sein Berater Krüger“ – mit Namen, wenn der Spieler einen Berater hat (game/agents.ts). */
export function agentLabelOf(g: Game, p: Player): string {
  return agentRef(agentFor(g, p), yearOf(g.calendar.currentDate));
}

/** Lage einer Verlängerung (deterministisch aus dem Spielstand). */
export function renewCtx(g: Game, p: Player): { ctx: NegCtx; legacy: ReturnType<typeof contractDemand> } {
  const today = g.calendar.currentDate;
  const year = yearOf(today);
  const club = g.clubs[p.clubId];
  const squad = club.playerIds.map((id) => g.players[id]).filter(Boolean);
  const legacy = contractDemand(p, club, squad, today);
  const pe = personaOf(p);
  // Berater als Person (game/agents.ts): Charakter und Verhältnis zu dir bestimmen Forderung, Provision, Geduld.
  const ag = agentFor(g, p);
  const agent = !!ag;
  const h = hash01(`${p.id}|neg|ask|${g.season}`);
  const at0 = ag ? agentTerms(ag, year, relOf(g, ag), 'renew', h) : null;
  // Nach einem Beraterwechsel auf deinen Rat (game/agentTalk.ts): 120 Tage etwas leichter.
  const at = at0 && agentBoost(g, p.id) ? { ...at0, askF: at0.askF * 0.96, patience: at0.patience + 15 } : at0;
  const fair = Math.round(legacy.wage * mgrWageFactor(g)); // Manager-Fähigkeit Verhandlung
  const bosmanSoon = year >= 1996 && monthsLeft(today, p.contract.expiryDate) <= 12;
  // Handgeld je Epoche (engine/playerWishes.ts `signingWeeks`): kurz vor einem ablösefreien Abgang deutlich mehr.
  const weeks = signingWeeks(year, bosmanSoon ? 'renewLate' : 'renew', pe.geld);
  const r = calcAgeRank(g, p, club);
  // Bleibewunsch (Wunsch Pascal, wie der Wechselwunsch beim Transfer): Wer gern bleibt, nimmt spürbar weniger, wer zögert, lässt sich bitten.
  const moodFactor = RENEW_MOOD_FACTOR[legacy.mood];
  const allW = promiseWeights(p, { depthRank: r.depthRank, buyerRep: club.reputation, foreignMove: false, rivals: true });
  // Stammplatz steckt jetzt in der Rolle im Kader (engine/squadRoles.ts) – nicht doppelt als Zusage.
  const stammW = allW.find(([t]) => t === 'stammplatz')?.[1] ?? 0;
  const pw = allW.filter(([t]) => RENEW_PROMISES.includes(t) && t !== 'stammplatz' && (t !== 'kapitaen' || club.tactics?.captainId !== p.id));
  const ctx: NegCtx = {
    year, mode: 'renew', fairWage: fair,
    askWage: fair * (at ? at.askF : 1.03 + h * 0.05),
    fairSigning: Math.round(fair * weeks / 100) * 100,
    agent, agentFee: at ? Math.round(at.feeShare * fair * 52 * 3 / 100) * 100 : 0,
    ...r.expect, marketValue: p.contract.transferValue, promiseWeights: pw, trust: trustOf(g),
    starter: r.starter, keeperOrDef: r.keeperOrDef, attacker: r.attacker,
    moodFactor, startPatience: Math.max(0, startPatience(legacy.mood, agent) + (at && legacy.mood !== 'ablehnend' ? at.patience : 0)), seed: `${p.id}|${g.season}`,
    role: roleDemandFor(g, p, club, stammW),
    curWage: p.contract.weeklyWage,
  };
  return { ctx, legacy };
}

function speaker(seed: string): Speaker {
  let s = hash01(seed) * 1e6 + 1;
  return new Speaker({ ...CONTRACT_GRAMMAR }, () => { s = (s * 16807) % 2147483647; return s / 2147483647; });
}

export function lineOf(g: Game, p: Player, sym: string, seed: string, slots: Record<string, string | number> = {}, agent = false): string {
  const year = yearOf(g.calendar.currentDate);
  const ag = agentLabelOf(g, p);
  const sp = speaker(seed);
  const ctx = { year, flags: new Set(agent ? ['agent'] : []), slots: { name: p.lastName, agent: ag, Agent: ag.charAt(0).toUpperCase() + ag.slice(1), club: g.clubs[g.managedClubId]?.name ?? '', ...slots } };
  const r = sp.pick(sym, ctx);
  return r ? sp.expand(r, ctx) : '';
}

function pushLog(st: NegState, l: NegLog): void {
  st.log.push(l);
  if (st.log.length > 40) st.log.splice(0, st.log.length - 40);
}

function talksOf(g: Game, p: Player) {
  const season = `${seasonEndYear(g.calendar.currentDate) - 1}`;
  const t = p.contract.talks && p.contract.talks.season === season ? p.contract.talks : { season, attempts: 0 };
  return t;
}

/** Grund, warum (gerade) nicht verhandelt werden kann – sonst null. */
export function renewBlocker(g: Game, p: Player | undefined): string | null {
  // Letzter A-Jugend-Jahrgang: Folgevertrag = Profivertrag ab 1. Juli (game/youthFollowUp.ts).
  const last = isLastYearYouth(g, p);
  if (last && p!.followUp) return `${p!.lastName} hat schon einen Profivertrag ab 1. Juli unterschrieben.`;
  if (!p || p.clubId !== g.managedClubId || (!last && (p.isYouth || !g.players[p.id]))) return 'Nur Spieler deines Kaders (und Jugendspieler im letzten A-Jugend-Jahr).';
  if (p.loan) return 'Er ist nur ausgeliehen – verhandeln kannst du mit seinem Verein.';
  const { legacy } = renewCtx(g, p);
  return legacy.open ? null : legacy.blockedText ?? 'Er will gerade nicht verhandeln.';
}

/** Gespräch öffnen bzw. fortsetzen (nach 30 Tagen ohne Runde beginnt es neu). */
export function openRenewal(g: Game, pid: string): NegState | string {
  const p = ownTalkPlayer(g, pid);
  const today = g.calendar.currentDate;
  if (p && isLastYearYouth(g, p)) normalizeYouthEnd(g, p, today);
  const block = renewBlocker(g, p);
  const talks = talksOf(g, p!);
  const prev = talks.neg as NegState | undefined;
  if (prev && (prev.status === 'open' || prev.status === 'agreed') && CalendarEngine.addDays(prev.last, 30) >= today) return prev;
  if (block) return block;
  const { ctx, legacy } = renewCtx(g, p!);
  const d = buildDemand(p!, ctx);
  const st: NegState = { v: 1, started: today, last: today, round: 0, patience: ctx.startPatience, start: ctx.startPatience, ask: d.ask, boost: 0, log: [], status: 'open', hist: [], open0: packageValue(d.ask, d, ctx) };
  const seed = `${p!.id}|${today}`;
  pushLog(st, { d: today, who: 'spieler', text: lineOf(g, p!, legacy.mood === 'gern' ? 'open_gern' : legacy.mood === 'offen' ? 'open_offen' : 'open_zoeg', seed + 'o') });
  if (ctx.agent) pushLog(st, { d: today, who: 'berater', text: lineOf(g, p!, 'agent_open', seed + 'a', {}, true) });
  // Konkurrenz: echt (KI-Interesse im Spielstand) oder Bluff des Beraters.
  const rivals = rivalInterest(g, p!);
  const pe = personaOf(p!);
  // Bluff-Neigung aus Druck und Seriosität des Beraters (game/agents.ts); das Gespräch bindet den Spieler an ihn.
  const ag = bindAgent(g, p!);
  const bluffP = ag ? agentTerms(ag, ctx.year, relOf(g, ag), 'renew', 0).bluff + pe.geld / 500 : 0;
  const claim = rivals.length > 0 ? (ctx.agent || pe.rampenlicht >= 60) : ctx.agent && hash01(seed + 'bluff') < bluffP;
  if (claim) {
    pushLog(st, { d: today, who: ctx.agent ? 'berater' : 'spieler', text: lineOf(g, p!, 'bluff_claim', seed + 'c', {}, ctx.agent) });
    const right = hash01(seed + 'sd') < staffAccuracy(g);
    const sym = rivals.length ? (right ? 'sd_confirm' : 'sd_deny') : (right ? 'sd_deny' : 'sd_unsure');
    pushLog(st, { d: today, who: 'info', text: lineOf(g, p!, sym, seed + 's', { rival: rivals[0] ?? '' }) });
  }
  if (rivals.length) st.boost = 0.04;
  talks.neg = st;
  p!.contract.talks = talks;
  return st;
}

/** Satz, wenn das Grundgehalt unter seiner Untergrenze liegt (Paket allein reicht nicht). */
export function floorLine(p: Player, floor: number, agent: boolean, year: number, label?: string): string {
  const who = agent ? `${(label ?? agentLabel(year)).replace('sein ', 'Sein ')}: „Unter ${fmtWage(floor)} Grundgehalt unterschreibt ${p.lastName} nicht` : `${p.lastName}: „Unter ${fmtWage(floor)} Grundgehalt unterschreibe ich nicht`;
  return `${who} – Handgeld und Prämien sind schön, aber das Festgehalt muss stimmen.“`;
}

export interface NegResult { ok: boolean; done: boolean; text: string; refused?: boolean }

/** Prüft Vorstandsgrenzen (Gehaltsbudget hart, Einmalzahlungen gegen das Transferbudget). */
export function budgetRefusal(g: Game, p: Player | null, t: ContractTerms): string | null {
  const club = g.clubs[g.managedClubId];
  // Jugendspieler (Folgevertrag): sein Jugendgehalt zählt nicht zu den Profigehältern.
  const inPros = !!p && p.clubId === club.id && !p.isYouth;
  const wages = club.playerIds.reduce((s, id) => s + (g.players[id]?.contract.weeklyWage ?? 0), 0) - (inPros ? p!.contract.weeklyWage : 0) + t.wage;
  const budget = club.finances.wageBudget ?? 0;
  const wf = wageLimitFactor(g);
  const old = inPros ? p!.contract.weeklyWage : 0;
  if (budget > 0 && t.wage > old && wages > budget * wf) {
    return `Der Vorstand gibt das nicht frei: Die Gehälter lägen bei ${Math.round((wages / budget) * 100)} % des Gehaltsbudgets (Grenze ${Math.round(wf * 100)} %).${wf < 1.15 ? ' Mehr Spielraum schaffst du unter Finanzen › Budget.' : ''}`;
  }
  const once = t.signing + t.agent;
  if (once > 0 && once > Math.max(0, club.finances.transferBudget)) return `Handgeld und Provision (${fmtPrice(once)}) übersteigen dein Transferbudget (${fmtPrice(Math.max(0, club.finances.transferBudget))}).`;
  return null;
}

/** Angebot auf die erlaubten Punkte und Spannen beschneiden. */
export function sanitizeTerms(t: ContractTerms, d: NegDemand): ContractTerms {
  const keys = new Set(d.keys);
  const n = (k: ClauseKey, v: number) => (keys.has(k) ? Math.max(0, v || 0) : 0);
  return {
    wage: Math.max(1, t.wage), years: clamp(Math.round(t.years), 1, 5),
    signing: n('signing', t.signing), appearance: n('appearance', t.appearance), goal: n('goal', t.goal), cleanSheet: n('cleanSheet', t.cleanSheet),
    title: n('title', t.title), stay: n('stay', t.stay), raise: clamp(n('raise', t.raise), 0, 0.1), fixedFee: n('fixedFee', t.fixedFee),
    release: n('release', t.release), option: keys.has('option') ? t.option : 'none', relegation: clamp(n('relegation', t.relegation), 0, 0.5),
    promises: keys.has('promises') ? t.promises.filter((x) => x !== 'stammplatz' || !keys.has('role')).slice(0, 5) : [], agent: n('agent', t.agent), loyalty: n('loyalty', t.loyalty), success: clamp(n('success', t.success), 0, 0.3),
    ...(keys.has('role') && t.role && ROLE_DEF[t.role] ? { role: t.role } : {}),
    ...(keys.has('kind') ? { kind: t.kind === 'youth' ? 'youth' as const : 'pro' as const } : {}),
  };
}

/** Jugendvertrag: keine Prämien, Rolle in der Jugend, Laufzeit bis zum Ende der A-Jugend. */
export function youthTerms(t: ContractTerms, maxYears: number): ContractTerms {
  if (t.kind !== 'youth') return t;
  return { ...t, years: clamp(t.years, 1, maxYears), role: 'prospect', appearance: 0, goal: 0, cleanSheet: 0, title: 0, stay: 0, loyalty: 0, success: 0, raise: 0, relegation: 0, release: 0, fixedFee: 0, option: 'none' };
}

function yearsText(d: NegDemand): string {
  return d.range[0] === d.range[1] ? `genau ${d.range[0]} Jahr${d.range[0] > 1 ? 'e' : ''}` : `${d.range[0]} bis ${d.range[1]} Jahre`;
}

/** Eine Runde: Angebot abgeben. */
export function submitRenewal(g: Game, pid: string, raw: ContractTerms, locks: ClauseKey[] = []): NegResult {
  const st = openRenewal(g, pid);
  const p = ownTalkPlayer(g, pid)!;
  if (typeof st === 'string') return { ok: false, done: true, text: st };
  if (st.status !== 'open') return { ok: false, done: true, text: 'Das Gespräch ist beendet.' };
  const today = g.calendar.currentDate;
  const { ctx } = renewCtx(g, p);
  const d = buildDemand(p, ctx);
  const t = sanitizeTerms(raw, d);
  const refusal = budgetRefusal(g, p, t);
  if (refusal) { pushLog(st, { d: today, who: 'info', text: `Nicht abgeschickt: ${refusal}` }); return { ok: false, done: false, refused: true, text: refusal }; }
  st.round += 1;
  st.last = today;
  const talks = talksOf(g, p);
  talks.attempts += 1;
  pushLog(st, { d: today, who: 'du', text: `Angebot: ${termsSummary(t)}.` });
  const ans = answer(t, d, ctx, st.ask, st.round, st.boost, locks);
  const seed = `${p.id}|${today}|${st.round}`;
  const voice = ctx.agent ? 'berater' : 'spieler';
  const worth = packageValue(t, d, ctx);
  if (ans.accepted) {
    pushLog(st, { d: today, who: voice, text: lineOf(g, p, 'accept', seed, {}, ctx.agent) });
    st.status = 'agreed';
    st.deal = t;
    (st.hist ??= []).push([worth, worth]);
    const text = applyRenewal(g, p, t, today);
    if (ctx.agent) { noteAgentOf(g, p, t.agent >= ctx.agentFee ? 6 : 3, `Vertrag von ${p.fullName} verlängert`); noteDeal(g, agentFor(g, p)); }
    return { ok: true, done: true, text };
  }
  st.patience -= ans.patienceLoss;
  const sat = p.contract.satisfaction ?? 60;
  p.contract.satisfaction = clamp(sat - (ans.kind === 'insult' ? 6 : ans.kind === 'far' ? 3 : 1), 0, 100);
  pushLog(st, { d: today, who: voice, text: lineOf(g, p, ans.kind, seed, {}, ctx.agent) });
  if (ans.kind === 'insult') moraleJolt(g, p, -4, 'Vertragsangebot als Geringschätzung empfunden', today);
  (st.hist ??= []).push([worth, ans.counter ? packageValue(ans.counter, d, ctx) : packageValue(st.ask, d, ctx)]);
  if (st.patience <= 0 || st.round >= MAX_ROUNDS) {
    st.status = 'failed';
    st.endNote = st.patience <= 0 ? `${p.lastName} hat die Geduld verloren.` : `Nach ${MAX_ROUNDS} Runden ohne Einigung ist für ${p.lastName} Schluss.`;
    const days = ans.kind === 'insult' ? 60 : 21 + Math.round((100 - personaOf(p).loyalitaet) / 4);
    talks.blockedUntil = CalendarEngine.addDays(today, days);
    talks.attempts = 0;
    pushLog(st, { d: today, who: voice, text: lineOf(g, p, 'breakoff', seed + 'b', {}, ctx.agent) });
    moraleJolt(g, p, -7, 'Vertragsgespräche abgebrochen', today);
    if (ctx.agent) noteAgentOf(g, p, ans.kind === 'insult' ? -9 : -5, `Gespräche über ${p.fullName} gescheitert`);
    const until = `${talks.blockedUntil.slice(8, 10)}.${talks.blockedUntil.slice(5, 7)}.${talks.blockedUntil.slice(0, 4)}`;
    pushLog(st, { d: today, who: 'info', text: `${p.lastName} bricht die Gespräche ab und will erst ab ${until} wieder reden.` });
    return { ok: false, done: true, text: `${p.lastName} bricht die Gespräche ab (bis ${until}).` };
  }
  moraleJolt(g, p, ans.kind === 'far' ? -2 : -1, 'Vertragsangebot abgelehnt', today);
  if (ans.belowFloor) pushLog(st, { d: today, who: voice, text: floorLine(p, d.floor, ctx.agent, year0(g), agentLabelOf(g, p)) });
  else if (ans.focus) {
    const f = lineOf(g, p, `focus_${ans.focus}`, seed + 'f', { years: yearsText(d), focus: CLAUSE_BY_KEY[ans.focus].label }, ctx.agent && ans.focus === 'agent');
    if (f) pushLog(st, { d: today, who: ans.focus === 'agent' ? 'berater' : 'spieler', text: f });
  }
  if (ans.counter) {
    // Paketlogik: Wenn ihm ein Punkt mehr wert ist, als er dich kostet, sagt er es.
    const cheap = (['signing', 'appearance', 'loyalty'] as const).find((k) => d.keys.includes(k) && (k === 'signing' ? d.k.sign >= 1.1 : k === 'appearance' ? d.k.bonus >= 1 : d.k.loyal >= 0.75));
    if (cheap && hash01(seed + 'pk') < 0.5) pushLog(st, { d: today, who: voice, text: lineOf(g, p, 'package', seed + 'p', { focus: CLAUSE_BY_KEY[cheap].label }, ctx.agent) });
    st.ask = ans.counter;
    pushLog(st, { d: today, who: voice, text: lineOf(g, p, 'counter', seed + 'k', { x: termsSummary(ans.counter) }, ctx.agent) });
  }
  return { ok: false, done: false, text: st.log[st.log.length - 1]?.text ?? '' };
}

/** Ereignisse, die ein neuer Vertrag erledigt (Gehaltsforderung des Beraters). */
const SETTLED_BY_CONTRACT = new Set(['berater']);
/** Offene Gehaltsforderungen dieses Spielers als erledigt markieren (Wunsch Pascal: nach dem Vertrag keine offene Entscheidung mehr). */
function settleWageDemands(g: Game, p: Player, today: string): void {
  for (const m of personOf(g).messages) {
    const ref = m.eventRef;
    if (!ref || ref.resolved || ref.playerId !== p.id || !SETTLED_BY_CONTRACT.has(ref.type)) continue;
    ref.resolved = 'vertrag';
    m.actionRequired = false;
    m.resultText = `Erledigt: ${p.fullName} hat am ${today.slice(8, 10)}.${today.slice(5, 7)}.${today.slice(0, 4)} einen neuen Vertrag unterschrieben.`;
  }
}

/** Vertrag schließen: Gehalt, Laufzeit, Bausteine, Einmalzahlungen, Zusagen, Kabine. */
function applyRenewal(g: Game, p: Player, t: ContractTerms, today: string): string {
  if (p.isYouth) return applyFollowUp(g, p, t, today);
  const club = g.clubs[g.managedClubId];
  p.contract.weeklyWage = Math.round(t.wage * 1e4) / 1e4;
  const endYear = Math.max(seasonEndYear(today) + t.years, Number(p.contract.expiryDate.slice(0, 4)) + 1);
  p.contract.expiryDate = `${endYear}-06-30`;
  applyContractExtras(g, p, t, today, true);
  // Rolle im Kader: vereinbart = Zusage (game/squadRolesGame.ts).
  if (t.role) setRole(g, p, t.role, 'neg', today);
  p.contract.satisfaction = clamp((p.contract.satisfaction ?? 60) + 12, 0, 100);
  const scale = economyScale(yearOf(today));
  if (t.signing > 0) { book(club.finances, today, -Math.round(t.signing * scale), 'transfer_expense', `Handgeld ${p.fullName} (Verlängerung)`, true); club.finances.transferBudget -= t.signing; }
  if (t.agent > 0) { book(club.finances, today, -Math.round(t.agent * scale), 'transfer_expense', `Beraterprovision ${p.fullName}`, true); club.finances.transferBudget -= t.agent; }
  // Zusagen: ab März gelten sie für die nächste Saison (sonst wäre die laufende kaum noch zu beeinflussen).
  if (t.promises.length) {
    const late = Number(today.slice(5, 7)) >= 3 && Number(today.slice(5, 7)) <= 6;
    const season = late ? seasonLabel(Number(g.season.slice(0, 4)) + 1) : g.season;
    p.promises = [...(p.promises ?? []), ...t.promises.map((type) => ({ type, madeOn: today, season, result: undefined }))];
  }
  logRenewal(g, p, club.id, today);
  moraleJolt(g, p, 6, 'Vertrag verlängert', today);
  const st = p.contract.talks?.neg;
  const sum = termsSummary(t);
  pushMessage(personOf(g).messages, makeMessage({
    date: today, category: 'contract', from: 'Sportdirektor', relatedId: p.id,
    subject: `${p.fullName} verlängert bis ${p.contract.expiryDate.slice(0, 4)}`,
    shortText: `Neues Gehalt: ${fmtWage(p.contract.weeklyWage)}.`,
    bodyText: `${p.fullName} hat seinen Vertrag verlängert. Laufzeit bis 30.06.${p.contract.expiryDate.slice(0, 4)}.\n\nVereinbart: ${sum}.${t.role ? `\n\nKaderstatus: ${ROLE_DEF[t.role].label} – erwartet ${Math.round(roleNeed(t.role, year0(g)) * 100)} % der möglichen Einsatzminuten, gemessen über die Saison.` : ''}${t.promises.length ? `\n\nZusagen: ${t.promises.map((x) => PROMISES[x].label).join(', ')} – sie werden am Saisonende geprüft.` : ''}`,
  }));
  settleWageDemands(g, p, today);
  // Gesprächsstand als „einig“ behalten (Anzeige des Verlaufs), Versuche zurücksetzen.
  p.contract.talks = st ? { season: `${seasonEndYear(today) - 1}`, attempts: 0, neg: { ...st, status: 'agreed' } } : undefined;
  return `${p.fullName} unterschreibt bis 30.06.${endYear}.`;
}

/**
 * Folgevertrag eines Jugendspielers im letzten A-Jugend-Jahr (game/youthFollowUp.ts): Profivertrag ab
 * 1. Juli – Gehalt gilt erst dann (`Player.followUp`), Laufzeit ab der nächsten Saison, Einmalzahlungen sofort.
 */
function applyFollowUp(g: Game, p: Player, t: ContractTerms, today: string): string {
  const club = g.clubs[g.managedClubId];
  const wage = Math.round(t.wage * 1e4) / 1e4;
  const endYear = seasonEndYear(today) + t.years;
  p.contract.expiryDate = `${endYear}-06-30`;
  p.followUp = { wage, date: today };
  applyContractExtras(g, p, t, today, true);
  p.contract.satisfaction = clamp((p.contract.satisfaction ?? 60) + 12, 0, 100);
  const scale = economyScale(yearOf(today));
  if (t.signing > 0) { book(club.finances, today, -Math.round(t.signing * scale), 'transfer_expense', `Handgeld ${p.fullName} (Profivertrag)`, true); club.finances.transferBudget -= t.signing; }
  if (t.agent > 0) { book(club.finances, today, -Math.round(t.agent * scale), 'transfer_expense', `Beraterprovision ${p.fullName}`, true); club.finances.transferBudget -= t.agent; }
  if (t.promises.length) p.promises = [...(p.promises ?? []), ...t.promises.map((type) => ({ type, madeOn: today, season: seasonLabel(Number(g.season.slice(0, 4)) + 1), result: undefined }))];
  const st = p.contract.talks?.neg;
  pushMessage(personOf(g).messages, makeMessage({
    date: today, category: 'contract', from: 'Sportdirektor', relatedId: p.id,
    subject: `${p.fullName} unterschreibt seinen ersten Profivertrag`,
    shortText: `Ab 1. Juli im Profikader – ${fmtWage(wage)}, bis ${endYear}.`,
    bodyText: `${p.fullName} hat einen Profivertrag ab dem 1. Juli unterschrieben (bis 30.06.${endYear}). Bis dahin spielt er weiter in der A-Jugend, danach kommt er in den Profikader.\n\nVereinbart: ${termsSummary(t)}.${t.role ? `\n\nKaderstatus ab der neuen Saison: ${ROLE_DEF[t.role].label}.` : ''}`,
  }));
  settleFollowUpMessages(g, p, today);
  p.contract.talks = st ? { season: `${seasonEndYear(today) - 1}`, attempts: 0, neg: { ...st, status: 'agreed' } } : undefined;
  return `${p.fullName} unterschreibt einen Profivertrag ab 1. Juli bis 30.06.${endYear}.`;
}

/** Gesprächsstand für die Oberfläche (frisch gerechnet). */
export function renewalState(g: Game, pid: string): { st: NegState | null; d: NegDemand | null; ctx: NegCtx | null; blocked: string | null } {
  const p = ownTalkPlayer(g, pid);
  if (!p) return { st: null, d: null, ctx: null, blocked: 'Spieler nicht gefunden.' };
  const st = openRenewal(g, pid);
  if (typeof st === 'string') {
    const prev = p.contract.talks?.neg as NegState | undefined;
    return { st: prev ?? null, d: null, ctx: null, blocked: st };
  }
  const { ctx } = renewCtx(g, p);
  return { st, d: buildDemand(p, ctx), ctx, blocked: null };
}

/** Wert eines Angebots relativ zur Schwelle – nur für Tests/Bilanz, nie im UI als Zahl. */
export function offerRatio(g: Game, pid: string, t: ContractTerms): number {
  const p = ownTalkPlayer(g, pid)!;
  const { ctx } = renewCtx(g, p);
  const d = buildDemand(p, ctx);
  return packageValue(sanitizeTerms(t, d), d, ctx) / d.reservation;
}
