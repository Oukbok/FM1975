// =============================================================================
// ROLLE IM SPIELERGESPRÄCH VERÄNDERN — Spielablauf (Wunsch Pascal, 11/2026)
// -----------------------------------------------------------------------------
// Gespräch → „Rolle verändern“ → Rolle wählen → Begründung wählen → Reaktion.
// Rechnung: engine/roleChange.ts. Hier: Fakten aus dem Spielstand (`roleFacts`),
// Auswahl für die Oberfläche (`roleChangeOptions`, `roleReasonOptions`) und das
// Gespräch selbst (`holdRoleChange`): Rolle setzen (größer = Zusage `talk`,
// kleiner = vom Trainer festgelegt `set`), Zufriedenheit, Moral, Vertragszufriedenheit,
// Glaubwürdigkeit, Wechselwunsch, Mitspieler auf derselben Position.
// Zählt wie jedes Gespräch gegen Abklingzeit und Wochenlimit.
// =============================================================================
import { makeMessage, pushMessage } from '../engine/messages';
import { moraleScoreOf } from '../engine/dressingRoom';
import { personaOf } from '../engine/persona';
import { judgeReason, reasonDef, reasonsFor, roleChangeChance, roleChangeReaction, type ReasonJudgement, type RoleDir, type RoleFacts, type RoleReasonKey } from '../engine/roleChange';
import { isRolePromise, PROSPECT_MAX_AGE, ROLE_SHOW, roleIdx, type RoleKey, roleLabel, roleNeed, squadSpot } from '../engine/squadRoles';
import { hash01 } from '../engine/transferMarket';
import type { Player } from '../types';
import { addBoostJolt, logRoom, roomOf, talkState, talkWeek } from './dressingRoomGame';
import type { TalkOutcome } from './playerTalk';
import { baseRoleOf, roleSatOf, roleYear, setRole, squadPlanOf, startersOf } from './squadRolesGame';
import type { Game } from './state';
import { personOf } from './person';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const dayNo = (d: string) => Math.floor(Date.parse(`${d}T00:00:00Z`) / 86400000);
const pct = (x: number) => `${Math.round(x * 100)} %`;

function squadOf(g: Game): Player[] {
  const club = g.clubs[g.managedClubId];
  return club ? club.playerIds.map((id) => g.players[id]).filter((p): p is Player => !!p && !p.isYouth) : [];
}

/** Fakten, an denen der Spieler die Begründung misst. */
export function roleFacts(g: Game, p: Player): RoleFacts {
  const club = g.clubs[g.managedClubId];
  const squad = squadOf(g);
  const today = dayNo(g.calendar.currentDate);
  const spot = squadSpot(p, squad, startersOf(club));
  const rated = squad.filter((x) => x.seasonStats?.ratedMatches >= 4);
  const teamRating = rated.length ? rated.reduce((s, x) => s + x.seasonStats.averageRating, 0) / rated.length : 0;
  const t = roleSatOf(g, p, club);
  // Stärke-Zuwachs: Wochenverlauf des Profils, sonst kein Beleg.
  const wk = p.history?.weeks ?? [];
  const old = wk.find((w) => today - dayNo(w.d) <= 200);
  const growth = old ? p.overall - old.ov : 0;
  // Neuzugang auf seiner Position in den letzten 150 Tagen, mindestens etwa gleich stark.
  const grp = spot.grp;
  const newcomer = squad.find((x) => {
    if (x.id === p.id || x.overall < p.overall - 1) return false;
    if (squadSpot(x, [], startersOf(club)).grp !== grp) return false;
    const trs = x.history?.transfers;
    const tr = trs?.length ? trs[trs.length - 1] : undefined;
    return !!tr && tr.toClub === club?.id && tr.kind !== 'back' && today - dayNo(tr.date) <= 150;
  });
  // Rückkehr aus einer Verletzung von mindestens 14 Tagen.
  const injs = p.injury ? [] : (p.history?.injuries ?? []).filter((i) => i.days >= 14);
  const inj = injs.length ? injs[injs.length - 1] : undefined;
  const back = inj ? today - (dayNo(inj.date) + inj.days) : null;
  return {
    age: p.age, rating: p.seasonStats?.ratedMatches ? p.seasonStats.averageRating : 0, rated: p.seasonStats?.ratedMatches ?? 0, teamRating,
    ratio: t && t.share.avail >= 4 ? t.ratio : null, better: spot.better.length, starters: spot.n,
    inPlan: club ? squadPlanOf(g, club).xi.has(p.id) : false, growth,
    newcomer: newcomer ? newcomer.lastName : null, sinceInjury: back != null && back >= 0 && back <= 240 ? back : null,
  };
}

