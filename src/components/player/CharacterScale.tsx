// Kleine 5-Stufen-Skala aus Quadraten für einen Charakterwert (game/characterView.ts):
// genau = Stufen 1…level gefüllt; grob = untere Stufe gefüllt, obere schraffiert;
// unbekannt = gestrichelte, leere Quadrate. Farbe nach Stufe: rot niedrig, gelb mittel,
// grün hoch (Tokens --st-1…5). Wiederverwendbar, z. B. Spielerinfo im Transfermarkt.
import type { CharacterEntry } from '../../game/characterView';

export function CharacterScale({ e }: { e: Pick<CharacterEntry, 'level' | 'levelHi' | 'word'> }) {
  const lv = e.level, hi = e.levelHi ?? lv;
  const tone = hi ?? 0; // Farbe der Skala (bei grob: die obere Stufe, Mitte der Spanne liegt darunter)
  return (
    <span className={`chs${lv == null ? ' unknown' : ''}${e.levelHi ? ' rough' : ''}`} data-tone={tone || undefined} aria-label={e.word} role="img">
      {[1, 2, 3, 4, 5].map((i) => (
        <i key={i} className={lv != null && i <= lv ? 'on' : hi != null && i <= hi ? 'maybe' : undefined} />
      ))}
    </span>
  );
}
