// Programmteile (Code-Splitting, scripts/build.mjs) werden erst bei Bedarf nachgeladen. Zwei Fehlerbilder:
// 1. Neue Fassung veröffentlicht, Tab noch alt: die alten Stücke gibt es nicht mehr.
// 2. Der Browser hat für ein Stück eine HTML-Seite statt JavaScript im Cache (früher lieferte Cloudflare
//    für fehlende Dateien index.html, und /chunks/* darf ein Jahr im Cache bleiben). Dann hilft auch
//    Strg+F5 nicht – das Stück muss gezielt frisch geholt werden.
// Bei beidem: betroffene Stücke frisch holen (überschreibt den Browser-Cache), Seite neu laden und ein
// begonnenes Laden danach fortsetzen. Höchstens 3 Versuche je 2 Minuten (keine Schleife).

const PENDING = 'fm1975_pending_load';
const RELOADS = 'fm1975_chunk_reloads';

/** Ob ein Fehler vom gescheiterten Nachladen eines Programmteils stammt. */
export function isChunkLoadError(e: unknown): boolean {
  const m = e instanceof Error ? `${e.name} ${e.message}` : String(e);
  return /dynamically imported module|Importing a module script failed|error loading dynamically imported module|Failed to load module script|ChunkLoadError/i.test(m);
}

function mayReload(): boolean {
  try {
    const now = Date.now();
    const recent = (JSON.parse(sessionStorage.getItem(RELOADS) ?? '[]') as number[]).filter((t) => now - t < 120_000);
    if (recent.length >= 3) return false;
    sessionStorage.setItem(RELOADS, JSON.stringify([...recent, now]));
    return true;
  } catch { return false; }
}

/** Stücke dieser Seite (und die im Fehler genannte Datei) am Browser-Cache vorbei neu holen. */
async function refreshChunks(e: unknown): Promise<void> {
  const urls = new Set<string>(String(e instanceof Error ? e.message : e).match(/https?:\/\/[^\s'"]+?\.js/g) ?? []);
  try {
    for (const r of performance.getEntriesByType('resource')) if (/\/chunks\/[^/?#]+\.js$/.test(r.name)) urls.add(r.name);
  } catch { /* ohne Performance-API nur die genannte Datei */ }
  await Promise.all([...urls].map((u) => fetch(u, { cache: 'reload' }).catch(() => {})));
}

/** Cache auffrischen, Seite neu laden und danach `slot` laden (sonst nur neu laden). false = schon zu oft versucht. */
export function reloadAfterChunkError(e: unknown, slot?: string): boolean {
  if (!mayReload()) return false;
  try { if (slot) sessionStorage.setItem(PENDING, slot); } catch { /* nur neu laden */ }
  void refreshChunks(e).finally(() => location.reload());
  return true;
}

/** Nach dem Neuladen: Spielstand, dessen Laden vor dem Neuladen begonnen hatte (einmalig). */
export function takePendingLoad(): string | null {
  try {
    const s = sessionStorage.getItem(PENDING);
    sessionStorage.removeItem(PENDING);
    return s;
  } catch { return null; }
}