export interface RoleOption { r: RoleKey; label: string; need: number; current: boolean; base: boolean; disabled?: string }

/** Rollen zur Auswahl (größte zuerst): jetzige und Lage im Kader markiert. */
export function roleChangeOptions(g: Game, pid: string): RoleOption[] {
  const p = g.players[pid];
  if (!p?.role) return [];
  const base = baseRoleOf(g, p);
  const gk = p.naturalPosition === 'TW';
  return ROLE_SHOW.map((r) => ({
    r, label: roleLabel(r), need: roleNeed(r, roleYear(g), gk), current: r === p.role!.r, base: r === base,
    disabled: r === p.role!.r ? 'sein jetziger Kaderstatus' : r === 'prospect' && p.age > PROSPECT_MAX_AGE ? `nur bis ${PROSPECT_MAX_AGE} Jahre` : undefined,
  }));
}

export interface ReasonOption { key: RoleReasonKey; label: string; say: string; judge: ReasonJudgement; chance: number }

function changeInput(g: Game, p: Player, to: RoleKey, reason: RoleReasonKey, judge: ReasonJudgement) {
  const r = p.role!;
  const pe = personaOf(p);
  const today = g.calendar.currentDate;
  return {
    from: r.r, to, base: baseRoleOf(g, p), promise: isRolePromise(r.src) ? (r.src as 'neg' | 'talk') : null, reason, judge,
    pe: { ehrgeiz: pe.ehrgeiz, loyalitaet: pe.loyalitaet, rampenlicht: pe.rampenlicht },
    professionalism: p.development?.professionalism ?? 50, age: p.age, trust: personOf(g).promiseTrust ?? 70,
    sinceChange: (r.src === 'talk' || r.src === 'set') && r.on ? dayNo(today) - dayNo(r.on) : null,
    wear: talkState(g, p.id).wear,
  };
}

/** Begründungen für die gewählte Rolle mit Einschätzung des Trainerteams. */
export function roleReasonOptions(g: Game, pid: string, to: RoleKey): ReasonOption[] {
  const p = g.players[pid];
  if (!p?.role || to === p.role.r) return [];
  const dir: RoleDir = roleIdx(to) > roleIdx(p.role.r) ? 'up' : 'down';
  const f = roleFacts(g, p);
  return reasonsFor(dir).map((d) => {
    const judge = judgeReason(d.key, dir, f);
    return { key: d.key, label: d.label, say: d[dir]!, judge, chance: roleChangeChance(changeInput(g, p, to, d.key, judge)).chance };
  });
}

/** Einschätzung in Worten. */
export const chanceWord = (c: number, dir: RoleDir): string => dir === 'up'
  ? (c >= 0.75 ? 'freut sich sicher' : c >= 0.5 ? 'glaubt dir wohl' : 'zweifelt eher')
  : (c >= 0.65 ? 'nimmt es wohl hin' : c >= 0.4 ? 'unsicher' : 'wird es schlecht aufnehmen');

