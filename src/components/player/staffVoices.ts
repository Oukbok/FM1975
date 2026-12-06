// „Stimmen des Stabs“ im Reiter Allgemein (Wunsch Pascal 6.12.2026, Mockup coach-assessment/4): drei Sätze
// aus dem Trainerteam – Cheftrainer (Einsatz und Lage im Kader), Co-Trainer bzw. Torwarttrainer (Stärke und
// Schwäche) und Konditionstrainer bzw. Arzt (Körper). Regel Pascal: nur was für die Position zählt – Stärke und
// Schwäche kommen nur aus den für die Position gewichteten Fähigkeiten (`attrTiers`) und werden mit Spielern
// derselben Position und ähnlicher Stärke verglichen, sonst stünde bei jedem Stürmer „verteidigt schwach“.
// Fremde Spieler: Lage in deinem Kader, Urteil der Scouts nur bei genug Kenntnis (Spannen aus game/knowledge.ts).
import type { Game } from '../../game/state';
import type { Player, Position } from '../../types';
import type { StaffMember } from '../../engine/staffPeople';
import { STAFF_BY_ID } from '../../data/staff';
import { POSITION_NAMES_DE } from '../../engine/positions';
import { ROLE_DEF, squadSpot } from '../../engine/squadRoles';
import { baseRoleOf, roleDemandFor, startersOf } from '../../game/squadRolesGame';
import { attrSpan, KNOW, knowledgeOf } from '../../game/knowledge';
import { hiddenFor } from '../../game/hiddenTraits';
import { isRetired } from '../../game/formerProfile';
import { fitness100, freshness100 } from '../status';
import { ATTR_DE, attrTiers, type AttrKey } from './shared';

export interface StaffVoice { role: string; name?: string; text: string }

/** Fähigkeit als Satzglied im Nominativ Singular (passt zu „… ist …“). */
const NP: Partial<Record<AttrKey | 'workRate' | 'aggression' | 'leadership', string>> = {
  crossing: 'sein Flankenspiel', dribbling: 'sein Dribbling', firstTouch: 'seine Ballannahme',
  longPassing: 'sein Spiel mit langen Bällen', passing: 'sein Passspiel', technique: 'seine Technik',
  heading: 'sein Kopfballspiel', longShots: 'sein Schuss aus der Distanz', shooting: 'sein Abschluss',
  shotPower: 'seine Schusskraft', marking: 'seine Deckung', positioning: 'sein Stellungsspiel', tackling: 'sein Tackling',
  corners: 'die Qualität seiner Ecken', freeKicks: 'die Qualität seiner Freistöße', penalties: 'seine Sicherheit vom Punkt',
  composure: 'seine Ruhe am Ball', concentration: 'seine Konzentration', decisions: 'seine Entscheidungsfindung',
  flair: 'seine Kreativität', interceptions: 'sein Spielgespür', offTheBall: 'sein Spiel ohne Ball', teamwork: 'sein Teamwork',
  vision: 'seine Übersicht', acceleration: 'sein Antritt', agility: 'seine Beweglichkeit', balance: 'seine Balance',
  jumping: 'seine Sprungkraft', speed: 'seine Schnelligkeit', stamina: 'seine Ausdauer', strength: 'seine Kraft im Zweikampf',
  aerialReach: 'seine Strafraumbeherrschung', communication: 'sein Kommando in der Abwehr', handling: 'seine Fangsicherheit',
  kicking: 'sein Abstoß', oneOnOnes: 'sein Spiel im Eins-gegen-eins', reflexes: 'sein Reaktionsvermögen',
  rushingOut: 'sein Herauslaufen', workRate: 'seine Laufbereitschaft', aggression: 'seine Zweikampfhärte',
  leadership: 'seine Ausstrahlung',
};
const np = (k: AttrKey) => NP[k] ?? `sein Wert „${ATTR_DE[k]}“`;
/** Dativ: „an seinem Abschluss“, „bei seiner Deckung“. */
const dat = (k: AttrKey) => np(k).replace(/^sein /, 'seinem ').replace(/^seine /, 'seiner ').replace(/^die /, 'der ');
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** Feste Auswahl je Spieler (keine Zufallswechsel beim Neuzeichnen). */
const pick = <T,>(id: string, salt: number, xs: T[]): T => {
  let h = salt;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return xs[Math.abs(h) % xs.length];
};

