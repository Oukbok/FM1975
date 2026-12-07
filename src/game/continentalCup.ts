// =============================================================================
// KONTINENTALPOKAL EINES JAHRES – Ablauf nach dem Modus der Epoche (Wunsch Pascal 12/2026:
// Kontinentalpokale außerhalb Europas aus den echten Tabellen, Modus je Epoche historisch).
// -----------------------------------------------------------------------------
// Feld kommt fertig aus game/continents.ts (Meister und Platzierte aller Länder des Verbands).
// Ablauf: Qualifikation (die Stärksten mit Freilos, bis die Gruppenphase bzw. der K.-o.-Teil
// voll ist) → Gruppenphase (Töpfe nach Stärke, Länder getrennt bzw. „je zwei Länder“, Zonen
// West/Ost) → zweite Gruppenrunde (Südamerika bis 1987) → K.-o. bis zum Finale. Jedes Spiel
// schlank über `ctGoals` (Poisson nach Stärke), nichts davon braucht Kader oder Spieltage.
// Gespeichert (Baum-Details nur für die letzten Jahre): Teilnehmer `t` (ohne „w_ct_“), Qualifikation `q`,
// Gruppentabellen `g`/`g2` („i.s.u.n.tore.gegentore;…“), K.-o.-Runden `r` („a.b.ga.gb[.e]“).
// =============================================================================
import type { CtCupEra } from '../data/world/continents';

const pois = (l: number, r: () => number) => { let k = 0, p = 1; const L = Math.exp(-l); do { k++; p *= r(); } while (p > L && k < 12); return k - 1; };
/** Tore eines Spiels: Heimvorteil oder neutral (gleiches Poisson-Modell wie engine/world.ts `worldMatchGoals`). */
export function ctGoals(a: number, b: number, r: () => number, neutral: boolean, k = 0.55): [number, number] {
  // k = 0,55 wie `worldMatchGoals`; zwischen Kontinenten (Weltpokal/Klub-WM) steiler k = 0,7:
  // Klassenunterschiede entscheiden klarer (Außenseiter-Siege gegen Europa blieben selten).
  const d = (a - b) / 10;
  const base = neutral ? [1.25, 1.25] : [1.4, 1.05];
  return [pois(Math.min(4.5, Math.max(0.2, base[0] * Math.exp(d * k))), r), pois(Math.min(4, Math.max(0.15, base[1] * Math.exp(-d * k))), r)];
}

/** Kontinentalpokal eines Jahres. `v` 2 = Modus je Epoche (Qualifikation/Gruppen); ohne `v` = alter K.-o.-Baum mit Freilosen. */
export interface CtCupRecord {
  w: string; ru: string; sc: string;
  t?: string[]; r?: string[];
  v?: 2; q?: string[]; g?: string[]; g2?: string[];
}

const PFX = 'w_ct_';
/** Teilnehmer eines Kontinentalpokals als Vereins-IDs (Reihenfolge = Indizes in `q`/`g`/`r`). */
export function cupTeamIds(rec: CtCupRecord): string[] {
  const t = rec.t ?? [];
  return rec.v === 2 ? t.map((x) => (x.startsWith('=') ? x.slice(1) : PFX + x)) : t;
}

export interface CupInput {
  era: CtCupEra;
  year: number;
  /** Feld (Meister zuerst, dann nach Stärke), ohne einen spät einsteigenden Titelverteidiger. */
  field: string[];
  /** Titelverteidiger, der erst in der zweiten Gruppenrunde bzw. im K.-o. einsteigt. */
  late?: string;
  str: (id: string) => number;
  country: (id: string) => string;
  /** Westasien = 0, sonst 1 (Zonen). */
  zone: (id: string) => 0 | 1;
  r: () => number;
}

interface Row { i: number; w: number; d: number; l: number; gf: number; ga: number; pts: number; pos: number }