/** Rolle im Gespräch verändern. */
export function holdRoleChange(g: Game, pid: string, to: RoleKey, reason: RoleReasonKey): TalkOutcome {
  const p = g.players[pid];
  const club = g.clubs[g.managedClubId];
  const fail = (text: string): TalkOutcome => ({ ok: false, text, success: false, needed: false, before: 0, after: 0, quote: '', gesture: '', effects: [] });
  if (!p || !club || p.clubId !== club.id || !p.role) return fail('Der Spieler ist nicht mehr im Kader.');
  if (to === p.role.r) return fail('Das ist bereits sein Kaderstatus.');
  if (to === 'prospect' && p.age > PROSPECT_MAX_AGE) return fail(`Perspektivspieler nur bis ${PROSPECT_MAX_AGE} Jahre.`);
  const st = talkState(g, pid);
  if (st.nextOn) return fail(`Ihr habt gerade erst gesprochen – wieder ab ${st.nextOn.split('-').reverse().join('.')}.`);
  const wk = talkWeek(g);
  if (wk.left <= 0) return fail(`Diese Woche hast du keine Zeit mehr für Einzelgespräche – wieder ab ${wk.resets.split('-').reverse().join('.')}.`);
  const today = g.calendar.currentDate;
  const dr = roomOf(club);
  (dr.talks ??= {})[pid] = [...(dr.talks[pid] ?? []), today];
  const r = p.role;
  const dir: RoleDir = roleIdx(to) > roleIdx(r.r) ? 'up' : 'down';
  const judge = judgeReason(reason, dir, roleFacts(g, p));
  const x = roleChangeReaction({ ...changeInput(g, p, to, reason, judge), h: hash01(`${pid}|${today}|${to}|${reason}`) });
  const before = p.moraleScore ?? moraleScoreOf(p.morale);
  const from = r.r;
  const effects: string[] = [];
  // Neue Rolle: größer = Zusage (am Saisonende geprüft), kleiner = festgelegt (keine Zusage, bleibt bis zur nächsten Änderung).
  setRole(g, p, to, dir === 'up' ? 'talk' : 'set', today);
  r.tk = today;
  effects.push(`${dir === 'up' ? 'Zusage' : 'Neuer Kaderstatus'}: ${roleLabel(to)} (${pct(roleNeed(to, roleYear(g), p.naturalPosition === 'TW'))} der Minuten)`);
  const satB = r.sat;
  r.sat = Math.round(clamp(r.sat + x.sat, 0, 100));
  if (r.sat !== satB) effects.push(`Zufriedenheit mit dem Kaderstatus ${r.sat > satB ? '+' : ''}${r.sat - satB}`);
  addBoostJolt(g, dr, pid, x.morale, `${dir === 'up' ? 'Höherer' : 'Niedrigerer'} Kaderstatus: ${roleLabel(to)}`, today, 30);
  if (x.contract) { p.contract.satisfaction = clamp((p.contract.satisfaction ?? 60) + x.contract, 0, 100); effects.push(`Vertragszufriedenheit ${x.contract > 0 ? '+' : ''}${x.contract}`); }
  if (x.trust) { personOf(g).promiseTrust = clamp((personOf(g).promiseTrust ?? 70) + x.trust, 0, 100); effects.push(`Glaubwürdigkeit ${x.trust}`); }
  if (x.caught) effects.push('Begründung durchschaut');
  if (x.wantsOut && r.out !== g.season) {
    r.out = g.season;
    effects.push('Will den Verein verlassen');
    pushMessage(personOf(g).messages, makeMessage({
      date: today, category: 'contract', from: p.fullName, relatedId: p.id,
      subject: `${p.lastName} will nach der Rückstufung weg`,
      shortText: `Neuer Kaderstatus ${roleLabel(to)} statt ${roleLabel(from)} – er denkt über einen Wechsel nach.`,
      bodyText: `${p.fullName}: „${x.quote}“\n\nDeine Begründung (${reasonDef(reason).label}) hat ihn nicht überzeugt. Seine Vertragszufriedenheit sinkt, Angebote anderer Vereine hört er sich an. Mehr Einsätze oder ein weiteres Gespräch können ihn umstimmen.`,
    }));
  }
  // Mitspieler: Wird er über Stärkere auf seiner Position gehoben, murren die.
  if (dir === 'up' && roleIdx(to) > roleIdx(baseRoleOf(g, p, club))) {
    const grp = squadSpot(p, [], startersOf(club)).grp;
    const hurt = squadOf(g).filter((o) => o.id !== p.id && o.role && o.overall > p.overall + 1 && roleIdx(o.role.r) <= roleIdx(to) && squadSpot(o, [], startersOf(club)).grp === grp).slice(0, 3);
    for (const o of hurt) { o.role!.sat = Math.round(clamp(o.role!.sat - 4, 0, 100)); addBoostJolt(g, dr, o.id, -2, `${p.lastName} wird ihm vorgezogen`, today, 20); }
    if (hurt.length) effects.push(`Unmut bei ${hurt.map((o) => o.lastName).join(', ')}`);
  }
  logRoom(dr, today, `Kaderstatus ${roleLabel(from)} → ${roleLabel(to)} – ${p.lastName}: ${x.text}`);
  return {
    ok: true, text: `${judge.fact} ${x.text}`, success: x.success, needed: dir === 'up' ? r.sat < 70 : true, before, after: p.moraleScore ?? before,
    quote: x.quote, gesture: x.success ? 'Er nickt.' : x.caught ? 'Er schüttelt den Kopf.' : 'Er verschränkt die Arme.', effects,
  };
}
