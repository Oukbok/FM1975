// =============================================================================
// DIE BESTEN DER SAISON — Enthüllung im Popup (Wunsch Pascal 12/2026, Mockup 14):
// Kategorie für Kategorie (Torwart, Abwehr, Mittelfeld, Sturm, Spieler der Saison, Newcomer).
// Die Karten liegen verdeckt (Navy-Rückseite mit Stern) und drehen sich in der Reihenfolge
// Platz 3 → 2 → 1; danach geht es von selbst zur nächsten Kategorie. Links die Liste der
// Kategorien mit den bisherigen Siegern. Am Ende (oder mit „Alles aufdecken“) die Übersicht.
// CSS 28-awards.css (.awr-*).
// =============================================================================
import { useEffect, useState } from 'react';
import Icon from '../../../components/Icon';
import PlayerAvatar, { hasFacePhoto } from '../../../components/PlayerAvatar';
import { AWARD_CAT_LABEL, AWARD_CATS, type AwardCat } from '../../../engine/seasonAwards';
import type { AwardEntry, AwardSeason } from '../../../game/seasonAwardsGame';
import type { Game } from '../../../game/state';
import type { Club, Player } from '../../../types';
import { AwardClub, awardKpis, AwardName, awardPerson } from './AwardParts';

export interface RevealCat { key: string; label: string; cat: AwardCat; list: AwardEntry[]; sub?: string }

/** Kategorien in Reihenfolge der Enthüllung (leere Mannschaftsteile entfallen). */
export function revealCats(s: AwardSeason): RevealCat[] {
  const out: RevealCat[] = AWARD_CATS.filter((c) => s.cats[c]?.length).map((c) => ({ key: c, label: AWARD_CAT_LABEL[c], cat: c, list: s.cats[c].slice(0, 3) }));
  if (s.best && s.cats[s.best][0]) out.push({ key: 'best', label: 'Spieler der Saison', cat: s.best, list: [s.cats[s.best][0]], sub: `Der Beste aller Mannschaftsteile (${AWARD_CAT_LABEL[s.best]})` });
  if (s.rookie) out.push({ key: 'rookie', label: 'Newcomer', cat: s.rookie.cat, list: [s.rookie], sub: 'Bester Spieler bis 21 Jahre' });
  return out;
}

function CardFace({ g, e, h }: { g: Game; e: AwardEntry; h: number }) {
  const p = awardPerson(g, e.p) ?? ({ id: e.p, fullName: e.n } as Player);
  const club = g.clubs[e.c] ?? (g.euroClubs?.[e.c] ? ({ colors: g.euroClubs[e.c].colors, shortName: g.euroClubs[e.c].shortName } as unknown as Club) : undefined);
  return <span className="awr-face"><PlayerAvatar key={p.id} player={p} club={club} size={hasFacePhoto(p) ? Math.round(h * 512 / 600) : h} /></span>;
}

function FlipCard({ g, s, rc, e, place, open, big, mine }: { g: Game; s: AwardSeason; rc: RevealCat; e: AwardEntry; place: number; open: boolean; big: boolean; mine: boolean }) {
  return (
    <div className={`awr-flip ${big ? 'big' : ''} ${open ? 'open' : ''}`}>
      <div className="awr-in">
        <div className={`awr-front ${mine ? 'mine' : ''}`}>
          <div className="awr-ph"><CardFace g={g} e={e} h={big ? 250 : 210} /></div>
          {rc.list.length > 1 && <div className="awr-pl">{place}</div>}
          <div className="awr-txt">
            <AwardName e={e} cls="awr-name" />
            <AwardClub g={g} e={e} season={s.season} size={20} />
            <div className="awr-kpis">{awardKpis(rc.cat, e).map((x) => <div key={x.k}><b>{x.v}</b><span>{x.k}</span></div>)}</div>
            {big && e.why && <p className="awr-why">{e.why}</p>}
          </div>
        </div>
        <div className="awr-back"><Icon name="star" size={64} /><span>{rc.list.length > 1 ? `Platz ${place}` : rc.label}</span></div>
      </div>
    </div>
  );
}

/** Zustand der Enthüllung: Kategorie c, aufgedeckte Karten r (von unten). */
export function useAwardsReveal(cats: RevealCat[], onDone: () => void) {
  const [c, setC] = useState(0);
  const [r, setR] = useState(0);
  const cur = cats[c];
  const n = cur?.list.length ?? 0;
  useEffect(() => {
    if (!cur) { onDone(); return; }
    const t = setTimeout(() => {
      if (r < n) setR(r + 1);
      else if (c < cats.length - 1) { setC(c + 1); setR(0); }
      else onDone();
    }, r === 0 ? 900 : r < n ? (r === n - 1 ? 1900 : 1300) : 3200);
    return () => clearTimeout(t);
  }, [c, r, n, cur, cats.length, onDone]);
  const next = () => {
    if (r < n) setR(n);
    else if (c < cats.length - 1) { setC(c + 1); setR(0); }
    else onDone();
  };
  return { c, r, next, last: c >= cats.length - 1 && r >= n };
}

export function AwardsReveal({ g, s, cats, c, r }: { g: Game; s: AwardSeason; cats: RevealCat[]; c: number; r: number }) {
  const mine = s.mine ?? g.managedClubId;
  const cur = cats[c];
  const n = cur.list.length;
  // Anzeige: 3 links, 1 in der Mitte (groß), 2 rechts; aufgedeckt wird 3 → 2 → 1.
  const slots = n === 3 ? [2, 0, 1] : n === 2 ? [1, 0] : [0];
  return (
    <div className="awr">
      <ol className="awr-side">
        {cats.map((x, i) => {
          const w = x.list[0];
          const done = i < c || (i === c && r >= x.list.length);
          return (
            <li key={x.key} className={`${i === c ? 'cur' : ''}`}>
              <span className="awr-side-l">{x.label}</span>
              <span className={`awr-side-w ${done && w.c === mine ? 'mine' : ''}`}>{done ? w.n : i === c ? 'läuft …' : ''}</span>
            </li>
          );
        })}
      </ol>
      <div className="awr-stage">
        <div className="awr-head">
          <div className="awr-k">Kategorie {c + 1} von {cats.length}</div>
          <div className="awr-t">{cur.label}</div>
          {cur.sub && <div className="awr-sub">{cur.sub}</div>}
        </div>
        <div className="awr-row" key={cur.key}>
          {slots.map((ix) => {
            const e = cur.list[ix];
            const place = ix + 1;
            const open = r >= n - ix; // Platz n zuerst
            return <FlipCard key={e.p} g={g} s={s} rc={cur} e={e} place={place} open={open} big={ix === 0} mine={e.c === mine} />;
          })}
        </div>
      </div>
    </div>
  );
}
