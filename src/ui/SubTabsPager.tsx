// =============================================================================
// Blätterleiste im dritten Menü (Transfermarkt, Spielerpool) – Wunsch Pascal 12/2026:
// groß, als Papier-Kästchen auf dem Holz (keine dunkle Schrift direkt auf dem Holz),
// rechte Kante bündig mit der Spielerliste (CSS `.sub3-pager` / `.sub3-side` in 28-subtabs.css).
// =============================================================================
import type { ReactNode } from 'react';
import Icon from '../components/Icon';

export function Pager({ pg, pages, onPage, tip }: { pg: number; pages: number; onPage: (p: number) => void; tip?: ReactNode }) {
  return (
    <span className="sub3-pager">
      {tip}
      <button className="sub3-pg-btn" disabled={pg === 0} onClick={() => onPage(pg - 1)} aria-label="Vorige Seite"><Icon name="navPrev" /></button>
      <span className="sub3-page-n">Seite <b>{(pg + 1).toLocaleString('de-DE')}</b> / {pages.toLocaleString('de-DE')}</span>
      <button className="sub3-pg-btn" disabled={pg >= pages - 1} onClick={() => onPage(pg + 1)} aria-label="Nächste Seite"><Icon name="navNext" /></button>
    </span>
  );
}
