// =============================================================================
// NUR NATIONALTRAINER (Wunsch Pascal 30.11.2026): Spielstart ohne eigenen Verein.
// -----------------------------------------------------------------------------
// Die Engine braucht weiterhin einen `managedClubId` (Spielerliga, Spielpläne,
// Nachrichtenbezug). Im Modus „nur Nationaltrainer“ ist das ein unsichtbarer
// Platzhalter-Verein (stärkster Verein der 1. Liga des Heimatlandes – steigt praktisch
// nie ab), den die KI wie in den Simulationen führt (`simAutoManage`: Kader, Verträge,
// Transfers, Budget, eigene Spiele im Spieltag). Die Oberfläche zeigt ihn nicht:
// Ansicht immer Nationalteam (shell/GameShell.tsx), Kopfleiste nur mit Flagge
// (shell/HeaderBar.tsx), keine Spiel-Vorschau/kein Spielbericht/kein Vereins-Briefing
// (shell/usePopupQueue.ts). Spielstand: optionales `game.nationalOnly`; fehlt = mit Verein.
// =============================================================================
import type { Game } from '../state';
import type { InboxMessage } from '../../types';
import { makeMessage, pushMessage } from '../../engine/messages';
import { addDaysISO } from '../../engine/trainingPlan';
import { hashStr } from '../../engine/leagues';
import { natName } from './nationalGame';
import { activeJob, nationalJob, nextCycleDef, tKey, tLong } from './nationalJob';
import { allStrengths } from './pool';
import { personOf } from '../person';

type G = Game & { simAutoManage?: boolean };

export const isNationalOnly = (g: Game): boolean => personOf(g).nationalOnly === true;

/** Beim Anlegen (game/newGame.ts) direkt nach dem Spielstand – vor Budget und Briefing. */
export function startNationalOnly(g: Game): void {
  personOf(g).nationalOnly = true;
  (g as G).simAutoManage = true;
}

/** Nach dem Laden (game/loadMigrations.ts): der Platzhalter-Verein bleibt bei der KI. */
export function ensureNationalOnly(g: Game): void {
  if (isNationalOnly(g)) { (g as G).simAutoManage = true; purgeClubMessages(g); }
}

// -----------------------------------------------------------------------------
// Posteingang ohne Verein (Wunsch Pascal 12/2026): keine Nachrichten des unsichtbaren Platzhalter-
// Vereins – kein Spielbericht, Monatsabschluss, Trainingsbericht, Pokal-/Hallen-Einladung, kein
// Kabinen-/Vertragsthema, keine Sprünge auf dessen Seiten. Bleiben: Verband und Nationalteam
// (`nt_*`), Pressestelle und allgemeine Fußballnachrichten (Sportredaktion, Sportpresse,
// Europapokal-Chronik …), sofern sie keinen Spieler/den Platzhalter-Verein betreffen.
// -----------------------------------------------------------------------------
/** Kategorien, die immer vom eigenen Verein handeln. */
const CLUB_CATS = new Set<InboxMessage['category']>(['board', 'training', 'match', 'cup', 'injury', 'contract', 'milestone']);
/** Absender aus dem Verein (auch „Name (Trainerstab)“). */
const CLUB_FROM = /^(Co-Trainer|Verein|Vereinsvorstand|Vorstand|Präsident|Mannschaftsrat|Kapitän|Sportdirektor|Trainerstab|Finanzabteilung|Geschäftsstelle|Leiter Jugendakademie|Jugend(trainer|leiter|abteilung)|Mannschaftsarzt|Saison-Briefing|Scout|Chefscout|Stadion|Fan|Marketing|Sponsoring)|\(Trainerstab\)|Spielbericht/;

/** Gehört die Nachricht ins Postfach des Nationaltrainers ohne Verein? */
export function nationalOnlyKeeps(g: Game, m: InboxMessage): boolean {
  if (m.from === 'Verband' || String(m.eventRef?.type ?? '').startsWith('nt_')) return true;
  if (CLUB_CATS.has(m.category) || CLUB_FROM.test(m.from)) return false;
  const club = g.clubs[g.managedClubId];
  const rel = m.relatedId ?? m.eventRef?.playerId;
  if (rel && (rel === g.managedClubId || g.players[rel]?.clubId === g.managedClubId || club?.youthPlayerIds?.includes(rel))) return false;
  return true;
}

/**
 * Vereinsnachrichten entfernen (Tagesende in day.ts, Anlegen, Laden). Offene Entscheidungen des
 * Platzhalter-Vereins trifft vorher die Standardwahl (`resolve`, wie nach Ablauf der Frist) –
 * so bleibt nichts hängen und nichts hält die Zeit an. Ohne `resolve` bleiben offene stehen.
 */
export function purgeClubMessages(g: Game, resolve?: (m: InboxMessage) => void): void {
  if (!isNationalOnly(g)) return;
  const keep: InboxMessage[] = [];
  for (const m of personOf(g).messages) {
    if (nationalOnlyKeeps(g, m)) { keep.push(m); continue; }
    if (m.eventRef && !m.eventRef.resolved && m.choices?.length) {
      if (!resolve) { keep.push(m); continue; }
      resolve(m);
    }
  }
  if (keep.length !== personOf(g).messages.length) personOf(g).messages = keep;
}

