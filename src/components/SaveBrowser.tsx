import { useEffect, useState } from 'react';
import { useBusy } from '../ui/useBusy';
import { CalendarEngine } from '../engine/calendar';
import {
  BuiltinSave, SaveMeta, deleteSave, fetchBuiltinSavesStatus, importBuiltinSave, isBuiltinSlot, listSaves, nextFreeSlot,
} from '../engine/save';

// =============================================================================
// SPIELSTÄNDE – ein gemeinsames Fenster für alle Stellen, an denen man lädt oder
// speichert (Wunsch Pascal 12/2026: überall dieselbe Anzeige): Startbildschirm ›
// Spiel laden (screens/LoadGameScreen.tsx) und im Spiel › Zahnrad › Laden/Speichern
// (views/modals/SaveLoadModal.tsx). Look „Akte“: Papier mit dunkelblauem Kopf wie die
// Boxen, Titel Sofia Sans, Text Archivo, Knöpfe aus dem Knopf-System. Feste Größe,
// Liste scrollt intern; Rückfragen (Löschen/Überschreiben) stehen in der Zeile.
// CSS: styles/28-saves.css.
// =============================================================================

type Ask = { slot: string; kind: 'del' | 'over' } | null;

const savedAtLabel = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};
const genDay = (b: BuiltinSave) => b.generated ?? /\d{4}-\d{2}-\d{2}/.exec(b.note ?? '')?.[0];
const isoDay = (iso?: string) => (iso && /^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso.split('-').reverse().join('.') : '');

