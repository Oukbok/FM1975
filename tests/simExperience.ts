// =============================================================================
// Erfahrung über lange Laufbahnen (Wunsch Pascal): `EXP=1 node scripts/sim.mjs 40`
// -----------------------------------------------------------------------------
// Verfolgt am Saisonende jeden Profi mit vollem Datensatz (g.players, ohne Jugend):
// Alter, Erfahrung, Pflichtspiele der Saison, Länderspiele, Europapokal-Einsätze,
// Turniere. Ausgabe:
//   EXP-ALTER  Verteilung je Alter (20/25/28/30/33/35): Ø, 10/50/90-%-Wert, Anteil ≥ 80/≥ 90
//   EXP-TYP    erstes Alter mit ≥ 90 je Laufbahn-Typ (Stammspieler, Nationalspieler,
//              Europapokal, Turnier, Reservist) und Anteil, der bis 34 darunter bleibt
//   EXP-WELT   Weltspieler (game/worldPool.ts): Erfahrung je Alter × Stärke
// Gezählt werden nur Laufbahnen, die mit ≤ 21 im Datensatz beginnen (sonst fehlt die
// Vorgeschichte), Verteilungen je Alter erst ab Saison 10 (Startkader verwässern sonst).
// =============================================================================
import type { Game } from '../src/game/state';
import type { Player } from '../src/types';
import { buildWorldPlayer } from '../src/game/worldPool';

interface Row { age: number; exp: number; apps: number; caps: number; euro: number; tourn: number; ov: number }
const rows = new Map<string, Row[]>();
let seasons = 0;
const snaps: { age: number; exp: number }[] = [];

function euroApps(g: Game): Map<string, number> {
  const m = new Map<string, number>();
  for (const cup of Object.values(g.euroCups ?? {})) for (const [pid, t] of Object.entries(cup?.xstats ?? {})) m.set(pid, (m.get(pid) ?? 0) + t[0]);
  return m;
}

/** Am Saisonende (vor startNextSeason) aufrufen. */
export function expTrack(g: Game): void {
  seasons++;
  const eu = euroApps(g);
  for (const p of Object.values(g.players) as Player[]) {
    if (p.isYouth || !p.clubId || (p as Player & { world?: boolean }).world) continue;
    const list = rows.get(p.id) ?? [];
    if (!list.length && p.age > 21) continue; // Vorgeschichte unbekannt
    list.push({ age: p.age, exp: p.attributes.experience ?? 0, apps: p.seasonStats?.appearances ?? 0, caps: p.intl?.caps ?? 0, euro: eu.get(p.id) ?? 0, tourn: p.intl?.tourn?.length ?? 0, ov: p.overall });
    rows.set(p.id, list);
    if (seasons >= 10) snaps.push({ age: p.age, exp: p.attributes.experience ?? 0 });
  }
  // Querschnitt aller Profis (auch ohne bekannte Vorgeschichte) ab Saison 10.
  if (seasons >= 10) for (const p of Object.values(g.players) as Player[]) {
    if (p.isYouth || !p.clubId || (p as Player & { world?: boolean }).world || rows.has(p.id)) continue;
    snaps.push({ age: p.age, exp: p.attributes.experience ?? 0 });
  }
}

const pct = (xs: number[], q: number) => { if (!xs.length) return NaN; const s = [...xs].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(q * s.length))]; };
const f0 = (x: number) => (Number.isFinite(x) ? x.toFixed(0) : '-');
const share = (xs: number[], t: number) => (xs.length ? `${Math.round((xs.filter((x) => x >= t).length / xs.length) * 100)} %` : '-');

function ageTable(label: string, list: { age: number; exp: number }[]): void {
  console.log(`${label}  Alter |    n |  Ø | 10 % | 50 % | 90 % | ≥80 | ≥90`);
  for (const a of [18, 20, 23, 25, 28, 30, 33, 35]) {
    const xs = list.filter((s) => s.age === a).map((s) => s.exp);
    if (!xs.length) continue;
    const avg = xs.reduce((s, x) => s + x, 0) / xs.length;
    console.log(`${label}  ${String(a).padStart(5)} | ${String(xs.length).padStart(4)} | ${f0(avg).padStart(2)} | ${f0(pct(xs, 0.1)).padStart(4)} | ${f0(pct(xs, 0.5)).padStart(4)} | ${f0(pct(xs, 0.9)).padStart(4)} | ${share(xs, 80).padStart(4)} | ${share(xs, 90).padStart(4)}`);
  }
}

/** Laufbahn-Typ bis zu einem Alter (nur Saisons ab 21). */
function typeOf(rs: Row[], upto: number): string[] {
  const r = rs.filter((x) => x.age >= 21 && x.age <= upto);
  if (!r.length) return [];
  const avgApps = r.reduce((s, x) => s + x.apps, 0) / r.length;
  const last = rs.filter((x) => x.age <= upto).pop()!;
  const euro = rs.filter((x) => x.age <= upto).reduce((s, x) => s + x.euro, 0);
  const t: string[] = [];
  if (avgApps >= 26) t.push('Stamm');
  else if (avgApps >= 14) t.push('Ergänzung');
  else t.push('Reservist');
  if (last.caps >= 20) t.push('National');
  if (euro >= 15) t.push('Europa');
  if (last.tourn >= 1) t.push('Turnier');
  if (avgApps >= 26 && last.caps < 5 && euro < 6) t.push('nurLiga');
  return t;
}

