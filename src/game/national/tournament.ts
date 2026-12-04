// =============================================================================
// WM/EM – Teilnehmer, Gruppen, K.-o.-Runden (Wunsch Pascal, #36).
// Das Turnier wird beim Aufbau (Nominierung, 25 Tage vor dem Anpfiff) komplett
// ausgespielt und danach Tag für Tag aufgedeckt (Ergebnisse erst ab ihrem Datum
// sichtbar). Format nach Teilnehmerzahl wie historisch:
//   4 (EM 1976) Halbfinale + Finale · 8 (EM 1980) zwei Gruppen, Sieger ins Finale ·
//   8 (EM 1984–92) zwei Gruppen, Halbfinale · 16 vier Gruppen, Viertelfinale ·
//   24 sechs Gruppen + vier beste Dritte, Achtelfinale · 32 acht Gruppen,
//   Achtelfinale · 48 zwölf Gruppen + acht beste Dritte, Sechzehntelfinale.
// (Die zweiten Finalrunden-Gruppen der WM 1978/1982 sind vereinfacht als K.-o.)
// Kontinentalturniere (data/continentalCups.ts) bringen ihr Format mit (`fmt`):
// ungleiche Gruppen, Freilose ins Halbfinale, beste Dritte, Finalrunde als Gruppe
// (Stufen FR1 …) oder reine Liga (Spieltage G1 …, `double` = Hin und Rück).
// =============================================================================
import { NATION_BY_CODE, confOf, wmQuota, type Conf, type CupFormat, type TournamentDef, type TournamentKind } from '../../data/nationalTeams';
import { CHAMP_LABEL, KIND_CONF } from '../../data/continentalCups';
import { addDaysISO } from '../../engine/trainingPlan';
import { hashStr, mulberry32, simMatchGoals } from '../../engine/leagues';

export interface NtMatch {
  date: string; stage: string; a: string; b: string; ga: number; gb: number;
  /** n.V. / i.E. (Sieger nach Elfmeterschießen in `pw`). */
  extra?: 'nV' | 'iE'; pw?: string;
  /** Torschützen [Spieler-ID, Nation]. */
  scorers?: [string, string][];
}
export interface NtGroup { name: string; teams: string[] }
export interface Tournament {
  kind: TournamentKind; year: number; place: string; hosts: string[];
  start: string; end: string; nominate: string;
  teams: string[]; strength: Record<string, number>;
  groups: NtGroup[]; matches: NtMatch[];
  winner: string; runnerUp: string;
  /** Aufgebote: Nation → Spieler-IDs (volle Spieler und Weltspieler). */
  squads: Record<string, string[]>;
  /** Anzeigenamen der Aufgebote (Weltspieler haben keinen vollen Datensatz). */
  names: Record<string, [string, string, number, string]>; // id → [Name, Pos, Stärke, Vereins-ID]
  /** Letzter Spieltag je Nation (Aus/Endspiel) – danach reisen die Spieler heim. */
  out: Record<string, string>;
  /** Abgeschlossen (Wirkungen gebucht). */
  done?: boolean;
  /** Ergebnis je Nation („Weltmeister“, „Halbfinale“, „Vorrunde“ …). */
  result: Record<string, string>;
  /** Über Monate verteilt, Erstgenannter hat Heimrecht (Kontinentalturniere, optional). */
  spread?: boolean;
}

const STAGES: Record<string, string> = { R32: 'Sechzehntelfinale', R16: 'Achtelfinale', QF: 'Viertelfinale', SF: 'Halbfinale', F: 'Finale' };
for (let i = 1; i <= 12; i++) { STAGES[`G${i}`] = `${i}. Spieltag`; STAGES[`FR${i}`] = `Finalrunde, ${i}. Spieltag`; }
export const STAGE_LABEL: Record<string, string> = STAGES;
/** Gruppen-/Ligaspiel (Vorrunde G…, Finalrunde FR…) statt K.-o. */
export const isGroupStage = (stage: string) => /^(G|FR)\d/.test(stage);
/** Name der Finalrunden-Gruppe (t.groups). */
export const FINAL_GROUP = 'Finalrunde';

