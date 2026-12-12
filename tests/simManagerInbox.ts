// =============================================================================
// MANAGER-AUTOPILOT, Teil Postfach (tests/simManager.ts, MANAGER=1)
// -----------------------------------------------------------------------------
// Wunsch Pascal 12/2026: In den Test-Vorlagen entscheidet ein „Mensch“ alle
// Anfragen im Postfach – nicht die vorsichtige Standardwahl nach Fristablauf.
// Mit `simHuman` (game/simHuman.ts) kommen dafür auch die Angebote und Ereignisse
// eines Menschen an (Angebote für eigene Spieler, Leihanfragen, Abwerben von
// Mitarbeitern, Berater, Vereinsereignisse, Jugend-Rekrutierung).
// Der Autopilot liest das Postfach jeden Tag und antwortet am Tag nach dem Eingang
// über dieselbe Funktion wie die Knöpfe in der Nachricht (game/eventsGame.ts
// `chooseEventOption`). Regeln je Art: so, wie ein umsichtiger Manager entscheidet
// (Leistungsträger halten, Ergänzungsspieler gegen gutes Geld abgeben, Junge
// verleihen, Kabine zusammenhalten, Disziplin wahren, Geld nicht verschenken).
// Was hier fehlt, entscheidet er wie die Standardwahl.
// =============================================================================
import { clubMgmt } from '../src/game/clubMgmt';
import { personOf } from '../src/game/person';
import { champRecent } from './simManagerBoard';
import { chooseEventOption } from '../src/game/eventsGame';
import type { Game } from '../src/game/state';
import type { InboxMessage, Player } from '../src/types';

export const inboxStats = { answered: 0, sold: 0, loaned: 0, byType: {} as Record<string, number> };

const clubOf = (g: Game) => g.clubs[g.managedClubId];

/** Rang eines Spielers im eigenen Kader nach Stärke (1 = bester), ohne Jugend. */
function rankOf(g: Game, p: Player | undefined): number {
  if (!p) return 99;
  const sq = clubOf(g).playerIds.map((id) => g.players[id]).filter((x) => x && !x.isYouth).sort((a, b) => b.overall - a.overall);
  const i = sq.findIndex((x) => x.id === p.id);
  return i < 0 ? 99 : i + 1;
}

const has = (m: InboxMessage, id: string) => !!m.choices?.some((c) => c.id === id);
const pick = (m: InboxMessage, ...ids: string[]) => ids.find((id) => has(m, id)) ?? null;
const chance = (p: number) => Math.random() < p;