export function playContinentalCup(inp: CupInput): CtCupRecord | null {
  const { era, r } = inp;
  const t = [...inp.field];
  const lateIdx = inp.late && !t.includes(inp.late) ? t.push(inp.late) - 1 : -1;
  if (t.length - (lateIdx >= 0 ? 1 : 0) < 2) return null;
  const S = t.map((id) => inp.str(id));
  const win3 = inp.year >= 1995 ? 3 : 2;
  const shuffle = <T>(a: T[]): T[] => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const byStr = (a: number, b: number) => S[b] - S[a];

  /** K.-o.-Duell (Gesamtergebnis); a hat Heimrecht im Rückspiel. */
  const tie = (a: number, b: number, legs: 1 | 2, neutral: boolean): { s: string; w: number; ga: number; gb: number; e: number } => {
    let ga: number, gb: number, e = 0;
    if (legs === 2) {
      const [h1, a1] = ctGoals(S[b], S[a], r, false);
      const [h2, a2] = ctGoals(S[a], S[b], r, false);
      ga = a1 + h2; gb = h1 + a2;
    } else [ga, gb] = ctGoals(S[a], S[b], r, neutral);
    let w = ga > gb ? a : gb > ga ? b : -1;
    if (w < 0) {
      const pa = 0.5 + (S[a] - S[b]) / 60;
      if (r() < 0.3) { e = 1; if (r() < pa) ga++; else gb++; w = ga > gb ? a : b; } else { w = r() < pa ? a : b; e = w === a ? 2 : 3; }
    }
    return { s: `${a}.${b}.${ga}.${gb}${e ? `.${e}` : ''}`, w, ga, gb, e };
  };

  // ---------------------------------------------------------------- Qualifikation
  let cur = t.map((_, i) => i).filter((i) => i !== lateIdx);
  // Ohne Gruppen: K.-o.-Teil als Zweierpotenz (höchstens `ko`), der Titelverteidiger zählt mit.
  let pow = 1; while (pow * 2 <= cur.length + (lateIdx >= 0 ? 1 : 0)) pow *= 2;
  const firstStage = era.grp ? era.grp.n * era.grp.per : Math.min(era.ko ?? 8, pow) - (lateIdx >= 0 ? 1 : 0);
  const q: string[] = [];
  while (cur.length > firstStage) {
    const k = Math.min(cur.length - firstStage, Math.floor(cur.length / 2));
    const sorted = [...cur].sort(byStr);
    const bye = sorted.slice(0, sorted.length - 2 * k);
    const play = shuffle(sorted.slice(sorted.length - 2 * k));
    const ties: string[] = [], won: number[] = [];
    for (let i = 0; i < play.length; i += 2) { const x = tie(play[i], play[i + 1], era.legs, era.legs === 1); ties.push(x.s); won.push(x.w); }
    q.push(ties.join(','));
    cur = [...bye, ...won];
  }

  // ---------------------------------------------------------------- Gruppen
  const playGroups = (ids: number[][], legs: 1 | 2, neutral: boolean, games?: number): Row[][] => ids.map((grp) => {
    const rows = new Map<number, Row>(grp.map((i) => [i, { i, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0, pos: 0 }]));
    const n = grp.length;
    // Rundenplan (Kreis-Methode); `games` begrenzt die Spiele je Team (Ligaphase).
    const ring = n % 2 ? [...grp, -1] : [...grp];
    const rounds = ring.length - 1;
    for (let rd = 0; rd < Math.min(rounds, games ?? rounds); rd++) {
      for (let k = 0; k < ring.length / 2; k++) {
        const a = ring[k], b = ring[ring.length - 1 - k];
        if (a < 0 || b < 0) continue;
        const games2: [number, number][] = legs === 2 ? [[a, b], [b, a]] : [rd % 2 ? [a, b] : [b, a]];
        for (const [h, aw] of games2) {
          const [hg, ag] = ctGoals(S[h], S[aw], r, neutral);
          const rh = rows.get(h)!, ra = rows.get(aw)!;
          rh.gf += hg; rh.ga += ag; ra.gf += ag; ra.ga += hg;
          if (hg > ag) { rh.w++; ra.l++; rh.pts += win3; } else if (hg < ag) { ra.w++; rh.l++; ra.pts += win3; } else { rh.d++; ra.d++; rh.pts++; ra.pts++; }
        }
      }
      ring.splice(1, 0, ring.pop()!);
    }
    const out = [...rows.values()].sort((x, y) => y.pts - x.pts || (y.gf - y.ga) - (x.gf - x.ga) || y.gf - x.gf || S[y.i] - S[x.i]);
    out.forEach((x, p) => { x.pos = p; });
    return out;
  });
  const enc = (gs: Row[][]) => gs.map((rows) => rows.map((x) => `${x.i}.${x.w}.${x.d}.${x.l}.${x.gf}.${x.ga}`).join(';'));
  const rank = (a: Row, b: Row) => a.pos - b.pos || b.pts - a.pts || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf || S[b.i] - S[a.i];

  let g: string[] | undefined, g2: string[] | undefined;
  let ko: number[] = cur;
  if (era.grp) {
    const st = era.grp;
    const groups = drawGroups(cur, st.n, st.per, { S, pair: !!st.pair, zones: !!st.zones, country: (i) => inp.country(t[i]), zone: (i) => inp.zone(t[i]), shuffle });
    const tables = playGroups(groups, st.legs ?? 2, !!st.neutral, st.games);
    g = enc(tables);
    const all = tables.flat();
    let adv = all.filter((x) => x.pos < st.adv);
    const rest = all.filter((x) => x.pos >= st.adv).sort(rank);
    if (era.grp2) {
      // Halbfinalgruppen: Gruppensieger + Titelverteidiger, fehlende Plätze mit den besten Zweiten.
      const need = era.grp2.n * era.grp2.per;
      const ids = [...(lateIdx >= 0 ? [lateIdx] : []), ...adv.sort(rank).map((x) => x.i)];
      while (ids.length < need && rest.length) ids.push(rest.shift()!.i);
      const gs2 = shuffle(ids.slice(0, need)).reduce<number[][]>((acc, id, k) => { (acc[k % era.grp2!.n] ??= []).push(id); return acc; }, []);
      const tab2 = playGroups(gs2, 2, false);
      g2 = enc(tab2);
      ko = tab2.map((rows) => rows[0].i);
    } else {
      // K.-o.: Gruppenerste gegen Gruppenzweite (Rangliste 1 gegen n); Titelverteidiger vorn.
      let n = 1; while (n < adv.length + (lateIdx >= 0 ? 1 : 0)) n *= 2;
      adv = adv.sort(rank);
      const ids = [...(lateIdx >= 0 ? [lateIdx] : []), ...adv.map((x) => x.i)];
      while (ids.length < n && rest.length) ids.push(rest.shift()!.i); // beste Gruppenzweite/-dritte rücken nach
      ko = ids.slice(0, n);
    }
  } else if (lateIdx >= 0) ko = [lateIdx, ...cur];

  // ---------------------------------------------------------------- K.-o.
  // Paarungen 1 gegen n, 2 gegen n−1 … (Gesetzte vorn), danach Sieger der Reihe nach.
  if (!era.grp || !era.grp2) {
    const seeded = [...ko];
    const order: number[] = [];
    for (let i = 0; i < seeded.length / 2; i++) order.push(seeded[i], seeded[seeded.length - 1 - i]);
    if (seeded.length % 2) order.push(seeded[Math.floor(seeded.length / 2)]);
    ko = order;
  }
  const rounds: string[] = [];
  let finalScore = '';
  let last: { w: number; a: number; b: number } | null = null;
  while (ko.length > 1) {
    const teams = ko.length;
    const isFinal = teams === 2;
    const legs = era.koLegs?.[teams] ?? (isFinal ? era.finalLegs : era.legs);
    const next: number[] = [], ties: string[] = [];
    for (let i = 0; i + 1 < ko.length; i += 2) {
      const x = tie(ko[i], ko[i + 1], legs, isFinal || legs === 1);
      ties.push(x.s); next.push(x.w);
      if (isFinal) {
        last = { w: x.w, a: ko[i], b: ko[i + 1] };
        finalScore = `${x.w === ko[i] ? `${x.ga}:${x.gb}` : `${x.gb}:${x.ga}`}${x.e === 1 ? ' n. V.' : x.e > 1 ? ' i. E.' : ''}`;
      }
    }
    if (ko.length % 2) next.push(ko[ko.length - 1]);
    rounds.push(ties.join(','));
    ko = next;
  }
  if (!last) return null;
  // Teilnehmer ohne das gemeinsame Präfix „w_ct_“ (Speicher; `cupTeamIds` setzt es wieder davor).
  const rec: CtCupRecord = { v: 2, w: t[last.w], ru: t[last.w === last.a ? last.b : last.a], sc: finalScore, t: t.map((id) => (id.startsWith(PFX) ? id.slice(PFX.length) : `=${id}`)), r: rounds };
  if (q.length) rec.q = q;
  if (g) rec.g = g;
  if (g2) rec.g2 = g2;
  return rec;
}

