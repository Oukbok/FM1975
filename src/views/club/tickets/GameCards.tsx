// =============================================================================
// Kartenverkauf › Heimspiele als Fotokarten (Wahl Pascal 12.12.2026, Mockup foto/02 Variante 4):
// sechs Heimspiele nebeneinander, beginnend mit den zwei letzten gespielten. Je Karte Gegner,
// Datum, Wettbewerb, Zuschauer (Ist oder erwartete Spanne) und Auslastung; die Preiskategorie
// oben rechts schaltet bei kommenden Spielen (automatisch → Normal → Top → Rabatt).
// Klick auf eine Karte wählt das Spiel für die Preis-Prognose unten.
// =============================================================================
import ClubCrest from '../../../components/ClubCrest';
import { CAT_KEYS, LOGE_GUESTS } from '../../../data/seatingCatalog';
import { capacityOf, cycleMatchCat, totalOf, type GameForecast, type HomeGame } from '../../../game/ticketsGame';
import type { Game } from '../../../game/state';
import type { TicketPriceCat, TicketSettings } from '../../../types';
import { PhotoBar, PhotoCard, photoFor } from '../../../ui/photo/PhotoKit';
import { n0, span } from './ticketFmt';

export const CARD_COUNT = 6;

export function catLabel(c: TicketPriceCat, t: TicketSettings): string {
  return c === 'top' ? `Top +${t.topPct} %` : c === 'rabatt' ? `Rabatt −${t.rabattPct} %` : 'Normal';
}

const fmtD = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.`;

/** Erster sichtbarer Index: zwei gespielte Spiele vor dem nächsten. */
export function firstCard(games: HomeGame[]): number {
  const next = games.findIndex((h) => !h.played);
  const at = next < 0 ? games.length : next;
  return Math.max(0, Math.min(at - 2, games.length - CARD_COUNT));
}

export function GameCards({ g, games, from, fcs, t, sel, onSel, onChange }: {
  g: Game; games: HomeGame[]; from: number; fcs: Map<string, GameForecast | null>; t: TicketSettings;
  sel: HomeGame | null; onSel: (key: string) => void; onChange: () => void;
}) {
  const list = games.slice(from, from + CARD_COUNT);
  return (
    <div className="pk-cards tk2-cards" style={{ gridTemplateColumns: `repeat(${CARD_COUNT}, 1fr)` }}>
      {list.map((hg) => {
        const f = fcs.get(hg.key) ?? null;
        const opp = g.clubs[hg.awayId];
        const ist = hg.log ? CAT_KEYS.reduce((a, k) => a + (k === 'loge' ? (hg.log!.sold[k] ?? 0) * LOGE_GUESTS : hg.log!.sold[k] ?? 0), 0) : null;
        const win: [number, number] | null = hg.log?.fc ? totalOf(hg.log.fc) : f ? f.total : null;
        const cap = hg.log ? capacityOf(hg.log.cap) : f ? f.capacity : null;
        const shown = ist ?? (win ? win[1] : null);
        const occ = shown != null && cap ? shown / cap : 0;
        const cat = hg.log?.priceCat ?? f?.priceCat ?? 'normal';
        const manual = !!t.match?.[hg.key];
        const year = Number(hg.date.slice(0, 4));
        const src = photoFor(year, { press: ['stadion', 'fans', 'torjubel', 'zweikampf', 'kopfball', 'torschuss'] }, `ticket|${hg.key}`);
        const tag = hg.played
          ? <span className={`tk2-cat tk-cat-${cat}`}>{catLabel(cat, t)}</span>
          : <span role="button" tabIndex={0} className={`tk2-cat tk-cat-${cat} set`} title="Preiskategorie wechseln"
            onClick={(e) => { e.stopPropagation(); cycleMatchCat(g, hg.key); onChange(); }}>{catLabel(cat, t)}{!manual && <i> · auto</i>}</span>;
        return (
          <PhotoCard key={hg.key} src={src} on={sel?.key === hg.key} dim={false} onClick={() => onSel(hg.key)} tag={tag}
            title={opp?.name ?? hg.awayId}
            big={<span className="tk2-big">{opp && <ClubCrest club={opp} size={46} />}<span>{shown != null ? (ist != null ? n0(ist) : span(win)) : '–'}</span></span>}
            lines={[`${fmtD(hg.date)} · ${hg.kind} · ${hg.played ? (ist != null ? 'Zuschauer' : 'gespielt') : 'erwartet'}${cap ? ` · ${Math.round(occ * 100)} %` : ''}`]}>
            <PhotoBar v={occ} />
          </PhotoCard>
        );
      })}
    </div>
  );
}
