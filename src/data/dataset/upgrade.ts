// =============================================================================
// DATENSATZ AUF DEN AKTUELLEN SPIELSTAND BRINGEN (Wunsch Pascal 6.12.2026: „Editor mit der Datenbank
// des Spiels verknüpfen“). Ein Datensatz ist eine vollständige Kopie der Daten zum Zeitpunkt seines
// Anlegens; was das Spiel danach neu bekommt (z. B. 510 weitere Starspieler mit Laufbahnen, neue
// Vereine/Saisons in den Weltdaten, Amateur-Städte), fehlte bisher in alten Kopien. `upgradeDataset`
// ergänzt beim Öffnen im Editor und beim Anwenden im Spiel alles Eingebaute, das im Datensatz fehlt –
// außer Einträgen, die der Ersteller bewusst gelöscht hat (`removed`, vom Editor gepflegt).
// Eigene Änderungen bleiben unberührt; ergänzt wird nur, was ganz fehlt.
// Schlüssel in `removed`: `legend:<id>`, `club:<land>:<id>`, `season:<land>:<jahr>`, `pool:<land>:<ort>`.
// =============================================================================
import { completeLegends } from '../legends';
import type { Dataset } from './schema';
import { legacyGermanPool } from './amateurPools';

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

  // Amateur-Pool: altes Feld `poolTowns` (nur Deutschland) umstellen, dann je vorhandenem Land neue Orte ergänzen
  // (fehlt ein Land im Datensatz, gilt im Spiel ohnehin die eingebaute Liste).
  if (Array.isArray(d.poolTowns)) {
    if (!d.amateurPools?.ger) (d.amateurPools ??= {}).ger = legacyGermanPool(d.poolTowns);
    delete d.poolTowns;
    if (d.removed) d.removed = d.removed.map((k) => (/^pool:[^:]+$/.test(k) ? `pool:ger:${k.slice(5)}` : k));
  }
  if (d.amateurPools && std.amateurPools) {
    for (const [cc, list] of Object.entries(d.amateurPools)) {
      const se = std.amateurPools[cc];
      if (!Array.isArray(list) || !se) continue;
      const have = new Set(list.map((t) => t?.town));
      for (const t of se) if (!have.has(t.town) && !gone.has(`pool:${cc}:${t.town}`) && !gone.has(`pool:${t.town}`)) { list.push(clone(t)); n++; }
    }
  }
  tidyDataset(d); // zählt nicht als „ergänzt“
  return n;
}

/**
 * Regeln, die ältere Kopien noch nicht einhalten (12/2026), still nachziehen; liefert die Zahl der Änderungen:
 * - Spitzenablösen fallen nie (Wunsch Pascal): Einbrüche bleiben als Plateau stehen, wie in der eingebauten Kurve.
 * - Spielerbilder eines Starspielers ohne Bild, Foto und Ethnie (bleibt nach „Entfernen“ zurück) wirken nicht – weg damit.
 */
export function tidyDataset(d: Dataset): number {
  let n = 0;
  const recs = d.economy?.transferRecords;
  if (Array.isArray(recs)) {
    const sorted = [...recs].sort((a, b) => a.year - b.year);
    let w = 0, ge = 0;
    for (const r of sorted) {
      if (r.world < w) { r.world = w; n++; }
      if (r.germany < ge) { r.germany = ge; n++; }
      w = r.world; ge = r.germany;
    }
  }
  if (Array.isArray(d.playerPhotos)) {
    const before = d.playerPhotos.length;
    d.playerPhotos = d.playerPhotos.filter((e) => !(e?.legendId && !e.photos?.length && !e.portrait && !e.face));
    n += before - d.playerPhotos.length;
  }
  return n;
}