// ---- Maßstab: Spieler derselben Position und ähnlicher Stärke --------------------------------------------
type Norm = Map<AttrKey, { mean: number; sd: number }>;
const NORM_CACHE = new WeakMap<Game, { day: string; m: Map<string, Norm> }>();

function positionNorm(g: Game, pos: Position, ov: number, keys: AttrKey[]): Norm {
  let c = NORM_CACHE.get(g);
  if (!c || c.day !== g.calendar.currentDate) { c = { day: g.calendar.currentDate, m: new Map() }; NORM_CACHE.set(g, c); }
  const id = `${pos}|${ov}`;
  const hit = c.m.get(id);
  if (hit) return hit;
  const same = Object.values(g.players).filter((x) => x && x.naturalPosition === pos && !x.isYouth && !isRetired(x));
  let peers: Player[] = [];
  for (const band of [4, 8, 14]) { peers = same.filter((x) => Math.abs(x.overall - ov) <= band); if (peers.length >= 25) break; }
  if (peers.length < 8) peers = same;
  const out: Norm = new Map();
  for (const k of keys) {
    const vals = peers.map((x) => x.attributes[k] ?? 0);
    const mean = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 50;
    const sd = vals.length > 1 ? Math.sqrt(vals.reduce((a, b) => a + (b - mean) ** 2, 0) / vals.length) : 10;
    out.set(k, { mean, sd: Math.max(4, sd) });
  }
  c.m.set(id, out);
  return out;
}

/** Stärkste und schwächste Fähigkeit für die Position, gemessen an Spielern derselben Position und Klasse. */
function standouts(g: Game, p: Player, value: (k: AttrKey) => number | null) {
  const pos = p.naturalPosition;
  const tiers = attrTiers(pos);
  const keys = [...tiers.keys()];
  const norm = positionNorm(g, pos, p.overall, keys);
  let best: { k: AttrKey; z: number } | null = null, worst: { k: AttrKey; z: number } | null = null, low: { k: AttrKey; z: number } | null = null;
  for (const k of keys) {
    const v = value(k);
    const n = norm.get(k);
    if (v == null || !n) continue;
    const z = ((v - n.mean) / n.sd) * (tiers.get(k) === 'core' ? 1 : 0.75);
    if (z >= 0.5 && (!best || z > best.z)) best = { k, z };
    if (z <= -0.5 && (!worst || z < worst.z)) worst = { k, z };
    if (z < 0 && (!low || z < low.z)) low = { k, z };
  }
  return { best, worst, low };
}

function skillSentence(id: string, s: ReturnType<typeof standouts>): string {
  const { best, worst } = s;
  const strong = best && (best.z >= 1.3
    ? pick(id, 3, [`${np(best.k)} ist eine echte Waffe`, `${np(best.k)} gehört zum Besten auf seiner Position`])
    : pick(id, 4, [`${np(best.k)} ist eine klare Stärke`, `${np(best.k)} ist besser als bei den meisten seiner Klasse`]));
  const weak = worst && (worst.z <= -1.3
    ? pick(id, 5, [`${np(worst.k)} reicht für seine Klasse nicht`, `${np(worst.k)} ist eine echte Baustelle`])
    : pick(id, 6, [`${np(worst.k)} ist noch ausbaufähig`, `an ${dat(worst.k)} muss er arbeiten`]));
  if (strong && weak) return `${cap(strong)}, ${weak}.`;
  if (strong && s.low) return `${cap(strong)}, ${pick(id, 7, [`Luft nach oben hat er am ehesten bei ${dat(s.low.k)}`, `verbessern kann er sich noch bei ${dat(s.low.k)}`])}.`;
  if (strong) return `${cap(strong)}. Schwächen sehe ich auf seiner Position keine.`;
  if (weak) return `Ohne echte Stärke für seine Position, ${weak}.`;
  return 'Solide auf seiner Position, ohne Ausreißer nach oben oder unten.';
}

