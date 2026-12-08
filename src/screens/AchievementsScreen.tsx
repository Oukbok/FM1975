import { useEffect, useState } from 'react';
import Icon from '../components/Icon';
import type { Game } from '../game/state';
import { ACH_GROUPS, ACHIEVEMENTS, type AchGroup } from '../game/achievements/list';
import { achievementProgress, achievementRecords } from '../ui/achievements';
import { steamOffText, steamStatus, type SteamStatus } from '../engine/steamBridge';
import { fmtDateShort } from '../ui/format';

// -----------------------------------------------------------------------------
// ERFOLGE (Startbildschirm › Erfolge, im Spiel Menü › Erfolge) – Papierfenster
// fester Größe wie die Einstellungen (CSS 31-settings.css + 31-achievements.css).
// Links Stand und Gruppen, rechts die Liste. Verdeckte Erfolge zeigen ihre
// Beschreibung erst nach dem Freischalten (wie bei Steam).
// -----------------------------------------------------------------------------
export function AchievementsScreen({ g, onBack }: { g?: Game | null; onBack: () => void }) {
  const [grp, setGrp] = useState<AchGroup | 'all'>('all');
  const [steam, setSteam] = useState<SteamStatus | null>(null);
  const rec = achievementRecords();
  const prog = achievementProgress(g ?? null);
  const have = ACHIEVEMENTS.filter((a) => rec[a.api]).length;
  const list = ACHIEVEMENTS.filter((a) => grp === 'all' || a.group === grp);

  useEffect(() => { let on = true; void steamStatus().then((s) => { if (on) setSteam(s); }); return () => { on = false; }; }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onBack(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onBack]);

  const tabs: { key: AchGroup | 'all'; label: string }[] = [{ key: 'all', label: 'Alle' }, ...ACH_GROUPS];
  return (
    <div className="stw ach" role="dialog" aria-label="Erfolge" onClick={(e) => e.stopPropagation()}>
      <header className="stw-head">
        <h2 className="stw-title">Erfolge</h2>
        <button type="button" className="stw-close" onClick={onBack} aria-label="Schließen" title="Esc"><Icon name="close" size={22} /></button>
      </header>
      <div className="stw-body">
        <nav className="stw-tabs ach-side" role="tablist">
          <div className="ach-sum">
            <span className="ach-sum-n">{have}<small> / {ACHIEVEMENTS.length}</small></span>
            <span className="ach-sum-l">freigeschaltet</span>
            <span className="ach-bar" aria-hidden="true"><i style={{ width: `${(have / ACHIEVEMENTS.length) * 100}%` }} /></span>
          </div>
          {tabs.map((t) => {
            const n = ACHIEVEMENTS.filter((a) => (t.key === 'all' || a.group === t.key)).length;
            const h = ACHIEVEMENTS.filter((a) => (t.key === 'all' || a.group === t.key) && rec[a.api]).length;
            return (
              <button key={t.key} type="button" role="tab" aria-selected={grp === t.key} data-grp={t.key}
                className={`stw-tab ach-tab${grp === t.key ? ' on' : ''}`} onClick={() => setGrp(t.key)}>
                <span>{t.label}</span><span className="ach-tab-n">{h}/{n}</span>
              </button>
            );
          })}
          <div className="ach-steam" data-steam={steam?.available ? 'on' : 'off'}>
            {steam == null ? '' : steam.available
              ? `Steam verbunden${steam.user ? ` (${steam.user})` : ''}: Erfolge werden dort mit freigeschaltet.`
              : `${steamOffText(steam)} Erfolge werden hier gespeichert und später bei Steam nachgetragen.`}
          </div>
        </nav>
        <div className="stw-page sb-out ach-page" key={grp}>
          <div className="stw-list">
            {list.map((a) => {
              const r = rec[a.api];
              const p = a.goal != null ? prog[a.api] : undefined;
              const secret = a.hidden && !r;
              return (
                <div key={a.api} className={`stw-row ach-row${r ? ' got' : ''}`} data-ach={a.api}>
                  <span className="ach-ico" aria-hidden="true"><Icon name={r ? 'trophy' : 'lockClosed'} size={30} /></span>
                  <div className="stw-txt">
                    <div className="stw-t">{a.name}</div>
                    <div className="stw-n">{secret ? 'Verdeckter Erfolg: Die Beschreibung erscheint, sobald du ihn erreichst.' : a.desc}</div>
                  </div>
                  <div className="ach-state">
                    {r ? (
                      <>
                        <span className="ach-date">{fmtDateShort(r.at.slice(0, 10)).dmy}</span>
                        {r.club && <span className="ach-club">{r.club}{r.game ? ` · ${r.game.slice(0, 4)}` : ''}</span>}
                      </>
                    ) : p != null && a.goal ? (
                      <>
                        <span className="ach-date">{Math.min(p, a.goal)} / {a.goal}</span>
                        <span className="ach-bar" aria-hidden="true"><i style={{ width: `${Math.min(1, p / a.goal) * 100}%` }} /></span>
                      </>
                    ) : <span className="ach-club">Noch offen</span>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
