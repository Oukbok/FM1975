// =============================================================================
// MANNSCHAFTSVERSAMMLUNG (Wunsch Pascal 8.12.2026, nach dem Vorbild anderer Manager):
// Der Trainer ruft die ganze Mannschaft zusammen – nach einer Krise oder vor einem
// wichtigen Spiel. Der Anlass bestimmt die Themen; wie es ankommt, hängt an der Lage
// (Stimmung, Ergebnisse, Professionalität, Führungsspieler, Titel des Vereins).
//   • Wirkung auf die Kabine: Teamstimmung ('*'), einzelne Spieler (Moral-Sprung).
//   • Vor einem wichtigen Spiel zusätzlich „Fokus“ für genau dieses Spiel
//     (`DressingRoomState.focus`, Match-Engine makeTeam: wirkt wie die Tagesform).
//   • Abstand 14 Tage wie die alte Mannschaftssitzung (`dr.meetings`), zu viele nutzen sich ab.
//   • Hinweis im Newscenter, wenn eine Krise beginnt oder ein großes Spiel ansteht
//     (`meetingHintDaily`, einmal je Anlass über Merker in `dr.flags`).
// Anzeige: views/squad/dressingRoom/MeetingModal.tsx. Rückmeldung nur in Worten
// (Körpersprache der Spieler), keine Zahlen – wie bei Pressekonferenzen.
// =============================================================================
import { economyScale, yearOf } from '../engine/economy';
import { book, weeklyWageBill } from '../engine/finances';
import { makeMessage, pushMessage } from '../engine/messages';
import type { Club, Player } from '../types';
import {
  addBoost, addBoostJolt, logRoom, meetingState, roomAnalysis, roomInputs, roomOf, setFlag, squadOf,
} from './dressingRoomGame';
import { recordBook } from './clubRecords';
import type { Game } from './state';
import { personOf } from './person';