/** Gruppen auslosen: Töpfe nach Stärke; Länder getrennt (bzw. „je zwei Länder“ zusammen), Zonen West/Ost. */
function drawGroups(ids: number[], n: number, per: number, o: {
  S: number[]; pair: boolean; zones: boolean; country: (i: number) => string; zone: (i: number) => 0 | 1; shuffle: <T>(a: T[]) => T[];
}): number[][] {
  const groups: number[][] = Array.from({ length: n }, () => []);
  const sorted = [...ids].sort((a, b) => o.S[b] - o.S[a]);
  if (o.pair) {
    // Südamerika bis 1999: die Teams zweier Länder bilden eine Gruppe.
    const by = new Map<string, number[]>();
    for (const i of sorted) (by.get(o.country(i)) ?? by.set(o.country(i), []).get(o.country(i))!).push(i);
    const blocks = o.shuffle([...by.values()]);
    const left: number[] = [];
    for (const b of blocks.sort((a, b) => b.length - a.length)) {
      const gr = groups.find((x) => x.length + b.length <= per);
      if (gr) gr.push(...b); else left.push(...b);
    }
    for (const i of left) { const gr = groups.filter((x) => x.length < per).sort((a, b) => a.length - b.length)[0] ?? groups[0]; gr.push(i); }
    return groups;
  }
  // Zonen: West füllt die erste Hälfte der Gruppen, Ost die zweite (Überhang in die andere Hälfte).
  const half = Math.ceil(n / 2);
  const allowed = (i: number, gi: number) => !o.zones || (o.zone(i) === 0 ? gi < half : gi >= half);
  for (let p = 0; p < per; p++) {
    const pot = o.shuffle(sorted.slice(p * n, p * n + n));
    for (const i of pot) {
      const open = groups.map((gr, gi) => ({ gr, gi })).filter((x) => x.gr.length === p);
      const pick = open.find((x) => allowed(i, x.gi) && !x.gr.some((j) => o.country(j) === o.country(i)))
        ?? open.find((x) => allowed(i, x.gi))
        ?? open.find((x) => !x.gr.some((j) => o.country(j) === o.country(i)))
        ?? open[0] ?? { gr: [...groups].sort((a, b) => a.length - b.length)[0] };
      pick.gr.push(i);
    }
  }
  return groups;
}

