// Kalender › Miniatur der Trophäe (Wunsch Pascal 12/2026): in den Spielkacheln die Trophäe des
// Wettbewerbs (Meisterschale, Pokal, Europapokale …), bei Ehrungen der Kristallstern. Foto aus
// data/trophyImages.ts, Rückfall die Zeichnung (TrophyImage bzw. CrystalStarArt).
import { useState } from 'react';
import { CrystalStarArt } from '../../../components/awards/CrystalStarTrophy';
import { PLAYER_OF_THE_YEAR_PHOTO } from '../../../data/trophyImages';
import { TROPHY_LABEL } from '../../../game/trophyCabinet';
import type { StripEvent } from '../../../shell/CalendarStrip';
import { TrophyImage } from '../../club/trophies/TrophyImage';

export function TrophyMini({ trophy, className = 'calx-tro' }: { trophy: NonNullable<StripEvent['trophy']>; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (trophy === 'kristallstern') {
    return (
      <span className={className} title="Kristallstern">
        {failed ? <CrystalStarArt size={40} className="" /> : <img src={PLAYER_OF_THE_YEAR_PHOTO} alt="" onError={() => setFailed(true)} />}
      </span>
    );
  }
  return <span className={className} title={TROPHY_LABEL[trophy]}><TrophyImage shape={trophy} /></span>;
}
