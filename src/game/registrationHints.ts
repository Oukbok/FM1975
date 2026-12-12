// =============================================================================
// HINWEISE DES TRAINERTEAMS ZUR MELDUNG (Wunsch Pascal: „Wenn man Gefahr läuft, dass der
// eigene Kader zu wenig Spieler einer Art hat für einen Wettbewerb, soll das Trainerteam
// einen darauf hinweisen mit Nachrichten in der Zentrale.“)
// -----------------------------------------------------------------------------
// Themen: Frist läuft ab, zu wenig Torhüter, zu wenig lokal Ausgebildete/Homegrown, zu
// viele Ausländer für Liste/Spielberichtsbogen, Einheimische knapp (ab 2006), Local
// Player, Neuzugänge nicht gemeldet. Nicht spammen: je Thema ein Schlüssel (Frist,
// Wechselfenster, Prüftag oder die Menge der Betroffenen) im optionalen
// `game.registration.hints`; derselbe Schlüssel meldet sich nie zweimal. Mehrere neue
// Themen am selben Tag = eine Nachricht.
// =============================================================================
import type { Game } from './state';
import { homeRules, countsAsForeign, lacksWorkPermit, matchForeignCap } from '../engine/registration';
import { euroRulesFor } from '../data/registrationRules';
import { inTransferWindow } from './transferTalks';
import { makeMessage, pushMessage } from '../engine/messages';
import { assocTrained, clubTrained, domesticStatus, euroRegistered, foreignLabel, ownInEurope, regState, seasonYear, squadOf } from './registrationGame';
import { compConfirmed, compDeadline, leagueRegistered, type CompKey } from './registrationComps';
import { personOf } from './person';

export interface RegHint { topic: string; key: string; text: string }

const fmt = (d: string) => `${d.slice(8, 10)}.${d.slice(5, 7)}.${d.slice(0, 4)}`;
const daysTo = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);
/** Schlüssel des laufenden Abschnitts: vor der Frist die Frist, danach das Wechselfenster; sonst null (nichts zu ändern). */
function phaseKey(g: Game, key: CompKey, d: string): string | null {
  const dl = compDeadline(g, key);
  if (dl && d <= dl) return `f${dl}`;
  if (!inTransferWindow(d)) return null;
  return `w${d.slice(0, 4)}${Number(d.slice(5, 7)) <= 8 ? 'S' : 'W'}`;
}
/** Nächster Prüftag der Kaderauflagen (1.9. bzw. 1.2.). */
function nextCheck(d: string): string {
  const y = Number(d.slice(0, 4)), md = d.slice(5);
  return md <= '09-01' && md > '02-01' ? `${y}-09-01` : md <= '02-01' ? `${y}-02-01` : `${y + 1}-02-01`;
}