/**
 * Absteiger eines Meisterpokals in einen weiteren Kontinentalpokal desselben Jahres
 * (data/world/continents/secondCups.ts `drop`): Gruppendritte (`g3`) und Verlierer der letzten
 * Qualifikationsrunde (`q`). Nur für Sätze `v` 2 mit Details.
 */
export function cupDropouts(rec: CtCupRecord | undefined, drop: { g3?: boolean; q?: number } | undefined, str: (id: string) => number): string[] {
  if (!rec || rec.v !== 2 || !drop) return [];
  const t = cupTeamIds(rec);
  const out: string[] = [];
  if (drop.g3) for (const grp of rec.g ?? []) { const row = grp.split(';')[2]; if (row) out.push(t[Number(row.split('.')[0])]); }
  if (drop.q && rec.q?.length) {
    const losers: string[] = [];
    for (const s of rec.q[rec.q.length - 1].split(',').filter(Boolean)) {
      const [a, b, ga, gb, e = 0] = s.split('.').map(Number);
      const win = e === 2 ? a : e === 3 ? b : ga > gb ? a : b;
      losers.push(t[win === a ? b : a]);
    }
    out.push(...losers.filter(Boolean).sort((x, y) => str(y) - str(x)).slice(0, drop.q));
  }
  return out.filter(Boolean);
}
