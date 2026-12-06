// =============================================================================
// DATENSATZ AUF DEN AKTUELLEN SPIELSTAND BRINGEN (Wunsch Pascal 6.12.2026: „Editor mit der Datenbank
// des Spiels verknüpfen“). Ein Datensatz ist eine vollständige Kopie der Daten zum Zeitpunkt seines
// Anlegens; was das Spiel danach neu bekommt (z. B. 510 weitere Starspieler mit Laufbahnen, neue
// Vereine/Saisons in den Weltdaten, Amateur-Städte), fehlte bisher in alten Kopien. `upgradeDataset`
// ergänzt beim Öffnen im Editor und beim Anwenden im Spiel alles Eingebaute, das im Datensatz fehlt –
// außer Einträgen, die der Ersteller bewusst gelöscht hat (`removed`, vom Editor gepflegt).
// Eigene Änderungen bleiben unberührt; ergänzt wird nur, was ganz fehlt.
// Schlüssel in `removed`: `legend:<id>`, `club:<land>:<id>`, `season:<land>:<jahr>`, `pool:<stadt>`.
// =============================================================================
import { completeLegends } from '../legends';
import type { Dataset } from './schema';

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

/** Löschen im Editor merken, damit das Ergänzen den Eintrag nicht zurückholt. */
export function markRemoved(d: Dataset, key: string): void {
  const r = (d.removed ??= []);
  if (!r.includes(key)) r.push(key);
}

/** Ergänzt fehlende eingebaute Einträge; liefert die Zahl der ergänzten Einträge. */
export function upgradeDataset(d: Dataset, std: Dataset): number {
  if (!d || d === std) return 0;
  const gone = new Set(d.removed ?? []);
  let n = 0;

  // Starspieler: fehlt die Liste ganz, gilt ohnehin die eingebaute (schema.ts); eine leere Liste schaltet sie ab.
  if (Array.isArray(d.legendsV2) && d.legendsV2.length && std.legendsV2) {
    const have = new Set(d.legendsV2.map((l) => l?.id));
    for (const l of std.legendsV2) if (!have.has(l.id) && !gone.has(`legend:${l.id}`)) { d.legendsV2.push(clone(l)); n++; }
    completeLegends(d.legendsV2);
  }

  // Weltdaten: fehlende Länder gelten im Spiel ohnehin als eingebaut; je vorhandenem Land Vereine und Saisons ergänzen.
  if (d.worldData && std.worldData) {
    for (const [cc, se] of Object.entries(std.worldData)) {
      const e = d.worldData[cc];
      if (!e) continue;
      const removedClubs = new Set([...gone].filter((k) => k.startsWith(`club:${cc}:`)).map((k) => k.slice(cc.length + 6)));
      const have = new Set(e.clubs.map((c) => c.id));
      for (const c of se.clubs) if (!have.has(c.id) && !removedClubs.has(c.id)) { e.clubs.push(clone(c)); n++; }
      for (const [y, row] of Object.entries(se.seasons)) {
        if (e.seasons[y] || gone.has(`season:${cc}:${y}`)) continue;
        const r = clone(row);
        if (removedClubs.size) {
          const keep = (ids?: string[]) => ids?.filter((id) => !removedClubs.has(id));
          r.t1 = keep(r.t1) ?? [];
          if (r.t2) r.t2 = keep(r.t2);
          if (r.t2b) r.t2b = keep(r.t2b);
        }
        e.seasons[y] = r; n++;
      }
    }
  }

  // Amateur-Pool: neue Städte ergänzen.
  if (Array.isArray(d.poolTowns) && std.poolTowns) {
    const have = new Set(d.poolTowns.map((t) => t.town));
    for (const t of std.poolTowns) if (!have.has(t.town) && !gone.has(`pool:${t.town}`)) { d.poolTowns.push(clone(t)); n++; }
  }
  return n;
}
