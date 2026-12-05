// =============================================================================
// Stärkepunkte je Grund für das Treppendiagramm der Bewertungsrunde (Liste statt Map wie
// ratingScript.ts `reasonPoints`; ältere Stände ohne `s` hier mit Nachkommastelle statt ganzer Pfeile) (Wunsch Pascal 12/2026:
// statt Pfeilreihen eine Zahl mit einer Nachkommastelle, die Summe ergibt genau die
// Änderung). Grundlage sind die Beiträge `v` aus dem Entwicklungsprotokoll
// (engine/ratingReasons.ts): Sie werden auf die tatsächliche Änderung umgerechnet,
// Gegengründe behalten ihr Vorzeichen. Hinweise (v = 0) bekommen keine Zahl.
// =============================================================================
import type { RatingReason } from '../../engine/devLog';

export interface ReasonPoint { x: RatingReason; pts: number }

const r1 = (v: number) => Math.round(v * 10) / 10;

/** Gründe mit Wirkung in Stärkepunkten, nach Betrag sortiert; Summe = delta (auf 0,1 genau). */
export function reasonPoints(row: { delta: number; reasons: RatingReason[] }): ReasonPoint[] {
  // Neue Spielstände: Stärkepunkte je Grund stehen schon im Protokoll (engine/ratingReasons.ts, Feld `s`).
  const withS = row.reasons.filter((x) => x.v !== 0);
  if (withS.length && withS.every((x) => x.s != null)) return withS.filter((x) => x.s !== 0).map((x) => ({ x, pts: x.s! })).sort((a, b) => Math.abs(b.pts) - Math.abs(a.pts));
  // Ältere Stände: Beiträge `v` (Bruchteile eines Stärkepunkts) behutsam auf die Änderung
  // skalieren (höchstens ×1,5, mindestens ×0,5); was dann noch fehlt, ist die Auszahlung
  // dieser Runde (Höchstgrenze, Rest für später, knappe Entscheidung) – eigener Posten.
  const list = row.reasons.filter((x) => x.v !== 0);
  const d = row.delta;
  if (d === 0) return [];
  const sum = list.reduce((a, x) => a + x.v, 0);
  const f = Math.sign(sum) === Math.sign(d) && Math.abs(sum) > 0.05 ? Math.min(1.5, Math.max(0.5, d / sum)) : 1;
  let out: ReasonPoint[] = list.map((x) => ({ x, pts: r1(x.v * f) }));
  out = out.filter((p) => p.pts !== 0);
  // Rest: größere Lücke als eigener Posten, Rundungsrest auf den größten Grund – die Summe stimmt immer.
  const rest = r1(d - out.reduce((a, p) => a + p.pts, 0));
  if (Math.abs(rest) >= 0.15) out.push({ x: { k: 'auszahlung', v: rest, text: rest > 0 ? 'Auszahlung dieser Runde' : 'Grenze dieser Runde' }, pts: rest });
  else if (rest !== 0) {
    const main = [...out].sort((a, b) => Math.abs(b.pts) - Math.abs(a.pts))[0];
    if (main) main.pts = r1(main.pts + rest);
  }
  return out.filter((p) => p.pts !== 0).sort((a, b) => Math.abs(b.pts) - Math.abs(a.pts));
}

/** Anzeigename eines Grundes (Wunsch Pascal: „Übertrag“ war unverständlich). */
export function reasonLabel(x: RatingReason): string {
  if (x.k === 'start' && /Übertrag|offener Abbau/.test(x.text)) return x.v >= 0 ? 'Noch offen aus der letzten Bewertung' : 'Noch offener Abbau aus der letzten Bewertung';
  return x.text;
}

/** „+1,3“ / „−0,2“ */
export const fmtPts = (v: number) => `${v > 0 ? '+' : v < 0 ? '−' : '±'}${Math.abs(v).toFixed(1).replace('.', ',')}`;
