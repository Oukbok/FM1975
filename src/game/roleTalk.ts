// =============================================================================
// SPIELERGESPRÄCH ÜBER DIE ROLLE (Rollen im Kader, engine/squadRoles.ts)
// -----------------------------------------------------------------------------
// Zwei Themen im Spielergespräch (views/squad/talk/PlayerTalkModal.tsx), beide
// zählen wie jedes Gespräch gegen Abklingzeit und Wochenlimit (game/dressingRoomGame.ts):
//   • „Rolle verändern“ (Wunsch Pascal 11/2026): Rolle wählen → Begründung wählen →
//     Reaktion nach Charakter, Glaubwürdigkeit und ob die Begründung stimmt –
//     Ablauf game/roleChange.ts, Rechnung engine/roleChange.ts.
//   • „Rolle erklären“: Konkurrenz und Lage offen ansprechen – Loyale und
//     Professionelle nehmen es an, wenn wirklich Bessere da sind. Die Rolle bleibt.
// Deterministisch aus Spieler, Tag und Thema.
// =============================================================================
import { moraleScoreOf } from '../engine/dressingRoom';
import { personaOf } from '../engine/persona';
import { roleIdx, roleLabel, roleShare } from '../engine/squadRoles';
import { hash01 } from '../engine/transferMarket';
import { addBoostJolt, logRoom, roomOf, talkState, talkWeek } from './dressingRoomGame';
import type { TalkOutcome } from './playerTalk';
import { baseRoleOf, roleSatOf } from './squadRolesGame';
import type { Game } from './state';
import { personOf } from './person';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export type RoleTalkKind = 'rolle_neu' | 'rolle_klar';
export const ROLE_TALKS: RoleTalkKind[] = ['rolle_neu', 'rolle_klar'];
export const isRoleTalk = (k: string): k is RoleTalkKind => (ROLE_TALKS as string[]).includes(k);

export interface RoleTopic { kind: RoleTalkKind; say: string; info: string; hint: string; needed: boolean }

/** Themen zur Rolle, die in der Lage passen. */
export function roleTopics(g: Game, pid: string): RoleTopic[] {
  const p = g.players[pid];
  const r = p?.role;
  if (!p || !r) return [];
  const t = roleSatOf(g, p);
  const base = baseRoleOf(g, p);
  const out: RoleTopic[] = [];
  const unhappy = r.sat < 55;
  out.push({ kind: 'rolle_neu', say: 'Lass uns über deinen Platz im Kader reden.', info: `Kaderstatus ändern: neuen Status wählen (jetzt ${roleLabel(r.r)}, Lage im Kader ${roleLabel(base)}), dann die Begründung. Er prüft, ob sie stimmt – Noten, Konkurrenz, Alter, Neuzugänge.`,
    hint: unhappy ? 'er wartet darauf' : 'Kaderstatus ändern', needed: unhappy || (!!t && t.ratio >= 1.4) });
  if (unhappy) {
    const comp = roleIdx(base) < roleIdx(r.r);
    out.push({ kind: 'rolle_klar', say: comp ? 'Auf deiner Position sind gerade andere vorn – deine Chance kommt.' : 'Ich weiß, du spielst zu wenig. Bleib dran, du bekommst deine Einsätze.',
      info: 'Lage offen ansprechen: Loyale und Professionelle nehmen es an – besonders, wenn wirklich Bessere auf seiner Position sind. Der Kaderstatus bleibt.', hint: comp ? 'gute Aussichten' : 'unsicher', needed: true });
  }
  return out;
}

const pick = <T,>(xs: T[], h: number): T => xs[Math.floor(h * xs.length) % xs.length];

/** Rollengespräch führen. */
export function holdRoleTalk(g: Game, pid: string, kind: RoleTalkKind): TalkOutcome {
  const p = g.players[pid];
  const club = g.clubs[g.managedClubId];
  const fail = (text: string): TalkOutcome => ({ ok: false, text, success: false, needed: false, before: 0, after: 0, quote: '', gesture: '', effects: [] });
  if (!p || !club || p.clubId !== club.id || !p.role) return fail('Der Spieler ist nicht mehr im Kader.');
  if (kind !== 'rolle_klar') return fail('Einen neuen Kaderstatus wählst du über „Kaderstatus ändern“.');
  const st = talkState(g, pid);
  if (st.nextOn) return fail(`Ihr habt gerade erst gesprochen – wieder ab ${st.nextOn.split('-').reverse().join('.')}.`);
  const wk = talkWeek(g);
  if (wk.left <= 0) return fail(`Diese Woche hast du keine Zeit mehr für Einzelgespräche – wieder ab ${wk.resets.split('-').reverse().join('.')}.`);
  const today = g.calendar.currentDate;
  const dr = roomOf(club);
  (dr.talks ??= {})[pid] = [...(dr.talks[pid] ?? []), today];
  const r = p.role;
  r.tk = today;
  const before = p.moraleScore ?? moraleScoreOf(p.morale);
  const pe = personaOf(p);
  const prof = p.development.professionalism ?? 50;
  const trust = personOf(g).promiseTrust ?? 70;
  const base = baseRoleOf(g, p, club);
  const h = hash01(`${pid}|${today}|${kind}`);
  const effects: string[] = [];
  const satUp = (d: number) => { const b = r.sat; r.sat = Math.round(clamp(r.sat + d, 0, 100)); const x = r.sat - b; if (x) effects.push(`Zufriedenheit mit dem Kaderstatus ${x > 0 ? '+' : ''}${x}`); };
  let success = true, needed = r.sat < 55, quote: string, text: string;
  {
    const comp = roleIdx(base) < roleIdx(r.r);
    const chance = clamp(0.3 + pe.loyalitaet / 250 + (prof - 50) / 250 + (comp ? 0.2 : -0.1) + (trust - 60) / 400 - (pe.ehrgeiz - 50) / 300, 0.1, 0.9);
    success = h < chance;
    satUp(success ? 10 : -3);
    addBoostJolt(g, dr, pid, (success ? 4 : -3) * st.wear, 'Gespräch über den Kaderstatus', today, 30);
    quote = success ? pick(['Ich verstehe. Ich bleibe dran.', 'Okay. Dann zeige ich es im Training.', 'Gut, dass wir darüber reden.'], h)
      : pick(['Das sind doch Ausreden.', 'Ich will spielen, nicht warten.'], h);
    text = success ? `${p.lastName} nimmt deine Erklärung an.` : `${p.lastName} ist nicht überzeugt.`;
  }
  logRoom(dr, today, `Gespräch über den Kaderstatus – ${p.lastName}: ${text}`);
  const s = roleShare(r.c);
  if (s.avail >= 4) effects.push(`Bisher ${Math.round(s.minShare * 100)} % der möglichen Minuten`);
  return { ok: true, text, success, needed, before, after: p.moraleScore ?? before, quote, gesture: success ? 'Er nickt.' : 'Er verschränkt die Arme.', effects };
}