/** Format nach Teilnehmerzahl (WM/EM wie bisher), sonst das hinterlegte. */
export function formatOf(def: Pick<TournamentDef, 'kind' | 'year' | 'teams' | 'fmt'>): CupFormat {
  if (def.fmt) return def.fmt;
  const n = def.teams;
  if (n === 2 || n === 4) return { groups: 0, adv: 0 };
  if (n <= 5) return { groups: 0, adv: 0, league: true };
  if (n === 8) return { groups: 2, adv: def.kind === 'EM' && def.year === 1980 ? 1 : 2 };
  if (n <= 10) return n === 9 ? { groups: 3, adv: 1, best: 1 } : { groups: 2, adv: 2 };
  if (n <= 12) return { groups: 3, adv: 2, best: 2 };
  if (n === 24) return { groups: 6, adv: 2, best: 4 };
  if (n === 48) return { groups: 12, adv: 2, best: 8 };
  // 16, 32 und kleinere Felder als geplant (zu wenige Mitglieder): Vierergruppen, Rest über die besten Dritten.
  return { groups: Math.round(n / 4), adv: 2 };
}

/** Teilnehmer: Gastgeber (+ Gäste) + Beste nach (Stärke + Qualifikations-Zufall). */
export function qualify(def: TournamentDef, strength: Map<string, number>, year: number): string[] {
  const noise = (c: string) => ((hashStr(`${def.kind}${def.year}|${c}|q`) % 1000) / 1000 - 0.5) * 8;
  const ranked = [...strength.keys()].filter((c) => !def.hosts.includes(c))
    .map((c) => ({ c, v: (strength.get(c) ?? 60) + noise(c) })).sort((a, b) => b.v - a.v);
  const hosts = def.hosts.filter((h) => strength.has(h));
  const need = def.teams - hosts.length;
  const conf = KIND_CONF[def.kind];
  if (conf && def.kind !== 'WM') {
    // Kontinentalturnier: Gäste aus anderen Verbänden (Südamerika), dann die Besten des Verbandes.
    const guests = Array.isArray(def.invite) ? def.invite.filter((c) => strength.has(c) && !hosts.includes(c))
      : def.invite ? ranked.filter((x) => confOf(NATION_BY_CODE[x.c], year) === 'CONCACAF').slice(0, def.invite).map((x) => x.c) : [];
    const own = ranked.filter((x) => confOf(NATION_BY_CODE[x.c], year) === conf && !guests.includes(x.c)).map((x) => x.c);
    return [...hosts, ...guests, ...own].slice(0, def.teams);
  }
  const quota = wmQuota(def.teams);
  const picked: string[] = [];
  for (const [conf, q] of Object.entries(quota) as [Conf, number][]) {
    const hostIn = hosts.filter((h) => confOf(NATION_BY_CODE[h], year) === conf).length;
    picked.push(...ranked.filter((x) => confOf(NATION_BY_CODE[x.c], year) === conf).slice(0, Math.max(0, q - (conf === 'CONCACAF' ? hostIn : 0))).map((x) => x.c));
  }
  let list = picked;
  if (list.length > need) list = ranked.filter((x) => list.includes(x.c)).slice(0, need).map((x) => x.c);
  for (const x of ranked) { if (list.length >= need) break; if (!list.includes(x.c)) list.push(x.c); }
  return [...hosts, ...list];
}

function koWinner(a: string, b: string, sa: number, sb: number, r: () => number, m: NtMatch): string {
  if (m.ga !== m.gb) return m.ga > m.gb ? a : b;
  // Verlängerung: etwa jede dritte bringt ein Tor.
  if (r() < 0.33) {
    const pa = 0.5 + (sa - sb) / 60;
    if (r() < pa) m.ga++; else m.gb++;
    m.extra = 'nV';
    return m.ga > m.gb ? a : b;
  }
  m.extra = 'iE';
  m.pw = r() < 0.5 + (sa - sb) / 120 ? a : b;
  return m.pw;
}