/** Alle Hinweise, die heute zuträfen (ohne Rücksicht auf schon gemeldete). */
export function registrationHints(g: Game, d = g.calendar.currentDate): RegHint[] {
  const out: RegHint[] = [];
  const c = g.clubs[g.managedClubId];
  if (!c) return out;
  const year = seasonYear(g);
  const r = homeRules(year);
  const sq = squadOf(g, c);
  const comps: CompKey[] = ownInEurope(g) ? ['league', 'euro'] : ['league'];
  for (const key of comps) {
    const name = key === 'league' ? 'die Liga' : 'den Europapokal';
    const dl = compDeadline(g, key);
    if (!compConfirmed(g, key) && dl && d <= dl && daysTo(d, dl) <= 7) {
      out.push({ topic: `frist:${key}`, key: dl, text: `Die Meldung für ${name} ist noch offen, Frist ist der ${fmt(dl)}. Meldest du bis dahin nicht, melde ich nach meinem Vorschlag.` });
    }
    const ph = phaseKey(g, key, d);
    if (!ph) continue;
    const gk = sq.filter((p) => p.naturalPosition === 'TW').length;
    if (gk < 2) out.push({ topic: `gk:${key}`, key: ph, text: `Wir haben nur ${gk} Torhüter im Kader. Für ${name} brauchen wir mindestens zwei.` });
    if (key === 'league') {
      if (r.listLocal) {
        const [na, nc] = r.listLocal;
        const a = sq.filter((p) => assocTrained(p)).length, cl = sq.filter((p) => clubTrained(p, c)).length;
        if (a < na || cl < nc) out.push({ topic: 'local:league', key: ph, text: `Zu wenig lokal ausgebildete Spieler (${a}/${na}${nc ? `, im Verein ${cl}/${nc}` : ''}) – die Meldeliste wird kleiner.` });
      }
      const f = sq.filter((p) => countsAsForeign(p, year)).length;
      if (r.listForeign != null && f > r.listForeign) out.push({ topic: 'foreign:league', key: ph, text: `${f} ${foreignLabel(year)} im Kader, melden dürfen wir nur ${r.listForeign}.` });
      else { const cap = matchForeignCap(year); if (cap != null && f > cap + 2) out.push({ topic: 'foreign:league', key: ph, text: `${f} ${foreignLabel(year)} im Kader, im Spiel dürfen nur ${cap} auf den Bogen.` }); }
      const np = sq.filter((p) => lacksWorkPermit(p, year));
      if (np.length) out.push({ topic: 'permit', key: ph, text: `Ohne Arbeitserlaubnis nicht meldbar: ${np.map((p) => p.lastName).join(', ')}.` });
    } else {
      const e = euroRulesFor(year);
      if (e.homegrown) {
        const [na, nc] = e.homegrown;
        const a = sq.filter((p) => assocTrained(p)).length, cl = sq.filter((p) => clubTrained(p, c)).length;
        if (a < na || cl < nc) out.push({ topic: 'local:euro', key: ph, text: `Für die A-Liste fehlen Homegrown-Spieler (${a}/${na}, im Verein ${cl}/${nc}) – die Liste schrumpft.` });
      }
    }
    // Neuzugänge ohne Meldung (nur nach der Bestätigung)
    if (compConfirmed(g, key)) {
      const reg = new Set(key === 'league' ? leagueRegistered(g) : euroRegistered(g));
      const miss = sq.filter((p) => !reg.has(p.id) && (key === 'league' || euroRulesFor(year).listMax != null));
      if (miss.length && miss.length <= 6) out.push({ topic: `unreg:${key}`, key: miss.map((p) => p.id).sort().join(','), text: `Nicht für ${name} gemeldet: ${miss.map((p) => p.lastName).join(', ')}.` });
    }
  }
  // Kaderauflagen (Prüfung am 1.9./1.2.): Einheimische knapp, Local Player, Vertragsgrenze
  if (inTransferWindow(d)) {
    const st = domesticStatus(g);
    const k = nextCheck(d);
    if (st.minNational != null && st.national <= st.minNational) out.push({ topic: 'national', key: k, text: st.national < st.minNational ? `Nur ${st.national} einheimische Lizenzspieler – Pflicht sind ${st.minNational}. Prüfung am ${fmt(k)}.` : `Genau ${st.national} einheimische Lizenzspieler – verkaufen wir einen, verletzen wir die Auflage.` });
    if (st.local && (st.localAssoc < st.local[0] || st.localClub < st.local[1])) out.push({ topic: 'localSquad', key: k, text: `Local Player: ${st.localAssoc}/${st.local[0]} lokal, ${st.localClub}/${st.local[1]} im Verein ausgebildet. Prüfung am ${fmt(k)}.` });
    if (st.contractMax != null && st.contract > st.contractMax) out.push({ topic: 'contract', key: k, text: `${st.contract} ${foreignLabel(year)} unter Vertrag, erlaubt sind ${st.contractMax}. Prüfung am ${fmt(k)}.` });
  }
  return out;
}

/** Täglich: neue Hinweise (Thema + Schlüssel noch nicht gemeldet) als eine Nachricht des Co-Trainers. */
export function registrationHintsDaily(g: Game, d: string): void {
  if ((g as { simAutoManage?: boolean }).simAutoManage || d.slice(5, 7) === '06') return;
  const s = regState(g);
  const seen = (s.hints ??= {});
  const fresh = registrationHints(g, d).filter((h) => seen[h.topic] !== h.key);
  if (!fresh.length) return;
  for (const h of fresh) seen[h.topic] = h.key;
  const body = `Trainer, zur Meldung des Kaders:\n${fresh.map((h) => `• ${h.text}`).join('\n')}\n\nÜberblick und Meldung: Kader › Kader, Box „Registrierung“.`;
  pushMessage(personOf(g).messages, makeMessage({
    date: d, category: 'general', from: 'Co-Trainer', subject: fresh.length > 1 ? `Meldung: ${fresh.length} Hinweise des Trainerteams` : 'Hinweis zur Meldung',
    shortText: fresh[0].text, bodyText: body,
  }));
}
