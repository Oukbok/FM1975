// =============================================================================
// Foto-Slots für Trainingslager-Ziele (Planer › Trainingsprogramm, großes Ortsbild)
// -----------------------------------------------------------------------------
// Liegt ein Foto unter `images/camp/<ziel-id>.webp`, hier die Ziel-ID eintragen –
// dann zeigt der Planer das Foto statt der gezeichneten Landschaft
// (views/squad/camp/CampScenery.tsx bleibt Rückfall, auch bei Ladefehlern).
// Nur eingetragene Ziele werden geladen (keine 404-Anfragen). Motive je Ziel:
// docs/images/camp.md. Format: WebP 1280 × 800 px (16:10), Landschaft/Ort ohne
// Personen und Logos, entsättigt und kühl (wie die übrigen Hintergrundfotos).
// =============================================================================
export const CAMP_PHOTOS: Record<string, true> = {
  algarve: true,
  asien: true,
  barsinghausen: true,
  dubai: true,
  engadin: true,
  florida: true,
  gruenberg: true,
  harz: true,
  hennef: true,
  kaernten: true,
  kanaren: true,
  katar: true,
  lamanga: true,
  malente: true,
  mallorca: true,
  malta: true,
  norderney: true,
  salzburgerland: true,
  sauerland: true,
  schwarzwald: true,
  schweiz: true,
  spanien: true,
  sportschule: true,
  steiermark: true,
  suedafrika: true,
  suedtirol: true,
  sylt: true,
  tegernsee: true,
  timmendorf: true,
  tirol: true,
  tuerkei: true,
  usatour: true,
  wedau: true,
  zillertal: true,
  zypern: true,
};

export function campPhoto(destId: string): string | null {
  return CAMP_PHOTOS[destId] ? `assets/camp/${destId}.webp` : null;
}