/** Begrüßung des Verbands statt des Vereinsvorstands (ersetzt die Vereinsnachricht). */
export function nationalWelcome(g: Game, nat: string): void {
  const name = personOf(g).manager.name;
  const land = natName(nat);
  // Vereinsbegrüßung und die Amtsantritts-Nachricht („neben deinem Verein …“) ersetzt diese eine Nachricht.
  const job = activeJob(g);
  personOf(g).messages = personOf(g).messages.filter((m) => !(m.category === 'board' && m.from === 'Vereinsvorstand') && !(m.from === 'Verband' && m.subject.startsWith('Du bist Nationaltrainer:')));
  const goal = job?.goal ? `\n\nDein Vertrag läuft bis zum Ende der ${job.untilKey}. Ziel des Verbandes: ${job.goal.label} (Rang ${job.goal.rank} von ${job.goal.of} nach Stärke).` : '';
  personOf(g).messages.unshift(makeMessage({
    date: g.calendar.currentDate, category: 'general', from: 'Verband',
    subject: `Willkommen als Nationaltrainer ${land}, ${name}!`,
    shortText: 'Der Verband stellt dich als neuen Nationaltrainer vor.',
    bodyText: `Sehr geehrte(r) ${name},\n\nherzlich willkommen als Nationaltrainer(in) ${land}! Du betreust ab sofort die Nationalmannschaft – ohne Verein, ganz auf das Nationalteam konzentriert.${goal}\n\nAlles zu Ziel, Vertrauen und Vertrag findest du unter Nationalteam. Beobachte Spieler im Spielerpool und über das Scouting; vor jedem Länderspielfenster nominierst du dein Aufgebot.\n\nSportliche Grüße\nDer Verband`,
    actionRequired: false,
  }));
  purgeClubMessages(g);
}

/**
 * Ohne Verein gibt es ohne Amt nichts zu tun: 14 Tage nach dem Amtsende (Vertragsende, Entlassung,
 * Rücktritt) bzw. 45 Tage nach einer Absage meldet sich ein anderer Verband – Nationen um den Rang
 * der letzten (nach Erfolg etwas besser, nach Entlassung schwächer), nicht die gerade verlassene.
 * Antwort wie jedes Angebot (`nt_offer`); ohne Antwort angenommen. Aus nationalDaily.
 */
export function nationalOnlyDaily(g: Game, today: string): void {
  const gg = g as G & { nationalOffer?: unknown; nationalDeclined?: Record<string, string> };
  if (!isNationalOnly(g) || activeJob(g) || gg.nationalOffer) return;
  const last = nationalJob(g);
  const ended = last?.ended?.date ?? today;
  const declinedAt = Object.values(gg.nationalDeclined ?? {}).sort().pop();
  if (today < addDaysISO(ended, 14) || (declinedAt && today < addDaysISO(declinedAt, 45))) return;
  const strength = allStrengths(g, today);
  const ranked = [...strength.entries()].sort((a, b) => b[1] - a[1]).map(([c]) => c);
  const r0 = last ? Math.max(0, ranked.indexOf(last.nat)) : 10;
  const shift = last?.ended?.reason === 'sacked' ? 4 : last?.ended?.reason === 'expired' && (last.trust ?? 0) >= 50 ? -2 : 1;
  const recent = new Set([last, ...(last?.prev ?? [])].filter((j) => j?.ended && j.ended.date > addDaysISO(today, -730)).map((j) => j!.nat));
  const pool = ranked.filter((nat, i) => i >= r0 + shift - 3 && i <= r0 + shift + 8 && !recent.has(nat) && !(gg.nationalDeclined?.[nat] && gg.nationalDeclined[nat] > addDaysISO(today, -730)) && nextCycleDef(nat, today));
  const list = pool.length ? pool : ranked.filter((nat) => !recent.has(nat) && nextCycleDef(nat, today));
  if (!list.length) return;
  const pick = list[hashStr(`${today}|ntonly|${last?.nat ?? ''}`) % Math.min(4, list.length)];
  const next = nextCycleDef(pick, today)!;
  gg.nationalOffer = { nat: pick, date: today, key: tKey(next) };
  const msg = makeMessage({
    date: today, category: 'contract', from: 'Verband', subject: `Angebot: Nationaltrainer von ${natName(pick)}?`, actionRequired: true,
    shortText: `${natName(pick)} sucht einen Nationaltrainer – und denkt an dich.`,
    bodyText: `Der Verband von ${natName(pick)} bietet dir das Amt des Nationaltrainers an, Vertrag bis zum Ende der ${tLong(next)}. ${natName(pick)} steht auf Rang ${ranked.indexOf(pick) + 1} nach Stärke.\n\nOhne Antwort gilt das Angebot nach zehn Tagen als angenommen; lehnst du ab, meldet sich in einigen Wochen ein anderer Verband.`,
  });
  msg.choices = [{ id: 'accept', label: 'Annehmen', hint: `Nationaltrainer von ${natName(pick)} bis zur ${tLong(next)}.` }, { id: 'decline', label: 'Ablehnen', hint: 'Du wartest auf ein anderes Angebot.' }];
  msg.eventRef = { type: 'nt_offer', deadline: addDaysISO(today, 10), defaultChoice: 'accept', data: { nat: pick } };
  pushMessage(personOf(g).messages, msg);
}