// ---- Wer spricht ------------------------------------------------------------------------------------------
function speaker(g: Game, roles: string[]): { role: string; name?: string } | null {
  const staff: StaffMember[] = g.staff ?? [];
  for (const r of roles) {
    const m = staff.find((x) => x.roleId === r);
    if (m) return { role: STAFF_BY_ID[r]?.name ?? r, name: m.name };
  }
  return null;
}
const head = (g: Game) => speaker(g, ['cheftrainer']) ?? { role: 'Cheftrainer' };

// ---- Die drei Stimmen -------------------------------------------------------------------------------------
function coachLine(g: Game, p: Player): string {
  const own = g.clubs[g.managedClubId];
  // „Rechter Verteidiger“ mitten im Satz klein: „als rechter Verteidiger“.
  const posName = POSITION_NAMES_DE[p.naturalPosition].replace(/^(\S+) (?=\S)/, (w) => w.toLowerCase());
  const squad = own.playerIds.map((id) => g.players[id]).filter((x): x is Player => !!x && !x.isYouth);
  const spot = squadSpot(p, squad, startersOf(own));
  const ahead = spot.better.slice(0, 2).map((b) => b.name).join(' und ');
  if (p.clubId !== own.id) {
    const d = roleDemandFor(g, p, own);
    const r = ROLE_DEF[d.base].label;
    return spot.ahead === 0
      ? `Bei uns wäre er sofort ${r} als ${posName}, besser ist im Moment keiner im Kader.`
      : `Bei uns wäre er ${r}${ahead ? `, ${ahead} ${spot.better.length > 1 ? 'stehen' : 'steht'} vor ihm` : ''}.`;
  }
  if (p.isYouth) return 'Noch in der Jugend. Wir schauen genau hin, wie er sich im Training gegen die Profis schlägt.';
  const r = p.role?.r;
  let s: string;
  switch (r) {
    case 'star': s = pick(p.id, 1, ['Unser wichtigster Spieler, um ihn herum bauen wir die Mannschaft.', 'Das Gesicht der Mannschaft, wenn er fit ist, spielt er.']); break;
    case 'key': s = spot.ahead === 0 ? `Gesetzt als ${posName}, an ihm kommt im Moment keiner vorbei.` : `Gehört zur ersten Elf${ahead ? `, auch wenn ${ahead} im Moment etwas vorne ${spot.better.length > 1 ? 'liegen' : 'liegt'}` : ''}.`; break;
    case 'rotation': s = `Spielt im Wechsel${spot.close[0] ? ` mit ${spot.close[0].name}` : ahead ? ` mit ${ahead}` : ''}, jede Chance muss er nutzen.`; break;
    case 'sub': s = 'Unser Joker, er kommt meist von der Bank und soll Schwung bringen.'; break;
    case 'prospect': s = 'Ein Talent für später, er bekommt Einsätze zum Lernen.'; break;
    case 'backup': s = ahead ? `Im Moment nur Ersatz, vor ihm stehen ${ahead}.` : 'Im Moment nur Ersatz, er muss sich im Training anbieten.'; break;
    default: s = `Wir sehen ihn als ${posName}, sein Platz im Kader wird sich in den nächsten Spielen zeigen.`;
  }
  if (r) {
    const base = baseRoleOf(g, p, own);
    const order = ['star', 'key', 'rotation', 'sub', 'prospect', 'backup'];
    const diff = order.indexOf(base) - order.indexOf(r);
    if (diff <= -1) s += ' Eigentlich drängt er sich für mehr auf.';
    else if (diff >= 2) s += ' Von der Leistung her trägt er diesen Status gerade nicht.';
  }
  return s;
}

