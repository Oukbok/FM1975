// Sperre als Kartensymbol statt Wort (Wunsch Pascal): Rote Karte = Platzverweis,
// Gelbe und Rote leicht schräg übereinander = Gelbsperre bzw. Gelb-Rot.
// Die Ursache steht in `Player.suspensionCause` (fehlt bei älteren Spielständen → Rot).
// Farben `--card-yellow`/`--card-red` in 00-base.css, CSS `.susp` in 28-status2.css.
import type { Player } from '../../types';

export default function SuspensionCard({ p, size = 20, count }: { p: Pick<Player, 'suspensionMatches' | 'suspensionCause'>; size?: number; /** Zahl der Spiele daneben zeigen. */ count?: boolean }) {
  if (p.suspensionMatches <= 0) return null;
  const yellow = p.suspensionCause === 'yellow';
  const n = p.suspensionMatches;
  const text = `${yellow ? 'Gelbsperre' : 'Rotsperre'}: noch ${n} ${n === 1 ? 'Spiel' : 'Spiele'} gesperrt`;
  return (
    <span className="susp" title={text} aria-label={text} role="img">
      <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
        {/* Formen aus dem neuen Symbolsatz (12/2026), Farben bleiben Gelb/Rot */}
        {yellow ? (
          <>
            <rect className="susp-y" x="4" y="3" width="12" height="18" rx="1.5" transform="rotate(-12 10 12)" />
            <rect className="susp-r" x="10" y="3" width="12" height="18" rx="1.5" transform="rotate(8 16 12)" />
          </>
        ) : <rect className="susp-r" x="5" y="1.5" width="14" height="21" rx="1.5" />}
      </svg>
      {count && <b>{n}</b>}
    </span>
  );
}