/** Spielrunden „jeder gegen jeden“ (Kreisverfahren), optional mit Rückrunde. */
function roundRobin(teams: string[], double?: boolean): [string, string][][] {
  const l: (string | null)[] = [...teams];
  if (l.length % 2) l.push(null);
  const n = l.length;
  const rounds: [string, string][][] = [];
  for (let k = 0; k < n - 1; k++) {
    const rd: [string, string][] = [];
    for (let i = 0; i < n / 2; i++) {
      const a = l[i], b = l[n - 1 - i];
      if (a && b) rd.push(k % 2 ? [b, a] : [a, b]);
    }
    rounds.push(rd);
    l.splice(1, 0, l.pop()!);
  }
  return double ? [...rounds, ...rounds.map((rd) => rd.map(([a, b]) => [b, a] as [string, string]))] : rounds;
}

type Row = { c: string; g: number; place: number; pts: number; gd: number; gf: number };
function standings(teams: string[], ms: NtMatch[], three: boolean, S: (c: string) => number): Omit<Row, 'g' | 'place'>[] {
  return teams.map((c) => {
    let pts = 0, gf = 0, ga = 0;
    for (const m of ms) {
      if (m.a === c) { gf += m.ga; ga += m.gb; pts += m.ga > m.gb ? (three ? 3 : 2) : m.ga === m.gb ? 1 : 0; }
      if (m.b === c) { gf += m.gb; ga += m.ga; pts += m.gb > m.ga ? (three ? 3 : 2) : m.ga === m.gb ? 1 : 0; }
    }
    return { c, pts, gd: gf - ga, gf };
  }).sort((x, y) => y.pts - x.pts || y.gd - x.gd || y.gf - x.gf || S(y.c) - S(x.c));
}

/** Turnier aufbauen und vollständig ausspielen. `fixedTeams` = Teilnehmer stehen schon fest
 *  (Nationaltrainer: Qualifikation wird ein paar Tage vor der Nominierung entschieden;
 *  Turnier der Kontinentalmeister: Titelträger). */
