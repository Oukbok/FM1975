import { useEffect, useState } from 'react';
import Icon from '../components/Icon';
import type { Game } from '../game/state';
import type { AchievementDef } from '../game/achievements/list';
import { noteAchievements, onAchievement } from '../ui/achievements';

// -----------------------------------------------------------------------------
// Erfolge im Spiel: prüft nach jedem Spieltag/Saisonwechsel (ui/achievements.ts)
// und zeigt neu freigeschaltete Erfolge einzeln unten rechts (je 5 s, Klick
// öffnet die Liste). Test-Vorlagen (`vorlage-*`) schalten nichts frei.
// -----------------------------------------------------------------------------
export function AchievementToast({ g, slot, onOpen }: { g: Game; slot: string | null; onOpen: () => void }) {
  const [queue, setQueue] = useState<AchievementDef[]>([]);
  const day = g.calendar.currentDate;

  useEffect(() => onAchievement((a) => setQueue((q) => [...q, ...a])), []);
  useEffect(() => {
    if (slot?.startsWith('vorlage-')) return;
    const t = window.setTimeout(() => noteAchievements(g), 400); // nach dem Zeichnen, stört den Zeitlauf nicht
    return () => window.clearTimeout(t);
  }, [g, day, g.season, slot]);
  useEffect(() => {
    if (!queue.length) return;
    const t = window.setTimeout(() => setQueue((q) => q.slice(1)), 5000);
    return () => window.clearTimeout(t);
  }, [queue]);

  const a = queue[0];
  if (!a) return null;
  return (
    <div className="ach-toast" role="status" data-ach-toast={a.api} onClick={() => { setQueue([]); onOpen(); }}>
      <span className="ach-ico" aria-hidden="true"><Icon name="trophy" size={34} /></span>
      <span>
        <span className="ach-toast-l">Erfolg freigeschaltet</span>
        <div className="ach-toast-t">{a.name}</div>
      </span>
    </div>
  );
}