const days = (a: string, b: string) => (Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export type MeetingKind = 'krise' | 'spiel' | 'ruhe';
export type MeetingTopic =
  | 'zusammenhalt' | 'klartext' | 'schuld' | 'ziele'
  | 'einschwoeren' | 'ruhe' | 'geschichte' | 'praemie'
  | 'aufbauen';

export interface NextGame { date: string; opp: string; comp: 'Liga' | 'Pokal' | 'Europapokal'; round?: string; home: boolean }

export interface MeetingOccasion {
  kind: MeetingKind;
  /** Überschrift des Anlasses, z. B. „Vier Spiele ohne Sieg“. */
  title: string;
  /** Ein, zwei Sätze zur Lage. */
  text: string;
  game?: NextGame;
}

/** `cost` nominal (Buchung), `costBase` in 1975-Basis (Anzeige über fmtPrice). */
export interface TopicDef { id: MeetingTopic; label: string; hint: string; cost?: number; costBase?: number }

export interface MeetingReaction { pid: string; tone: 'pos' | '' | 'neg'; text: string }
export interface MeetingResult {
  ok: boolean;
  text: string;
  /** Gesamturteil in Worten. */
  verdict?: 'Aufbruch' | 'Zustimmung' | 'Gemischt' | 'Unruhe';
  tone?: 'pos' | '' | 'neg';
  reactions?: MeetingReaction[];
  /** Fokus für das nächste Spiel gesetzt (Datum). */
  focusOn?: string;
}

// -----------------------------------------------------------------------------
// Anlass
// -----------------------------------------------------------------------------

/** Nächstes Pflichtspiel des eigenen Vereins (Liga, Landespokal, Europapokal) ab heute. */
export function nextGame(g: Game, today = g.calendar.currentDate): NextGame | undefined {
  const me = g.managedClubId;
  let best: NextGame | undefined;
  const take = (x: NextGame) => { if (x.date >= today && (!best || x.date < best.date)) best = x; };
  for (const m of g.fixtures) {
    if (m.result || (m.homeClubId !== me && m.awayClubId !== me)) continue;
    take({ date: m.date, opp: m.homeClubId === me ? m.awayClubId : m.homeClubId, comp: 'Liga', home: m.homeClubId === me });
  }
  const cups = [['Pokal', g.cup] as const, ...(['ec', 'cwc', 'uefa'] as const).map((k) => ['Europapokal', g.euroCups?.[k]] as const)];
  for (const [comp, cup] of cups) {
    for (const r of cup?.rounds ?? []) {
      for (const t of r.ties ?? []) {
        if (t.played || (t.homeClubId !== me && t.awayClubId !== me)) continue;
        if (t.legs?.length) {
          for (const l of t.legs) if (!l.played && (l.home === me || l.away === me)) take({ date: l.date, opp: l.home === me ? l.away : l.home, comp, round: r.name, home: l.home === me });
        } else take({ date: t.date, opp: t.homeClubId === me ? t.awayClubId : t.homeClubId, comp, round: r.name, home: t.homeClubId === me });
      }
      for (const gr of r.groups ?? []) for (const m of gr.matches) {
        if (m.hg != null || (m.home !== me && m.away !== me)) continue;
        take({ date: m.date, opp: m.home === me ? m.away : m.home, comp, round: r.name, home: m.home === me });
      }
    }
  }
  return best;
}

/** Warum das nächste Spiel wichtig ist (oder null). */
export function bigGameReason(g: Game, ng: NextGame): string | null {
  const me = g.clubs[g.managedClubId], opp = g.clubs[ng.opp];
  if (!me || !opp) return null;
  if (ng.comp === 'Europapokal') return `Europapokal${ng.round ? `, ${ng.round}` : ''} gegen ${opp.name}`;
  if (ng.comp === 'Pokal' && ng.round && /Finale|Halbfinale|Viertelfinale/.test(ng.round)) return `Landespokal, ${ng.round} gegen ${opp.name}`;
  if (me.city && me.city === opp.city) return `Derby gegen ${opp.name}`;
  if (ng.comp !== 'Liga') return null;
  const rows = g.table.rows;
  const ra = rows.find((r) => r.clubId === me.id), rb = rows.find((r) => r.clubId === opp.id);
  if (!ra || !rb || ra.played < 8) return null;
  const close = Math.abs(ra.points - rb.points) <= 4, n = rows.length;
  if (ra.position <= 3 && rb.position <= 3 && close) return `Spitzenspiel gegen ${opp.name}`;
  if (ra.position > n - 4 && rb.position > n - 5 && close) return `Kellerduell gegen ${opp.name}`;
  return null;
}

/** Krise: lange ohne Sieg oder Stimmung im Keller (oder null). */
export function crisisReason(g: Game, club: Club): string | null {
  const dr = roomOf(club);
  const form = g.table.rows.find((r) => r.clubId === club.id)?.form ?? [];
  let winless = 0;
  for (let i = form.length - 1; i >= 0 && form[i] !== 'W'; i--) winless++;
  let losses = 0;
  for (let i = form.length - 1; i >= 0 && form[i] === 'L'; i--) losses++;
  if (losses >= 3) return `${losses} Niederlagen in Folge`;
  if (winless >= 4) return `${winless} Spiele ohne Sieg`;
  if (dr.mood < 40) return 'Die Stimmung in der Kabine ist im Keller';
  return null;
}

const WORD = ['null', 'ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn'];
const spell = (s: string) => s.replace(/^(\d+) /, (_, n) => `${(WORD[+n] ?? n).replace(/^./, (c: string) => c.toUpperCase())} `);

export function meetingOccasion(g: Game): MeetingOccasion {
  const club = g.clubs[g.managedClubId];
  const today = g.calendar.currentDate;
  const ng = nextGame(g, today);
  const soon = ng && days(today, ng.date) <= 4 ? ng : undefined;
  const big = soon ? bigGameReason(g, soon) : null;
  const crisis = crisisReason(g, club);
  if (big && soon) {
    const when = days(today, soon.date);
    return { kind: 'spiel', title: big, game: soon,
      text: `${when === 0 ? 'Heute' : when === 1 ? 'Morgen' : `In ${when} Tagen`} geht es ${soon.home ? 'zu Hause' : 'auswärts'} um viel. ${crisis ? `Dazu kommt: ${crisis.replace(/^./, (c) => c.toLowerCase())}.` : 'Die Mannschaft spürt, was auf dem Spiel steht.'}` };
  }
  if (crisis) return { kind: 'krise', title: spell(crisis), text: 'Die Köpfe hängen, in der Kabine wird mehr getuschelt als geredet. Jetzt kommt es darauf an, was du sagst.', game: ng };
  return { kind: 'ruhe', title: 'Kein besonderer Anlass', text: 'Es läuft normal. Eine Versammlung ohne Anlass wirkt schwächer, kann aber die Stimmung pflegen.', game: ng };
}

export function meetingTopics(g: Game, kind: MeetingKind): TopicDef[] {
  const scale = economyScale(yearOf(g.calendar.currentDate));
  const club = g.clubs[g.managedClubId];
  const bill = Math.max(500, weeklyWageBill(club, g.players)); // Gehälter in 1975-Basis
  if (kind === 'krise') return [
    { id: 'zusammenhalt', label: 'Zusammenhalt beschwören', hint: 'Gemeinsam da raus. Hilft, wenn die Führungsspieler mitziehen.' },
    { id: 'klartext', label: 'Klartext reden', hint: 'So geht es nicht weiter. Wirkt bei Profis, kränkt Empfindliche.' },
    { id: 'schuld', label: 'Schuld auf dich nehmen', hint: 'Druck raus, die Spieler atmen auf. Sicher, aber nur kleiner Schub.' },
    { id: 'ziele', label: 'Kleine Ziele setzen', hint: 'Nur das nächste Spiel zählt. Ruhig, wenig Risiko.' },
  ];
  if (kind === 'spiel') return [
    { id: 'einschwoeren', label: 'Auf das Spiel einschwören', hint: 'Großer Abend, großer Einsatz. Junge, nervöse Teams kann es lähmen.' },
    { id: 'ruhe', label: 'Ruhe ausstrahlen', hint: 'Ein Spiel wie jedes andere. Hilft nervösen Mannschaften.' },
    { id: 'geschichte', label: 'An große Abende erinnern', hint: 'Die Titel des Vereins als Ansporn. Ohne Titel wirkt es dünn.' },
    { id: 'praemie', label: 'Sonderprämie versprechen', hint: 'Zieht fast immer, kostet ein Wochengehalt der Mannschaft.', cost: Math.round(bill * scale), costBase: bill },
  ];
  return [
    { id: 'aufbauen', label: 'Stimmung pflegen', hint: 'Lob für die letzten Wochen. Kleiner Schub, kaum Risiko.' },
    { id: 'klartext', label: 'Klartext reden', hint: 'Ohne Anlass versteht das kaum einer.' },
    { id: 'ziele', label: 'Ziele für die nächsten Wochen', hint: 'Richtung vorgeben. Kleine Wirkung.' },
  ];
}


// -----------------------------------------------------------------------------
// Versammlung abhalten
// -----------------------------------------------------------------------------

const REACT: Record<'pos' | '' | 'neg', string[]> = {
  pos: ['nickt entschlossen', 'klatscht in die Hände', 'steht als Erster auf', 'redet danach auf die Jüngeren ein', 'ballt die Faust', 'sagt: „Wir ziehen das durch.“'],
  '': ['hört aufmerksam zu', 'nickt kurz', 'sagt nichts', 'schaut nachdenklich', 'wartet ab'],
  neg: ['schaut zu Boden', 'verschränkt die Arme', 'schüttelt kaum merklich den Kopf', 'wirkt gekränkt', 'murmelt etwas zum Nebenmann'],
};

export function holdMeeting(g: Game, topic: MeetingTopic, rng: () => number = Math.random): MeetingResult {
  const club = g.clubs[g.managedClubId];
  const today = g.calendar.currentDate;
  const dr = roomOf(club);
  const st = meetingState(g);
  if (st.nextOn) return { ok: false, text: `Die letzte Versammlung ist erst wenige Tage her – wieder ab ${st.nextOn.split('-').reverse().join('.')}.` };
  const occ = meetingOccasion(g);
  const def = meetingTopics(g, occ.kind).find((t) => t.id === topic);
  if (!def) return { ok: false, text: 'Dieses Thema passt gerade nicht.' };
  if (def.cost && club.finances.balance < def.cost) return { ok: false, text: 'Für eine Sonderprämie ist kein Geld da.' };

  const a = roomAnalysis(g, club);
  const { ctx } = roomInputs(g, club);
  const squad = squadOf(g, club);
  const lead = leadMoraleOf(g, a.leaders);
  const prof = avg(squad, (p) => p.development.professionalism ?? 50);
  const nerve = avg(squad, (p) => p.attributes.composure ?? 50);
  const young = avg(squad, (p) => p.age) < 24;
  const titles = recordBook(g)?.titles?.[club.id]?.length ?? 0;
  const wear = st.wear;
  const bonus = occ.kind === 'ruhe' ? 0.5 : 1;
  const roll = rng();

  // Wirkung: Stimmung (mood), Fokus fürs Spiel (focus), Erfolg (p = Chance)
  let p = 0.6, mood = 0, focus = 0, form = 0, lose = 0;
  switch (topic) {
    case 'zusammenhalt': p = 0.45 + (lead - 50) / 90 + (a.cohesion - 50) / 200; mood = 8; lose = -2; break;
    case 'klartext': p = occ.kind === 'ruhe' ? 0.2 : 0.3 + (prof - 50) / 60 - (dr.mood < 30 ? 0.15 : 0); mood = 7; form = 2; lose = -6; break;
    case 'schuld': p = 0.85; mood = 4; lose = 0; break;
    case 'ziele': p = 0.7; mood = 3; lose = -1; break;
    case 'aufbauen': p = (ctx.ppg ?? 1.3) >= 1.3 ? 0.8 : 0.55; mood = 3; lose = -1; break;
    case 'einschwoeren': p = 0.55 + (nerve - 50) / 80 - (young ? 0.15 : 0) + (lead - 50) / 150; mood = 3; focus = 0.018; lose = -2; break;
    case 'ruhe': p = 0.75 + (50 - nerve) / 200; mood = 2; focus = 0.01; lose = 0; break;
    case 'geschichte': p = titles >= 3 ? 0.8 : titles >= 1 ? 0.6 : 0.25; mood = 4; focus = 0.014; lose = -1; break;
    case 'praemie': p = 0.9; mood = 3; focus = 0.012; lose = -1; break;
  }
  p = clamp(p, 0.05, 0.95);
  const ok = roll < p;
  const great = ok && roll < p * 0.35;
  const scale = (great ? 1.3 : 1) * wear * bonus;

  (dr.meetings ??= []).push(today);
  if (def.cost) book(club.finances, today, -def.cost, 'other', 'Sonderprämie für das nächste Spiel', true);
  let text: string;
  if (wear < 0.4) {
    addBoost(dr, '*', -3, 'Versammlung zu viel', today, 21);
    text = 'Schon wieder eine Versammlung? Die Spieler können es nicht mehr hören.';
  } else if (ok) {
    addBoost(dr, '*', mood * scale, `Mannschaftsversammlung: ${def.label}`, today, 25);
    if (form) for (const pl of squad) pl.form = clamp((pl.form ?? 50) + form, 0, 100);
    text = SUCCESS[topic](great);
  } else {
    if (lose) addBoost(dr, '*', lose * wear, `Versammlung verpufft: ${def.label}`, today, 21);
    text = FAIL[topic];
  }
  // Fokus fürs nächste Spiel (nur mit Anlass „wichtiges Spiel“): wirkt in genau diesem Spiel.
  let focusOn: string | undefined;
  if (focus && occ.game) {
    const f = ok ? 1 + focus * (great ? 1.25 : 1) * Math.max(0.5, wear) : topic === 'einschwoeren' && young ? 0.99 : 1;
    if (f !== 1) { dr.focus = { date: occ.game.date, f: Math.round(f * 1000) / 1000, label: def.label }; focusOn = occ.game.date; }
  }

  // Reaktionen: Kapitän, Mannschaftsrat, ein Außenseiter, Rest nach Moral
  const order = uniq([dr.captainId, ...(dr.council ?? []), ...a.leaders, ...a.outsiders.slice(0, 1), ...squad.slice().sort((x, y) => (y.moraleScore ?? 60) - (x.moraleScore ?? 60)).map((x) => x.id)])
    .filter((id) => squad.some((x) => x.id === id)).slice(0, 7);
  // Riskante Themen spalten, wenn sie scheitern; milde verpuffen nur.
  const risky = topic === 'klartext' || topic === 'einschwoeren' || topic === 'zusammenhalt';
  const reactions: MeetingReaction[] = order.map((pid, i) => {
    const pl = g.players[pid];
    const outsider = a.outsiders.includes(pid);
    const sensitive = (pl.development.professionalism ?? 50) < 40 && topic === 'klartext';
    let tone: 'pos' | '' | 'neg' = ok ? (rng() < 0.65 ? 'pos' : '') : (rng() < (risky ? 0.5 : 0.15) ? 'neg' : '');
    if (outsider && rng() < 0.5) tone = ok ? '' : 'neg';
    if (sensitive) tone = 'neg';
    const list = REACT[tone];
    return { pid, tone, text: list[(i + Math.floor(rng() * list.length)) % list.length] };
  });
  // Einzelne Spieler spüren es zusätzlich (Moral-Sprung, klein)
  for (const r of reactions) if (r.tone) addBoostJolt(g, dr, r.pid, r.tone === 'pos' ? 2 * wear : -2, `Versammlung: ${def.label}`, today, 21);

  const posN = reactions.filter((r) => r.tone === 'pos').length, negN = reactions.filter((r) => r.tone === 'neg').length;
  const verdict: MeetingResult['verdict'] = !ok ? (risky && negN >= 3 ? 'Unruhe' : 'Gemischt') : great || posN >= 5 ? 'Aufbruch' : 'Zustimmung';
  const tone = verdict === 'Unruhe' ? 'neg' : verdict === 'Gemischt' ? '' : 'pos';
  if (wear < 0.8 && wear >= 0.4) text += ' Die letzte Versammlung ist nicht lange her, die Worte nutzen sich ab.';
  logRoom(dr, today, `Mannschaftsversammlung (${def.label}): ${text}`);
  return { ok: true, text, verdict, tone, reactions, focusOn };
}

const SUCCESS: Record<MeetingTopic, (great: boolean) => string> = {
  zusammenhalt: (x) => x ? 'Die Ansprache trifft den Nerv. Die Mannschaft rückt sichtbar zusammen.' : 'Die Führungsspieler ziehen mit, die Köpfe gehen wieder hoch.',
  klartext: (x) => x ? 'Deutliche Worte, die ankommen. Im Training wird wieder gerannt.' : 'Die Mannschaft nimmt die Kritik an.',
  schuld: () => 'Die Spieler atmen auf. Der Druck ist raus, jetzt bist du in der Pflicht.',
  ziele: () => 'Ruhige Versammlung. Alle wissen, worauf es jetzt ankommt.',
  aufbauen: () => 'Gute Stimmung, die Mannschaft hört gern zu.',
  einschwoeren: (x) => x ? 'Gänsehaut in der Kabine. Diese Mannschaft brennt auf das Spiel.' : 'Die Mannschaft ist heiß auf das Spiel.',
  ruhe: () => 'Deine Ruhe überträgt sich. Niemand wirkt nervös.',
  geschichte: (x) => x ? 'Die alten Bilder wirken. Jeder will Teil der Geschichte werden.' : 'Die Erinnerung an große Abende spornt an.',
  praemie: () => 'Die Prämie zieht. Alle wissen, wofür sie laufen.',
};
const FAIL: Record<MeetingTopic, string> = {
  zusammenhalt: 'Die Führungsspieler ziehen nicht richtig mit, die Versammlung verpufft.',
  klartext: 'Die Mannschaft fühlt sich ungerecht behandelt.',
  schuld: 'Freundliches Nicken, mehr nicht.',
  ziele: 'Die Versammlung bleibt ohne Wirkung.',
  aufbauen: 'Freundliches Nicken, mehr nicht.',
  einschwoeren: 'Zu viel Druck: Einige wirken jetzt eher verkrampft.',
  ruhe: 'Die Ruhe kommt nicht an, die Nervosität bleibt.',
  geschichte: 'Die alten Geschichten erreichen die Mannschaft nicht.',
  praemie: 'Die Spieler nehmen das Geld gern, mehr Einsatz zeigt sich nicht.',
};

const avg = (ps: Player[], f: (p: Player) => number) => (ps.length ? ps.reduce((s, p) => s + f(p), 0) / ps.length : 50);
const uniq = (xs: (string | undefined)[]) => [...new Set(xs.filter((x): x is string => !!x))];
function leadMoraleOf(g: Game, ids: string[]): number {
  const ls = ids.map((id) => g.players[id]).filter(Boolean);
  return ls.length ? ls.reduce((s, p) => s + (p.moraleScore ?? 60), 0) / ls.length : 60;
}

// -----------------------------------------------------------------------------
// Hinweis im Newscenter
// -----------------------------------------------------------------------------

/** Täglich (eigener Verein): einmal je Anlass melden, dass eine Versammlung sinnvoll wäre. */
export function meetingHintDaily(g: Game, today: string): void {
  const club = g.clubs[g.managedClubId];
  if (!club) return;
  const dr = roomOf(club);
  if (dr.focus && dr.focus.date < today) delete dr.focus;
  if (meetingState(g).nextOn) return;
  const occ = meetingOccasion(g);
  if (occ.kind === 'ruhe') return;
  const key = occ.kind === 'spiel' ? `mv:s:${occ.game?.date}` : `mv:k:${today.slice(0, 7)}`;
  if (dr.flags?.includes(key)) return;
  if (occ.kind === 'spiel' && (!occ.game || days(today, occ.game.date) !== 2)) return;
  setFlag(dr, key);
  pushMessage(personOf(g).messages, makeMessage({
    date: today, category: 'training', from: 'Co-Trainer',
    subject: occ.kind === 'spiel' ? `Vor dem großen Spiel: ${occ.title}` : `Kabine: ${occ.title}`,
    shortText: 'Eine Mannschaftsversammlung könnte jetzt helfen.',
    bodyText: `${occ.text}\n\nWenn du die Mannschaft zusammenrufen willst: Kader › Kabine › Mannschaftsversammlung.`,
  }));
}
