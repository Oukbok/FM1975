// =============================================================================
// SPIELERGESPRÄCH ÜBER DIE ROLLE (Rollen im Kader, engine/squadRoles.ts)
// -----------------------------------------------------------------------------
// Drei Themen im Spielergespräch (views/squad/talk/PlayerTalkModal.tsx), die die
// Rolle anpassen – sie zählen wie jedes Gespräch gegen Abklingzeit und
// Wochenlimit (game/dressingRoomGame.ts):
//   • „Größere Rolle zusagen“: nächste Stufe als Zusage (wird am 29.6. geprüft).
//     Liegt sie weit über der Lage im Kader, glaubt er es nur bei hoher
//     Glaubwürdigkeit.
//   • „Rolle erklären“: Konkurrenz und Lage offen ansprechen – Loyale und
//     Professionelle nehmen es an, wenn wirklich Bessere da sind.
//   • „Kleinere Rolle ehrlich ansagen“: eine Stufe runter, die Zusage entfällt
//     (kostet etwas Glaubwürdigkeit, aber weniger als ein gebrochenes Versprechen).
// Deterministisch aus Spieler, Tag und Thema.
// =============================================================================
import { moraleScoreOf } from '../engine/dressingRoom';
import { personaOf } from '../engine/persona';
import { roleIdx, roleLabel, roleNeed, roleShare } from '../engine/squadRoles';
import { hash01 } from '../engine/transferMarket';
import { addBoostJolt, logRoom, roomOf, talkState, talkWeek } from './dressingRoomGame';
import type { TalkOutcome } from './playerTalk';
import { baseRoleOf, roleSatOf, roleStep, roleYear, setRole } from './squadRolesGame';
import type { Game } from './state';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export type RoleTalkKind = 'rolle_hoch' | 'rolle_klar' | 'rolle_runter';
export const ROLE_TALKS: RoleTalkKind[] = ['rolle_hoch', 'rolle_klar', 'rolle_runter'];
export const isRoleTalk = (k: string): k is RoleTalkKind => (ROLE_TALKS as string[]).includes(k);

export interface RoleTopic { kind: RoleTalkKind; say: string; info: string; hint: string; needed: boolean }

