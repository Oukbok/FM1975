// =============================================================================
// Wetter-Symbol: Vorschau „Nächstes Spiel“, Kopfzeile des Textmodus, Spielbericht.
// Wetterarten wie engine/match/sim.ts (sonnig, bewoelkt, regen, schnee, hitze, wind, nebel).
// Symbole aus dem neuen Satz (12/2026, iconPaths.ts `wx*`), Größe über CSS .pm-wx (28-prematch.css) oder fest über `size`.
// =============================================================================
import Icon, { type IconName } from './Icon';

const WX: Record<string, IconName> = {
  sonnig: 'wxSunny', bewoelkt: 'wxCloudy', regen: 'wxRain', schnee: 'wxSnow', hitze: 'wxHeat', wind: 'wxWind', nebel: 'wxFog',
};

export function WeatherGlyph({ w, size }: { w: string; size?: number }) {
  return <Icon name={WX[w] ?? 'wxCloudy'} className={size ? 'pm-wx-fix' : 'pm-wx'} size={size ?? 64} />;
}