export function SaveBrowser({ mode, currentSlot = null, onClose, onLoad, onSave, closeLabel = 'Schließen' }: {
  mode: 'load' | 'save';
  currentSlot?: string | null;
  onClose: () => void;
  /** Darf ein Promise liefern: dann bleibt der Knopf gesperrt, bis das Spiel geladen ist. */
  onLoad: (slot: string) => unknown;
  onSave?: (slot: string, name: string) => void;
  closeLabel?: string;
}) {
  const [saves, setSaves] = useState<SaveMeta[]>(() => listSaves());
  const current = saves.find((s) => s.slot === currentSlot);
  const [name, setName] = useState<string>(current && !isBuiltinSlot(current.slot) ? current.name ?? '' : '');
  const [ask, setAsk] = useState<Ask>(null);
  const [templates, setTemplates] = useState<BuiltinSave[]>([]);
  // Warum keine Test-Vorlagen da sind (statt stiller Leere, 12/2026: online fehlten sie unbemerkt).
  const [tplMissing, setTplMissing] = useState<'desktop' | 'unreachable' | null>(null);
  const [busy, run] = useBusy();
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    if (mode !== 'load') return;
    let on = true;
    fetchBuiltinSavesStatus().then((r) => { if (on) { setTemplates(r.list); setTplMissing(r.missing); } });
    return () => { on = false; };
  }, [mode]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key !== 'Escape' || busy) return; if (ask) setAsk(null); else onClose(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [ask, busy, onClose]);

  // Eigene Stände: Vorlagen-Kopien stehen unten als Vorlage, nicht als eigener Stand –
  // außer der gerade gespielte (der lässt sich so weiter speichern).
  const own = saves.filter((s) => !isBuiltinSlot(s.slot) || s.slot === currentSlot);
  const del = (slot: string) => { deleteSave(slot); setSaves(listSaves()); setAsk(null); };
  const load = (slot: string) => run(slot, () => onLoad(slot));
  const loadTemplate = (b: BuiltinSave) => run(b.file, async () => {
    setErr(null);
    try { await onLoad(await importBuiltinSave(b)); } catch (e) { setErr(e instanceof Error ? e.message : 'Laden fehlgeschlagen'); }
  });
  /** Laden-Knopf: bleibt mit Ladekreis gesperrt, bis das Spiel wirklich geladen ist. */
  const loadBtn = (key: string, onClick: () => void) => (
    <button className={`b3 b3-primary svb-btn${busy === key ? ' is-loading' : ''}`} disabled={busy !== null} aria-busy={busy === key} onClick={onClick}>
      {busy === key ? <><span className="svb-spin" aria-hidden />Lädt …</> : 'Laden'}
    </button>
  );

  return (
    <div className="svb" role="dialog" aria-label={mode === 'save' ? 'Spiel speichern' : 'Spiel laden'} onClick={(e) => e.stopPropagation()}>
      <header className="svb-head">
        <h2 className="svb-title">{mode === 'save' ? 'Spiel speichern' : 'Spiel laden'}</h2>
        <span className="svb-count">{own.length === 1 ? '1 Spielstand' : `${own.length} Spielstände`}</span>
        <button className="b3 svb-close" disabled={busy !== null} onClick={onClose}>{closeLabel}</button>
      </header>
      <div className="svb-body sb-out">
        {mode === 'save' && (
          <section className="svb-new">
            <div className="svb-sec">Neuer Spielstand</div>
            <div className="svb-new-row">
              <input className="svb-input" placeholder="Name des Spielstands (optional)" maxLength={60}
                value={name} onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && onSave) onSave(nextFreeSlot(), name); }} />
              <button className="b3 b3-primary svb-btn-wide" onClick={() => onSave?.(nextFreeSlot(), name)}>Neu speichern</button>
            </div>
          </section>
        )}

        <div className="svb-sec">Eigene Spielstände</div>
        {own.length === 0 ? (
          <div className="svb-empty">Noch keine eigenen Spielstände.</div>
        ) : (
          <div className="svb-list">
            {own.map((s) => {
              const label = s.name || s.clubName;
              const asking = ask?.slot === s.slot ? ask.kind : null;
              return (
                <div key={s.slot} className={`svb-row${s.slot === currentSlot ? ' cur' : ''}`}>
                  <div className="svb-main">
                    <div className="svb-name">{label}{s.slot === currentSlot && <span className="svb-tag">Aktuell</span>}{s.ironman && <span className="svb-tag" title="Ironman: ein Spielstand, kein Neuladen">Ironman</span>}</div>
                    <div className="svb-meta">
                      {label !== s.clubName && <>{s.clubName} · </>}Saison {s.season}{s.managerName ? <> · Manager {s.managerName}</> : null}
                    </div>
                  </div>
                  <div className="svb-when">
                    <div className="svb-date">{CalendarEngine.formatDate(s.gameDate)}</div>
                    <div className="svb-saved">gespeichert {savedAtLabel(s.savedAt)}</div>
                  </div>
                  <div className="svb-act">
                    {asking ? (
                      <>
                        <span className="svb-ask">{asking === 'del' ? 'Wirklich löschen?' : 'Überschreiben?'}</span>
                        <button className={`b3 ${asking === 'del' ? 'b3-danger' : 'b3-primary'}`}
                          onClick={() => (asking === 'del' ? del(s.slot) : onSave?.(s.slot, name || s.name))}>Ja</button>
                        <button className="b3" onClick={() => setAsk(null)}>Nein</button>
                      </>
                    ) : (
                      <>
                        {mode === 'save'
                          // Ironman-Stände (game/ironman.ts) schreibt nur ihr eigenes Spiel.
                          ? <button className="b3 b3-primary svb-btn" disabled={!!s.ironman && s.slot !== currentSlot}
                            onClick={() => setAsk({ slot: s.slot, kind: 'over' })}>Überschreiben</button>
                          : loadBtn(s.slot, () => void load(s.slot))}
                        <button className="b3 svb-btn" disabled={busy !== null || (s.slot === currentSlot && mode === 'save')}
                          onClick={() => setAsk({ slot: s.slot, kind: 'del' })}>Löschen</button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {mode === 'load' && tplMissing && (
          <>
            <div className="svb-sec svb-sec-gap">Test-Vorlagen</div>
            <div className="svb-empty">{tplMissing === 'desktop'
              ? 'Die Desktop-Fassung enthält keine Test-Vorlagen.'
              : 'Test-Vorlagen sind gerade nicht erreichbar (offline?).'}</div>
          </>
        )}
        {mode === 'load' && templates.length > 0 && (
          <>
            <div className="svb-sec svb-sec-gap">Test-Vorlagen <span className="svb-sec-note">nur zum Testen · Laden beginnt jedes Mal frisch</span></div>
            <div className="svb-list">
              {templates.map((b) => (
                <div key={b.file} className="svb-row">
                  <div className="svb-main">
                    <div className="svb-name">{b.name}</div>
                    <div className="svb-meta">{b.clubName} · Saison {b.season}</div>
                  </div>
                  <div className="svb-when">
                    <div className="svb-date">{CalendarEngine.formatDate(b.gameDate)}</div>
                    <div className="svb-saved">{isoDay(genDay(b)) ? `erzeugt ${isoDay(genDay(b))}` : b.note ?? ''}</div>
                  </div>
                  <div className="svb-act">
                    {loadBtn(b.file, () => void loadTemplate(b))}
                    <span className="svb-btn svb-btn-ph" aria-hidden />
                  </div>
                </div>
              ))}
            </div>
            {err && <div className="svb-err">{err}</div>}
          </>
        )}
      </div>
    </div>
  );
}