/** Themen zur Rolle, die in der Lage passen. */
export function roleTopics(g: Game, pid: string): RoleTopic[] {
  const p = g.players[pid];
  const r = p?.role;
  if (!p || !r) return [];
  const t = roleSatOf(g, p);
  const base = baseRoleOf(g, p);
  const up = roleStep(r.r, 1, p.age), down = roleStep(r.r, -1, p.age);
  const trust = g.promiseTrust ?? 70;
  const out: RoleTopic[] = [];
  const unhappy = r.sat < 55;
  if (up !== r.r && (unhappy || (t && t.ratio >= 1.4))) {
    const real = roleIdx(up) <= roleIdx(base) + 1;
    out.push({ kind: 'rolle_hoch', say: `Du wirst ${roleLabel(up)} – darauf hast du mein Wort.`, info: `Zusage ${roleLabel(up)}: Er erwartet dann ${Math.round(roleNeed(up, roleYear(g)) * 100)} % der möglichen Minuten. Wird am Saisonende geprüft – verfehlt kostet Glaubwürdigkeit.`,
      hint: real ? 'freut sich sicher' : trust >= 70 ? 'glaubt dir wohl' : 'zweifelt eher', needed: unhappy });
  }
  if (unhappy) {
    const comp = roleIdx(base) < roleIdx(r.r);
    out.push({ kind: 'rolle_klar', say: comp ? 'Auf deiner Position sind gerade andere vorn – deine Chance kommt.' : 'Ich weiß, du spielst zu wenig. Bleib dran, du bekommst deine Einsätze.',
      info: 'Lage offen ansprechen: Loyale und Professionelle nehmen es an – besonders, wenn wirklich Bessere auf seiner Position sind. Die Rolle bleibt.', hint: comp ? 'gute Aussichten' : 'unsicher', needed: true });
  }
  if (down !== r.r && (roleIdx(base) < roleIdx(r.r) || (t && t.share.avail >= 8 && t.ratio < 0.6))) {
    out.push({ kind: 'rolle_runter', say: `Ehrlich gesagt: Im Moment bist du eher ${roleLabel(down)}.`,
      info: `Neue Rolle ${roleLabel(down)} (${Math.round(roleNeed(down, roleYear(g)) * 100)} % der Minuten). Eine Zusage entfällt – das kostet etwas Glaubwürdigkeit, aber weniger als ein gebrochenes Versprechen.`, hint: 'trifft ihn', needed: false });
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
  const trust = g.promiseTrust ?? 70;
  const base = baseRoleOf(g, p, club);
  const h = hash01(`${pid}|${today}|${kind}`);
  const effects: string[] = [];
  const satUp = (d: number) => { const b = r.sat; r.sat = Math.round(clamp(r.sat + d, 0, 100)); const x = r.sat - b; if (x) effects.push(`Zufriedenheit mit der Rolle ${x > 0 ? '+' : ''}${x}`); };
  let success = true, needed = r.sat < 55, quote: string, text: string;
  if (kind === 'rolle_hoch') {
    const up = roleStep(r.r, 1, p.age);
    const real = roleIdx(up) <= roleIdx(base) + 1;
    success = real || h < clamp(trust / 100, 0.2, 0.9);
    setRole(g, p, up, 'talk', today);
    satUp(success ? 16 : 6);
    addBoostJolt(g, dr, pid, (success ? 7 : 3) * st.wear, `Zusage: ${roleLabel(up)}`, today, 30);
    effects.push(`Zusage: ${roleLabel(up)} (${Math.round(roleNeed(up, roleYear(g)) * 100)} % der Minuten)`);
    quote = success ? pick(['Danke, Trainer. Ich werde es dir zurückzahlen.', 'Das wollte ich hören. Ich bin bereit.', 'Endlich. Ich lasse dich nicht hängen.'], h)
      : pick(['Mal sehen, ob das diesmal stimmt.', 'Das habe ich schon öfter gehört.'], h);
    text = success ? `${p.lastName} nimmt die Zusage begeistert auf.` : `${p.lastName} glaubt dir nur halb.`;
  } else if (kind === 'rolle_klar') {
    const comp = roleIdx(base) < roleIdx(r.r);
    const chance = clamp(0.3 + pe.loyalitaet / 250 + (prof - 50) / 250 + (comp ? 0.2 : -0.1) + (trust - 60) / 400 - (pe.ehrgeiz - 50) / 300, 0.1, 0.9);
    success = h < chance;
    satUp(success ? 10 : -3);
    addBoostJolt(g, dr, pid, (success ? 4 : -3) * st.wear, 'Gespräch über die Rolle', today, 30);
    quote = success ? pick(['Ich verstehe. Ich bleibe dran.', 'Okay. Dann zeige ich es im Training.', 'Gut, dass wir darüber reden.'], h)
      : pick(['Das sind doch Ausreden.', 'Ich will spielen, nicht warten.'], h);
    text = success ? `${p.lastName} nimmt deine Erklärung an.` : `${p.lastName} ist nicht überzeugt.`;
  } else {
    const down = roleStep(r.r, -1, p.age);
    const promised = r.src !== 'auto';
    setRole(g, p, down, 'auto', today);
    if (promised) { g.promiseTrust = clamp(trust - 3, 0, 100); effects.push('Glaubwürdigkeit −3 (Zusage zurückgenommen)'); }
    const accept = clamp(0.25 + pe.loyalitaet / 200 + (prof - 50) / 200 - (pe.ehrgeiz - 50) / 200, 0.05, 0.9);
    success = h < accept;
    satUp(success ? -2 : -10);
    addBoostJolt(g, dr, pid, (success ? -2 : -7) * st.wear, `Rolle zurückgestuft: ${roleLabel(down)}`, today, 30);
    effects.push(`Neue Rolle: ${roleLabel(down)} (${Math.round(roleNeed(down, roleYear(g)) * 100)} % der Minuten)`);
    needed = false;
    quote = success ? pick(['Ehrlich ist mir lieber. Ich arbeite mich zurück.', 'Schade. Aber danke, dass du es sagst.'], h)
      : pick(['Das ist nicht fair.', 'Dann muss ich mir wohl Gedanken machen.'], h);
    text = success ? `${p.lastName} nimmt es sportlich.` : `${p.lastName} ist getroffen.`;
  }
  logRoom(dr, today, `Gespräch über die Rolle – ${p.lastName}: ${text}`);
  const s = roleShare(r.c);
  if (s.avail >= 4) effects.push(`Bisher ${Math.round(s.minShare * 100)} % der möglichen Minuten`);
  return { ok: true, text, success, needed, before, after: p.moraleScore ?? before, quote, gesture: success ? 'Er nickt.' : 'Er verschränkt die Arme.', effects };
}