function bodyLine(g: Game, p: Player, own: boolean, staminaZ: number | null): string {
  const hid = hiddenFor(g, p, 'verletzung');
  const prone = hid.word ? hid.level : null; // 0 kaum kleinzukriegen … 4 sehr verletzungsanfällig
  if (!own) {
    if (prone == null) return 'Körperlich können wir ihn von außen kaum beurteilen.';
    if (prone >= 3) return 'Hat den Ruf, verletzungsanfällig zu sein. Vor einer Verpflichtung gründlich untersuchen.';
    if (prone <= 1) return 'Gilt als robust, fehlt selten.';
    return 'Körperlich unauffällig, keine bekannten Sorgen.';
  }
  if (p.availability === 'injured' || p.availability === 'ill') {
    const days = p.injury?.daysRemaining;
    return `Fällt ${days ? `noch etwa ${days} Tage` : 'vorerst'} aus.${prone != null && prone >= 3 ? ' Er ist anfällig, danach bauen wir ihn behutsam auf.' : ''}`;
  }
  if (freshness100(p) < 55) return 'Wirkt müde, eine Pause würde ihm guttun.';
  if (fitness100(p) < 60) return 'Noch nicht bei voller Kraft, er braucht ein paar harte Trainingswochen.';
  if (prone != null && prone >= 3) return 'Körperlich anfällig, die Belastung müssen wir genau dosieren.';
  if (p.age >= 32) return 'In seinem Alter braucht er mehr Erholung zwischen den Spielen.';
  if (staminaZ != null && staminaZ >= 1) return 'Topfit und belastbar, er kann jede Woche voll gehen.';
  if (prone === 0) return 'Robust und kaum kleinzukriegen, ein echter Dauerbrenner.';
  if (fitness100(p) >= 90 && freshness100(p) >= 85) return pick(p.id, 8, ['Körperlich in Topform, voll belastbar.', 'Fit und frisch, von unserer Seite spricht nichts gegen einen Einsatz.']);
  return pick(p.id, 9, ['Körperlich in guter Verfassung, keine Sorgen.', 'Belastbar, wir steuern ihn ganz normal durch die Woche.']);
}

/** Drei Stimmen (oder keine, ohne Spielstand / nach dem Karriereende). */
export function staffVoices(g: Game | undefined, p: Player): StaffVoice[] {
  if (!g || isRetired(p) || !g.clubs[g.managedClubId]) return [];
  const own = p.clubId === g.managedClubId;
  const gk = p.naturalPosition === 'TW';
  const out: StaffVoice[] = [{ ...head(g), text: coachLine(g, p) }];
  // Stärke/Schwäche: eigene Spieler genau, fremde nur bei genug Kenntnis und enger Spanne.
  const knows = own || knowledgeOf(g, p) >= KNOW.rough;
  const value = (k: AttrKey): number | null => {
    if (own) return p.attributes[k] ?? null;
    const s = attrSpan(p, k, g);
    return s.hi - s.lo <= 12 ? s.mid : null;
  };
  const so = knows ? standouts(g, p, value) : null;
  const skillWho = own ? (speaker(g, gk ? ['torwarttrainer', 'cotrainer'] : ['cotrainer']) ?? head(g)) : (speaker(g, ['chefscout']) ?? { role: 'Scouts' });
  out.push({ ...skillWho, text: so ? skillSentence(p.id, so) : 'Wir haben ihn noch zu selten gesehen, um ihn sicher einzuschätzen.' });
  // Körper: Ausdauer zählt nur, wenn sie für die Position gewichtet ist.
  const staminaZ = so && attrTiers(p.naturalPosition).has('stamina')
    ? (() => { const n = positionNorm(g, p.naturalPosition, p.overall, ['stamina']).get('stamina'); const v = value('stamina'); return n && v != null ? (v - n.mean) / n.sd : null; })()
    : null;
  const bodyWho = own ? (speaker(g, ['athletiktrainer', 'konditionstrainer', 'mannschaftsarzt', 'physio_haupt']) ?? head(g)) : (speaker(g, ['mannschaftsarzt']) ?? { role: 'Ärzte' });
  out.push({ ...bodyWho, text: bodyLine(g, p, own, staminaZ) });
  return out;
}
