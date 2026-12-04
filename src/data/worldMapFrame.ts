// =============================================================================
// ERZEUGT von scripts/world-map-templates.mjs – nicht von Hand ändern.
// Rahmen der Weltkarte (Jugendcamps) in Equal Earth: X = (x + xMax) · s, Y = (yN − y) · s (Pixel der Detailstufe).
// Übersicht world.webp: Pixel = Rahmen · ovScale + (0, ovOffsetY). Kachel rZcS: Kern [c·coreW, r·coreH, coreW, coreH],
// Bild = Kern + margin je Seite (tileW × tileH).
// =============================================================================
/* eslint-disable */
export const WORLD_FRAME = {"width":5376,"height":2496,"s":993.1169,"xMax":2.70663,"yN":1.379568,"latN":84,"latS":-58,"ovW":1536,"ovH":1024,"ovScale":0.285714,"ovOffsetY":155.43,"tileW":1536,"tileH":1024,"coreW":1344,"coreH":832,"margin":96,"cols":4,"rows":3} as const;

/** Kacheln mit Land (reine Meerkacheln haben kein Bild). */
export const WORLD_TILES: string[] = ["r0c0","r0c1","r0c2","r0c3","r1c0","r1c1","r1c2","r1c3","r2c1","r2c2","r2c3"];