export function expSummary(g: Game): void {
  console.log(`EXP: ${rows.size} Laufbahnen verfolgt (Beginn ≤ 21), ${seasons} Saisons`);
  ageTable('EXP-ALTER alle  ', snaps);
  const tracked: { age: number; exp: number }[] = [];
  for (const rs of rows.values()) for (const r of rs) tracked.push(r);
  ageTable('EXP-ALTER eigene', tracked);
  // Erstes Alter mit ≥ 90 je Typ (Typ festgelegt mit dem Stand bei 33 Jahren).
  const T = ['Stamm', 'Ergänzung', 'Reservist', 'National', 'Europa', 'Turnier', 'nurLiga'];
  const by: Record<string, { n: number; first: number[]; never: number; e30: number[]; e33: number[] }> = {};
  for (const t of T) by[t] = { n: 0, first: [], never: 0, e30: [], e33: [] };
  for (const rs of rows.values()) {
    if (!rs.some((r) => r.age >= 33)) continue;
    const first = rs.find((r) => r.exp >= 90)?.age;
    const e30 = rs.find((r) => r.age === 30)?.exp, e33 = rs.find((r) => r.age === 33)?.exp;
    for (const t of typeOf(rs, 33)) {
      const b = by[t]; b.n++;
      if (first != null && first <= 34) b.first.push(first); else b.never++;
      if (e30 != null) b.e30.push(e30);
      if (e33 != null) b.e33.push(e33);
    }
  }
  console.log('EXP-TYP  Typ        |   n | 90+ erreicht | Alter 90+ (25/50/75 %) | Erf. mit 30 (Median) | mit 33');
  for (const t of T) {
    const b = by[t];
    if (!b.n) continue;
    console.log(`EXP-TYP  ${t.padEnd(10)} | ${String(b.n).padStart(3)} | ${String(Math.round((b.first.length / b.n) * 100)).padStart(9)} % | ${f0(pct(b.first, 0.25)).padStart(6)} / ${f0(pct(b.first, 0.5))} / ${f0(pct(b.first, 0.75))}${' '.repeat(8)} | ${f0(pct(b.e30, 0.5)).padStart(20)} | ${f0(pct(b.e33, 0.5))}`);
  }
  // Eigene Laufbahnen je Alter × Stärke (Vorlage für initialExperience erzeugter Spieler).
  const all = [...rows.values()].flat();
  for (const [lo, hi] of [[0, 64], [65, 74], [75, 82], [83, 99]]) {
    const cells = [20, 25, 28, 30, 33].map((a) => { const xs = all.filter((r) => r.age === a && r.ov >= lo && r.ov <= hi).map((r) => r.exp); return xs.length ? `${a}: ${f0(pct(xs, 0.5))} (${share(xs, 90)}, n ${xs.length})` : `${a}: -`; });
    console.log(`EXP-STÄRKE ${lo}-${hi}: ${cells.join(' | ')}`);
  }
  // Jugendliche: höchste Erfahrung mit ≤ 20.
  const young = [...rows.values()].flatMap((rs) => rs.filter((r) => r.age <= 20).map((r) => r.exp));
  console.log(`EXP-JUNG ≤ 20: n ${young.length}, Ø ${f0(young.reduce((s, x) => s + x, 0) / Math.max(1, young.length))}, 90 % ${f0(pct(young, 0.9))}, max ${f0(Math.max(0, ...young))}, ≥ 60: ${young.filter((x) => x >= 60).length}`);
  // Weltspieler (Erfahrung entsteht beim Bau aus Alter × Stärke).
  const pool = g.worldPool?.p ?? [];
  const step = Math.max(1, Math.floor(pool.length / 4000));
  const ws: { age: number; ov: number; exp: number }[] = [];
  for (let i = 0; i < pool.length; i += step) {
    const w = pool[i];
    if (w[12]) continue;
    const p = buildWorldPlayer(g, w);
    ws.push({ age: p.age, ov: w[8], exp: p.attributes.experience });
  }
  console.log(`EXP-WELT n ${ws.length} (Stichprobe): Median Erfahrung je Alter × Stärke (Anteil ≥ 90)`);
  for (const [lo, hi] of [[0, 64], [65, 74], [75, 82], [83, 99]]) {
    const cells = [20, 25, 28, 30, 33, 35].map((a) => {
      const xs = ws.filter((w) => Math.abs(w.age - a) <= (a >= 33 ? 1 : 0) && w.ov >= lo && w.ov <= hi).map((w) => w.exp);
      return xs.length ? `${a}: ${f0(pct(xs, 0.5))} (${share(xs, 90)}, n ${xs.length})` : `${a}: -`;
    });
    console.log(`EXP-WELT Stärke ${lo}-${hi}: ${cells.join(' | ')}`);
  }
}
