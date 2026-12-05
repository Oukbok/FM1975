// =============================================================================
// ABSAGE: Spieler, die viel zu gut für deinen Verein sind (Wunsch Pascal 12/2026:
// „Fragt man einen Spieler an, der viel zu gut für den Verein ist, sagt er sofort ab“)
// -----------------------------------------------------------------------------
// Dieselbe Rechnung wie bei den KI-Vereinen (game/playerWishesGame.ts `willJoin`,
// realistische KI-Transfers): Ein KI-Verein bekommt einen Spieler nur, wenn sein Reiz
// (`clubAppeal`, 0..100) plus Zufall ±7 mindestens 45 erreicht, und kauft kaum Spieler, die
// mehr als 6–8 Punkte über seinem Ruf liegen (Anziehungskraft, game/starMarket.ts). Du
// bekommst eine sofortige Absage (statt einer Verhandlung), wenn beides deutlich verfehlt ist:
//   • Stärke ≥ Ruf deines Vereins + 8 („viel zu gut“) und
//   • Reiz < 38 + 0,6 je Punkt über dieser Lücke (höchstens 50) – unter 38 käme auch kein
//     KI-Verein je zum Zug; je größer die Lücke, desto weniger reicht ein „zögerlich“.
// Erzrivalen-Absagen (dealBreaker) laufen wie bisher über den Gesprächsverlauf.
// Die Anzeige (Gesicht, Satz des Spielers bzw. Beraters, Gründe) hängt sich über
// `setRefusalListener` ein (components/transfer/RefusalPopup.tsx).
// =============================================================================
import type { Club, Player } from '../types';
import type { Game } from './state';
import { yearOf } from '../engine/economy';
import { agentBlocks, agentFor } from './agents';
import { personaOf } from '../engine/persona';
import { playsEurope, wishesFor, type Wishes } from './playerWishesGame';

/** Ab dieser Lücke Stärke − Ruf gilt ein Spieler als „viel zu gut“ (Anziehungskraft der KI: Ruf + 6 bzw. + 8). */
export const REFUSAL_GAP = 8;

export interface TransferRefusal {
  playerId: string;
  name: string;
  /** Schnappschuss für das Gesicht (Weltspieler werden nach der Absage wieder verworfen). */
  who: Pick<Player, 'id' | 'face' | 'dateOfBirth' | 'age' | 'fullName'>;
  pos: Player['naturalPosition'];
  clubName: string;
  /** Wer spricht: der Spieler selbst oder sein Berater. */
  speaker: 'spieler' | 'berater';
  /** Name des Beraters (game/agents.ts), wenn er spricht. */
  agentName?: string;
  /** Kurzer Satz im Ton des Sprechers. */
  quote: string;
  /** Gründe, die wichtigsten zuerst (2–3 kurze Zeilen). */
  reasons: string[];
  /** Kurzfassung für Hinweiszeilen. */
  text: string;
}

const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const pick = <T,>(list: T[], seed: string): T => list[hash(seed) % list.length];

/** Liegt die Absage-Schwelle vor? (rein, ohne Anzeige) */
export function refusesClub(p: Player, own: Club, w: Wishes): boolean {
  const gap = p.overall - (own.reputation ?? 50);
  if (gap < REFUSAL_GAP || w.appeal.dealBreaker) return false;
  const limit = Math.min(50, 38 + (gap - REFUSAL_GAP) * 0.6);
  return w.appeal.score < limit;
}

/** Gründe in Spielersprache aus den Faktoren des Reizes (nur die negativen) und der Lage. */
function reasonsFor(g: Game, p: Player, own: Club, w: Wishes, seller: Club | undefined): { key: string; text: string }[] {
  const out: { key: string; text: string }[] = [];
  const cur = seller?.name ?? 'seinem Verein';
  const curEuro = !!seller && !!g.clubs[seller.id] && playsEurope(g, seller.id);
  if (curEuro && !w.ctx.buyerEuro) out.push({ key: 'euro', text: `Spielt mit ${cur} im Europapokal` });
  if (seller && (seller.reputation ?? 0) >= (own.reputation ?? 0) + 6) out.push({ key: 'size', text: `${cur} ist eine Nummer größer` });
  for (const f of w.appeal.factors) {
    if (f.value > -2) continue;
    if (f.key === 'level') out.push({ key: 'level', text: 'Euer Verein ist zu klein für ihn' });
    else if (f.key === 'tier') out.push({ key: 'tier', text: 'Will nicht unterhalb der 1. Liga spielen' });
    else if (f.key === 'size' && !out.some((x) => x.key === 'size')) out.push({ key: 'size', text: 'Ein Wechsel wäre für ihn ein Rückschritt' });
    else if (f.key === 'loyal') out.push({ key: 'loyal', text: `Fühlt sich bei ${cur} wohl` });
    else if (f.key === 'region') out.push({ key: 'region', text: 'Will in seiner Heimat bleiben' });
    else if (f.key === 'abroad') out.push({ key: 'abroad', text: 'Ein Umzug ins Ausland reizt ihn nicht' });
    else if (f.key === 'playtime') out.push({ key: 'playtime', text: 'Sieht bei euch keinen Stammplatz' });
  }
  if (!out.length) out.push({ key: 'level', text: 'Euer Verein ist zu klein für ihn' });
  return out.slice(0, 3);
}