export function buildTournament(def: TournamentDef, strengthAll: Map<string, number>, year: number, place: string, fixedTeams?: string[]): Tournament {
  const teams = fixedTeams && fixedTeams.length >= 2 && (fixedTeams.length === def.teams || def.kind === 'KM' || def.kind === 'FI') ? fixedTeams : qualify(def, strengthAll, year);
  const S = (c: string) => strengthAll.get(c) ?? 60;
  const r = mulberry32(hashStr(`${def.kind}|${def.year}|turnier`));
  const host = new Set(def.hosts);
  const three = year >= 1994;
  const play = (a: string, b: string, stage: string, date: string): NtMatch => {
    // Gastgeber spielt „zu Hause“, sonst neutral (Heimvorteil per Zufall verteilt).
    // Verteilte Turniere (Hin- und Rückspiele, `spread`): der Erstgenannte hat Heimrecht.
    let home = a, away = b;
    if (def.spread) { /* a zu Hause */ } else if (host.has(b) && !host.has(a)) { home = b; away = a; } else if (!host.has(a) && r() < 0.5) { home = b; away = a; }
    const neutral = !def.spread && !host.has(home);
    const g0 = simMatchGoals(S(home) - (neutral ? 2.5 : 0), S(away), r);
    return { date, stage, a, b, ga: home === a ? g0.home : g0.away, gb: home === a ? g0.away : g0.home };
  };
  const days = Math.max(1, Math.round((Date.parse(def.end) - Date.parse(def.start)) / 864e5));
  // Kleines Feld mit weniger Teilnehmern als geplant (Kontinentalmeister): K.-o.-Format nach Feldgröße.
  const fmt = teams.length === def.teams ? formatOf(def) : formatOf({ ...def, teams: teams.length, fmt: undefined });
  const league = !!fmt.league;
  const byes = (fmt.bye ?? []).filter((c) => teams.includes(c));
  const nGroups = league ? 1 : fmt.groups;
  const groups: NtGroup[] = [];
  // Töpfe: nach Stärke, Gastgeber in Gruppe A.
  const seeded = [...teams].sort((a, b) => (host.has(b) ? 1 : 0) - (host.has(a) ? 1 : 0) || S(b) - S(a));
  const inGroups = seeded.filter((c) => !byes.includes(c));
  for (let i = 0; i < nGroups; i++) groups.push({ name: String.fromCharCode(65 + i), teams: [] });
  for (let pot = 0; nGroups && pot * nGroups < inGroups.length; pot++) {
    const chunk = inGroups.slice(pot * nGroups, (pot + 1) * nGroups);
    const order = pot === 0 ? chunk : [...chunk].sort(() => r() - 0.5);
    order.forEach((c, i) => groups[i].teams.push(c));
  }
  const matches: NtMatch[] = [];
  const result: Record<string, string> = {};
  const out: Record<string, string> = {};
  const lastGame = (c: string) => matches.filter((m) => m.a === c || m.b === c).map((m) => m.date).sort().pop() ?? def.start;
  const finalGroup = fmt.final === 'group';
  const groupSpan = league ? days : Math.round(days * (finalGroup ? 0.5 : 0.42));
  // Gruppenphase (bzw. ganze Liga)
  const ranks: Row[] = [];
  if (nGroups) {
    const per = groups.map((gr) => roundRobin(gr.teams, fmt.double));
    const nRounds = Math.max(...per.map((x) => x.length));
    per.forEach((rounds, gi) => rounds.forEach((rd, mi) => rd.forEach(([a, b], k) => {
      const d = addDaysISO(def.start, Math.min(days, Math.round(mi / Math.max(1, nRounds) * groupSpan) + ((gi + k) % (league ? 2 : 4))));
      matches.push(play(a, b, `G${mi + 1}`, d));
    })));
    groups.forEach((gr, gi) => standings(gr.teams, matches.filter((m) => gr.teams.includes(m.a)), three, S).forEach((t, place) => ranks.push({ ...t, g: gi, place })));
  }
  const champ = CHAMP_LABEL[def.kind];
  const finishTable = (tab: Omit<Row, 'g' | 'place'>[], rest: string) => {
    tab.forEach((x, i) => { result[x.c] = i === 0 ? champ : i === 1 ? 'Zweiter' : rest; out[x.c] = lastGame(x.c); });
    return { winner: tab[0].c, runnerUp: tab[1]?.c ?? '' };
  };
  let winner = '', runnerUp = '';
  if (league) {
    ({ winner, runnerUp } = finishTable(standings(teams, matches, three, S), 'Vorrunde'));
  } else {
    // Wer kommt weiter?
    let ko: string[];
    if (!nGroups) ko = seeded;
    else {
      const direct = ranks.filter((x) => x.place < fmt.adv);
      const byeRows: Row[] = byes.map((c) => ({ c, g: -1, place: -1, pts: 99, gd: 0, gf: 0 }));
      const n0 = direct.length + byeRows.length;
      const nBest = fmt.best ?? (finalGroup ? 0 : ([2, 4, 8, 16, 32].find((n) => n >= n0) ?? 32) - n0);
      const best = ranks.filter((x) => x.place === fmt.adv).sort((a, b) => b.pts - a.pts || b.gd - a.gd || b.gf - a.gf).slice(0, nBest);
      const q = [...byeRows, ...direct, ...best].sort((a, b) => a.place - b.place || b.pts - a.pts || b.gd - a.gd || b.gf - a.gf);
      // Paarung: Bester gegen Schwächsten, möglichst nicht aus derselben Gruppe.
      const left = [...q]; const order: typeof q = [];
      while (left.length > 1) {
        const a = left.shift()!;
        let j = left.length - 1;
        while (j > 0 && left[j].g === a.g) j--;
        order.push(a, left.splice(j, 1)[0]);
      }
      order.push(...left);
      ko = order.map((x) => x.c);
      for (const x of ranks) if (!ko.includes(x.c)) { result[x.c] = 'Vorrunde'; out[x.c] = lastGame(x.c); }
    }
    if (finalGroup) {
      groups.push({ name: FINAL_GROUP, teams: ko });
      const rounds = roundRobin(ko);
      const span = days - groupSpan - 1;
      rounds.forEach((rd, mi) => rd.forEach(([a, b], k) => {
        const d = mi === rounds.length - 1 ? addDaysISO(def.end, -(k % 2)) : addDaysISO(def.start, Math.min(days, groupSpan + 2 + Math.round(mi / rounds.length * span) + (k % 2)));
        matches.push(play(a, b, `FR${mi + 1}`, d));
      }));
      ({ winner, runnerUp } = finishTable(standings(ko, matches.filter((m) => m.stage.startsWith('FR')), three, S), 'Finalrunde'));
    } else {
      const stagesFor = (n: number) => (['R32', 'R16', 'QF', 'SF', 'F'] as const).slice(5 - Math.log2(n));
      const stages = stagesFor(ko.length);
      const koDays = days - groupSpan - 2;
      let round = ko;
      stages.forEach((st, si) => {
        const base = nGroups ? groupSpan + 3 + Math.round((si / stages.length) * koDays) : Math.round((si / stages.length) * days);
        const next: string[] = [];
        for (let i = 0; i < round.length; i += 2) {
          const date = st === 'F' ? def.end : addDaysISO(def.start, Math.max(0, Math.min(days - 1, base + ((i / 2) % 4))));
          const m = play(round[i], round[i + 1], st, date);
          const w = koWinner(round[i], round[i + 1], S(round[i]), S(round[i + 1]), r, m);
          const l = w === round[i] ? round[i + 1] : round[i];
          matches.push(m);
          result[l] = STAGE_LABEL[st];
          out[l] = date;
          next.push(w);
        }
        round = next;
      });
      winner = round[0];
      result[winner] = champ;
      out[winner] = def.end;
      const final = matches.find((m) => m.stage === 'F');
      runnerUp = final ? (final.a === winner ? final.b : final.a) : '';
    }
  }
  matches.sort((a, b) => a.date.localeCompare(b.date));
  return {
    kind: def.kind, year: def.year, place, hosts: def.hosts, start: def.start, end: def.end, nominate: addDaysISO(def.start, -25),
    teams, strength: Object.fromEntries(teams.map((c) => [c, S(c)])), groups, matches, winner, runnerUp, squads: {}, names: {}, out, result,
    ...(def.spread ? { spread: true } : {}),
  };
}

/** Tabelle einer Gruppe bis zu einem Datum (für die Anzeige). */
export function groupTable(t: Tournament, gr: NtGroup, upTo: string) {
  const three = t.year >= 1994;
  const fr = gr.name === FINAL_GROUP;
  return gr.teams.map((c) => {
    let p = 0, pts = 0, gf = 0, ga = 0;
    for (const m of t.matches) {
      if (!isGroupStage(m.stage) || m.stage.startsWith('FR') !== fr || m.date > upTo) continue;
      if (m.a === c) { p++; gf += m.ga; ga += m.gb; pts += m.ga > m.gb ? (three ? 3 : 2) : m.ga === m.gb ? 1 : 0; }
      if (m.b === c) { p++; gf += m.gb; ga += m.ga; pts += m.gb > m.ga ? (three ? 3 : 2) : m.ga === m.gb ? 1 : 0; }
    }
    return { c, p, pts, gf, ga };
  }).sort((x, y) => y.pts - x.pts || (y.gf - y.ga) - (x.gf - x.ga) || y.gf - x.gf);
}