/** Entscheidung je Nachrichtenart; null = Standardwahl. */
function decide(g: Game, m: InboxMessage): string | null {
  const ref = m.eventRef!;
  const p = ref.playerId ? g.players[ref.playerId] : undefined;
  const club = clubOf(g);
  const bal = club.finances.balance;
  const mood = club.dressingRoom?.mood ?? 60;
  const d = ref.data ?? {};
  switch (ref.type) {
    // --- Angebote für eigene Spieler (game/aiOffers.ts) --------------------------------------
    case 'ai_offer': {
      if (!p) return 'ablehnen';
      const fee = Number(d.fee ?? 0), max = Number(d.max ?? fee);
      const value = Math.max(1, p.contract.transferValue ?? 1);
      const r = rankOf(g, p), wish = Number(d.wish ?? 0) === 1, broke = bal < 0;
      const good = fee >= value * 1.15;
      let sell = false;
      // Wie ein Verein dieser Größe: Stars gehen für eine große Ablöse, auch gegen den Willen des Trainers.
      if (r <= 3) sell = champRecent() >= 2 ? fee >= value * 1.1 && chance(0.85) : fee >= value * 1.5 && (wish || p.age >= 28 || chance(0.45));
      else if (r <= 11) sell = (champRecent() >= 2 && fee >= value * 1.1) || (wish && fee >= value * 1.05) || fee >= value * 1.3 || (p.age >= 29 && good) || (broke && fee >= value);
      else sell = fee >= value * 0.85 || wish || broke;
      if (!sell) return 'ablehnen';
      // Bei Stammspielern wird erst nachgelegt, wenn der Käufer Luft hat.
      if (r <= 11 && max > fee * 1.15 && chance(0.6)) return 'nachverhandeln';
      return 'annehmen';
    }
    // --- Leihanfragen anderer Vereine (game/loanMarket.ts) ------------------------------------
    case 'ai_loan_request': {
      if (!p) return 'nein';
      const r = rankOf(g, p);
      if (r <= 14) return 'nein';
      if (p.age <= 23 && has(m, 'mehr') && chance(0.3)) return 'mehr';
      return p.age <= 25 || r >= 18 ? 'leihen' : 'nein';
    }
    // --- Kaufoption eines Leihspielers (game/playerWishesGame.ts) -----------------------------
    case 'loan_option': {
      if (!p?.loan) return 'zurueck';
      const fee = p.loan.optionFee ?? 0;
      return rankOf(g, p) <= 14 && p.age <= 29 && bal > fee * 2.5 ? 'kaufen' : 'zurueck';
    }
    // --- Andere Vereine wollen einen Mitarbeiter (game/staffPoach.ts) -------------------------
    case 'staff_poach': {
      const s = clubMgmt(g).staff?.find((x) => x.id === ref.playerId);
      const wish = Number(d.wish ?? 0);
      if (!s) return 'ablehnen';
      const key = s.roleId === 'cheftrainer' || s.roleId === 'cotrainer' || s.roleId === 'chefscout' || s.roleId === 'mannschaftsarzt';
      if (key && s.quality >= 65 && bal > 0) return 'halten';
      return wish >= 60 || s.age >= 60 ? 'freigeben' : 'ablehnen';
    }
    // --- Spielerberater bieten ihre Klienten an (game/agentOffers.ts): erst mal Absage ---------
    case 'agent_offer': return 'nein';
    // --- Jugend (Rekrutierung, Sichtungstag) ---------------------------------------------------
    case 'youth_recruit': return Number(d.cost ?? 0) <= Math.max(0, bal) * 0.03 ? 'aufnehmen' : 'ablehnen';
    case 'youth_day': return 'aufnehmen';
    // --- Verletzungen: Empfehlung des Arztes; Leistungsträger manchmal früher zurück ----------
    case 'verletzung_frueh': return p && rankOf(g, p) <= 5 && chance(0.25) ? 'frueh' : 'plan';
    // --- Vorstand will den Cheftrainer loswerden (game/boardPressure.ts) ----------------------
    case 'board_coach': return Number(d.gap ?? 0) >= 5 && chance(0.5) ? 'entlassen' : 'stuetzen';
    // --- Kabine (game/dressingRoomEvents.ts) -------------------------------------------------
    case 'kabine_streit': return pick(m, 'schlichten');
    case 'kabine_forderung': return mood < 45 && Number(d.cost ?? 0) < Math.max(0, bal) * 0.01 ? 'erfuellen' : 'kompromiss';
    case 'kabine_integration': return pick(m, 'pate', 'sprachkurs', 'zeit');
    case 'kabine_abend': return bal > 0 ? 'ja' : 'nein';
    case 'kabine_gruppen': return 'sitzung';
    case 'kabine_predigt': return mood < 35 ? 'aufbauen' : chance(0.3) ? 'laut' : 'sachlich';
    // --- Zufallsereignisse um Spieler (engine/randomEvents.ts) --------------------------------
    case 'heimweh': return bal > 0 && p && rankOf(g, p) <= 14 ? 'familie' : 'gespraech';
    case 'kneipe': return chance(0.5) ? 'erlauben' : 'verbieten';
    case 'nachtleben': return p && rankOf(g, p) <= 3 ? 'strafe' : chance(0.3) ? 'tribuene' : 'strafe';
    case 'werbung': return p && rankOf(g, p) <= 11 && chance(0.4) ? 'nein' : 'ja';
    case 'berater': { const r = rankOf(g, p); return r <= 5 ? 'erhoehen' : r >= 17 ? 'liste' : 'ablehnen'; }
    case 'interview': return chance(0.75) ? 'intern' : 'chance';
    case 'wunderheiler': return 'nein';
    case 'socialmedia': return 'entschuldigung';
    // --- Ausrutscher auf Reisen (game/clubTrips.ts) -------------------------------------------
    case 'trip_scandal': return p && rankOf(g, p) <= 5 ? 'gespraech' : 'strafe';
    // --- Hallenturnier-Einladungen: zusagen -----------------------------------------------------
    case 'indoor_invite': return 'mix';
    default: break;
  }
  // Vereinsereignisse (game/clubEventsGame.ts)
  if (ref.type.startsWith('club:')) {
    const t = ref.type.slice(5);
    if (t === 'maezen') return bal < 0 || chance(0.4) ? 'annehmen' : 'ablehnen';
    if (t === 'krawall') return 'sicherheit';
    if (t === 'fanprotest') return 'gespraech';
    if (t === 'presse') return chance(0.25) ? 'interview' : 'schweigen';
    if (t === 'flutlicht') return bal > 0 ? 'sofort' : 'spaeter';
    if (t === 'probetraining') return 'vertrag';
  }
  // Privatleben (game/private/): ein Mensch entscheidet mal so, mal so.
  if (ref.type.startsWith('privat_') && m.choices?.length) return m.choices[Math.floor(Math.random() * m.choices.length)].id;
  return null;
}

/** Täglich: offene Entscheidungen ab dem Tag nach dem Eingang beantworten. */
export function managerInboxDaily(g: Game): void {
  const today = g.calendar.currentDate;
  for (const m of personOf(g).messages) {
    const ref = m.eventRef;
    if (!ref || ref.resolved || !m.choices?.length || m.date >= today) continue;
    const c = decide(g, m) ?? ref.defaultChoice ?? m.choices[0].id;
    if (!has(m, c)) continue;
    const pid = ref.playerId, before = pid ? g.players[pid]?.clubId : undefined;
    chooseEventOption(g, m, c);
    inboxStats.answered++;
    inboxStats.byType[ref.type] = (inboxStats.byType[ref.type] ?? 0) + 1;
    if (ref.type === 'ai_offer' && pid && g.players[pid]?.clubId !== before) inboxStats.sold++;
    if (ref.type === 'ai_loan_request' && c !== 'nein') inboxStats.loaned++;
  }
}

export function managerInboxReport(): string {
  const types = Object.entries(inboxStats.byType).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', ');
  const r = `   POSTFACH entschieden ${inboxStats.answered} (verkauft ${inboxStats.sold}, verliehen ${inboxStats.loaned}) | ${types || '-'}`;
  inboxStats.answered = inboxStats.sold = inboxStats.loaned = 0; inboxStats.byType = {};
  return r;
}