/** Satz des Spielers bzw. Beraters – kurz, im Ton seiner Persönlichkeit. */
function quoteFor(p: Player, own: Club, key: string, agent: boolean, seed: string): string {
  const pe = personaOf(p);
  const club = own.name;
  const proud = pe.ehrgeiz >= 65 || pe.rampenlicht >= 70;
  if (agent) {
    const lines: Record<string, string[]> = {
      euro: [`Mein Mandant spielt um Titel in Europa. Das können Sie ihm nicht bieten.`, `Bei allem Respekt: Wir reden hier über Europapokal-Niveau.`],
      size: [`Für meinen Klienten wäre ${club} ein Schritt zurück. Kein Interesse.`, `Danke für den Anruf – aber das passt in keiner Hinsicht.`],
      level: [`Ganz ehrlich: ${club} ist nicht die Liga meines Mandanten.`, `Wir prüfen nur Angebote von Vereinen auf seinem Niveau.`],
      tier: [`Mein Mandant spielt erste Liga. Darüber müssen wir nicht reden.`],
      loyal: [`Er ist glücklich, wo er ist. Da gibt es nichts zu verhandeln.`],
      region: [`Die Familie bleibt, wo sie ist. Das hat Vorrang.`],
      abroad: [`Ein Umzug kommt für ihn derzeit nicht in Frage.`],
      playtime: [`Er will spielen, nicht auf der Bank sitzen. Danke, nein.`],
      agent: [`Nach allem, was war, bringe ich keinen meiner Spieler zu Ihnen.`, `Mit ${club} mache ich keine Geschäfte mehr. Guten Tag.`],
    };
    return pick(lines[key] ?? lines.level, seed);
  }
  const lines: Record<string, string[]> = {
    euro: proud ? [`Ich spiele um Titel in Europa. Warum sollte ich das aufgeben?`] : [`Mit meinem Verein bin ich im Europapokal dabei – das gebe ich nicht her.`],
    size: proud ? [`${club}? Das wäre ein Rückschritt für mich.`, `Ich will nach oben, nicht nach unten.`] : [`Danke für das Interesse, aber ich bleibe lieber, wo ich bin.`],
    level: proud ? [`Bei allem Respekt – ${club} ist nicht mein Niveau.`, `Ich habe andere Ziele als ${club}.`] : [`Ehrlich gesagt sehe ich mich bei einem größeren Verein.`],
    tier: [`Unterhalb der ersten Liga? Nein, danke.`],
    loyal: [`Ich fühle mich hier zu Hause. Ein Wechsel ist kein Thema.`],
    region: [`Meine Familie ist hier verwurzelt. Ich ziehe nicht weg.`],
    abroad: [`Ins Ausland? Das kommt für mich nicht in Frage.`],
    playtime: [`Ich will spielen. Bei euch sehe ich das nicht.`],
  };
  return pick(lines[key] ?? lines.level, seed);
}

/** Sofortige Absage für den eigenen Verein – oder null (dann normale Verhandlung). */
export function refusalFor(g: Game, p: Player, seller: Club | undefined, o: { freeAgent?: boolean } = {}): TransferRefusal | null {
  const own = g.clubs[g.managedClubId];
  if (!own || p.clubId === own.id) return null;
  const w = wishesFor(g, p, own, { freeAgent: o.freeAgent });
  // Zerrüttetes Verhältnis zu einem mächtigen Berater (game/agents.ts): Er schickt seinen Spieler gar nicht erst zu dir.
  const blocker = agentBlocks(g, p);
  if (!blocker && !refusesClub(p, own, w)) return null;
  const reasons = blocker ? [{ key: 'agent', text: `Sein Berater ${blocker.name} arbeitet nicht mehr mit dir zusammen` }, ...reasonsFor(g, p, own, w, seller).slice(0, 2)] : reasonsFor(g, p, own, w, seller);
  const ag = agentFor(g, p);
  const agent = !!ag;
  const quote = quoteFor(p, own, reasons[0].key, agent, `${p.id}|${own.id}`);
  return {
    playerId: p.id, name: p.fullName, who: { id: p.id, face: p.face, dateOfBirth: p.dateOfBirth, age: p.age, fullName: p.fullName },
    pos: p.naturalPosition, clubName: seller?.name ?? '', speaker: agent ? 'berater' : 'spieler', agentName: ag?.name, quote,
    reasons: reasons.map((r) => r.text),
    text: `${p.lastName} sagt ab. ${reasons[0].text}.`,
  };
}

let listener: ((r: TransferRefusal) => void) | null = null;
/** Anzeige der Absage (einmal in der Spiel-Shell). Ohne Oberfläche (Tests) bleibt nur der Rückgabetext. */
export function setRefusalListener(fn: ((r: TransferRefusal) => void) | null): void { listener = fn; }
export function announceRefusal(r: TransferRefusal): void { listener?.(r); }
