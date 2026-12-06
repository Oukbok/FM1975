// =============================================================================
// Startvereine 1975/76 (Deutschland/DDR, `clubs.*`) ↔ Weltdaten (`worldData`, gleiche IDs):
// Name, Kürzel, Stadt und Farben gelten in beiden Richtungen (Wunsch Pascal: ein umbenannter
// Verein heißt überall gleich). Genutzt von Editor › Vereine, › Änderungen und tests/dataset-ingame.ts.
// =============================================================================
import { Dataset } from '../data/dataset/schema';
import { builtinDataset } from '../data/dataset/builtin';

interface AnyClub { id: string; name: string; shortName?: string; short?: string; city: string; primary?: string; secondary?: string; colors?: { primary: string; secondary: string }; rename?: [number, string][] }

function colorsOf(c: AnyClub) {
  return { primary: c.primary ?? c.colors?.primary ?? '#888888', secondary: c.secondary ?? c.colors?.secondary ?? '#FFFFFF' };
}

/** Startvereine → Weltdaten (gleiche IDs). Nur Felder, die vom Standard abweichen, werden
 *  gespiegelt; ein auf den Standard zurückgesetztes Feld holt auch in den Weltdaten den
 *  Standard zurück. So bleiben zeitbezogene Namen der Weltdaten (Karl-Marx-Stadt, Umzüge)
 *  unberührt, solange niemand den Verein ändert. */
let stdCache: Dataset | null = null;
export function mirrorStart(ds: Dataset): void {
  const std = (stdCache ??= builtinDataset());
  const startOfDs = (d: Dataset): [string, AnyClub[]][] => [['ger', [...d.clubs.tier1, ...d.clubs.secondNord, ...d.clubs.secondSued] as unknown as AnyClub[]], ['gdr', [...d.clubs.ddrOberliga, ...d.clubs.ddrLiga] as unknown as AnyClub[]]];
  const stdStart = new Map(startOfDs(std).flatMap(([, l]) => l).map((c) => [c.id, c]));
  for (const [cc, list] of startOfDs(ds)) {
    const w = ds.worldData?.[cc];
    if (!w) continue;
    const by = new Map(w.clubs.map((c) => [c.id, c]));
    const stdW = new Map((std.worldData?.[cc]?.clubs ?? []).map((c) => [c.id, c]));
    for (const c of list) {
      const r = by.get(c.id);
      if (!r) continue;
      const s0 = stdStart.get(c.id), w0 = stdW.get(c.id);
      const col = colorsOf(c), col0 = s0 ? colorsOf(s0) : null;
      const pick = <V,>(mine: V, std0: V | undefined, world0: V | undefined, cur: V): V => (s0 && mine === std0 ? (world0 ?? cur) : mine);
      r.name = pick(c.name, s0?.name, w0?.name, r.name);
      if (r.rename?.length && w0 && r.name !== w0.name) delete r.rename;
      if (c.shortName) r.short = pick(c.shortName, s0?.shortName, w0?.short, r.short);
      r.city = pick(c.city, s0?.city, w0?.city, r.city);
      const same = col0 && col.primary === col0.primary && col.secondary === col0.secondary;
      const nextCol = same && w0 ? w0.colors : col;
      if (r.colors.primary !== nextCol.primary || r.colors.secondary !== nextCol.secondary) r.colors = { ...nextCol };
    }
  }
}

/**
 * Weltdaten → Startvereine (Gegenstück zu `mirrorStart`): Ändert jemand einen deutschen bzw. DDR-Verein
 * in den Weltdaten (Ligen je Saison, „Alle Vereine“), gilt der neue Name/Kürzel/Stadt/Farben auch für
 * den Startverein mit derselben ID – sonst zeigen Startvereinsauswahl, Vorschlagslisten und Spielstart
 * 1975 weiter den alten Namen, und `mirrorStart` würde die Änderung beim nächsten Mal zurückdrehen.
 */
export function mirrorWorld(ds: Dataset, cc: string): void {
  const std = (stdCache ??= builtinDataset());
  const w = ds.worldData?.[cc];
  if (!w) return;
  const start = new Map(([...ds.clubs.tier1, ...ds.clubs.secondNord, ...ds.clubs.secondSued, ...ds.clubs.ddrOberliga, ...ds.clubs.ddrLiga] as unknown as AnyClub[]).map((c) => [c.id, c]));
  const stdW = new Map((std.worldData?.[cc]?.clubs ?? []).map((c) => [c.id, c]));
  for (const r of w.clubs) {
    const c = start.get(r.id), w0 = stdW.get(r.id);
    if (!c) continue;
    if (r.name !== (w0?.name ?? c.name)) c.name = r.name;
    if (r.short && r.short !== (w0?.short ?? r.short)) { if (c.short != null) c.short = r.short; else c.shortName = r.short; }
    if (r.city !== (w0?.city ?? c.city)) c.city = r.city;
    if (w0 && (r.colors.primary !== w0.colors.primary || r.colors.secondary !== w0.colors.secondary)) {
      if (c.colors) c.colors = { ...r.colors }; else { c.primary = r.colors.primary; c.secondary = r.colors.secondary; }
    }
  }
}

/**
 * Umbenennungen der Weltdaten (`rename`: ab Jahr X anderer Name) gelten nur für den eingebauten Namen:
 * Wer den Namen im Editor ändert, will ihn in allen Jahren sehen (Wunsch Pascal) – sonst erschiene
 * ab dem Umbenennungsjahr wieder der alte Name.
 */
export function dropStaleRenames(ds: Dataset, cc: string): void {
  const std = (stdCache ??= builtinDataset());
  const stdW = new Map((std.worldData?.[cc]?.clubs ?? []).map((c) => [c.id, c]));
  for (const r of ds.worldData?.[cc]?.clubs ?? []) {
    const w0 = stdW.get(r.id);
    if (r.rename?.length && w0 && r.name !== w0.name) delete r.rename;
  }
}

/** Eingebauter Datensatz (einmal erzeugt) – zum Vergleich „eigener Verein oder eingebaut?“. */
export function standardDataset(): Dataset { return (stdCache ??= builtinDataset()); }
