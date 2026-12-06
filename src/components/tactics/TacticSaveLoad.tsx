// =============================================================================
// Taktik-Seite, Kopf: „Taktik speichern“ und „Taktik laden“ (Wunsch Pascal).
// Gespeichert werden Anweisungen, Rollen und Einzelanweisungen (tactics/savedTactics.ts,
// höchstens zwölf am Spielstand) – nie die Formation: Die wird nur unter Aufstellung
// gewählt. Laden übernimmt Rollen und Einzelanweisungen deshalb nur bei gleicher
// Formation, sonst allein die Anweisungen der Mannschaft (Hinweis im Kopf).
// Unter „Laden“ stehen auch die eingebauten Vorlagen der Epoche. Beide Fenster haben
// eine feste Größe (`.tax-pop`), Listen scrollen innen.
// =============================================================================
import { useEffect, useRef, useState } from 'react';
import type { Tactics } from '../../types';
import type { Game } from '../../game/state';
import { getFormation } from '../../data/formations';
import Icon from '../Icon';
import { PRESETS, instrPatchOf, samePatch } from './instructions';
import { setTacticBase } from './tacticBase';
import { MAX_SAVED_TACTICS, applySaved, deleteTactic, sameFormation, saveTactic, savedTactics } from './savedTactics';

type Open = null | 'save' | 'load';

export function TacticSaveLoad({ g, t, year, set }: { g: Game; t: Tactics; year: number; set: (p: Partial<Tactics>) => void }) {
  const [open, setOpen] = useState<Open>(null);
  const [name, setName] = useState('');
  const [note, setNote] = useState<string | null>(null);
  const [, bump] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const saved = savedTactics(g);
  const presets = PRESETS.filter((p) => !p.from || year >= p.from);
  const cur = instrPatchOf(t, year);
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => { if (root.current && !root.current.contains(e.target as Node)) setOpen(null); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(null); };
    document.addEventListener('pointerdown', down);
    window.addEventListener('keydown', key);
    return () => { document.removeEventListener('pointerdown', down); window.removeEventListener('keydown', key); };
  }, [open]);
  const toggle = (o: Exclude<Open, null>) => setOpen((x) => (x === o ? null : o));
  const full = saved.length >= MAX_SAVED_TACTICS && !saved.some((s) => s.name.toLowerCase() === name.trim().toLowerCase());
  const save = () => {
    const s = saveTactic(g, t, year, name);
    if (!s) return;
    setName(''); setNote(`Gespeichert: ${s.name}`); setOpen(null);
  };
  const loadSaved = (id: string) => {
    const s = saved.find((x) => x.id === id);
    if (!s) return;
    const same = sameFormation(t, s);
    set(applySaved(t, s));
    setTacticBase(g, t, year, s.name); // geladene Taktik = neue Grundidee (Spielraum im Alltag)
    setNote(same ? `Geladen: ${s.name}` : `Geladen: ${s.name} – andere Formation, nur die Anweisungen der Mannschaft übernommen`);
    setOpen(null);
  };
  const loadPreset = (id: string) => {
    const p = presets.find((x) => x.id === id);
    if (!p) return;
    set({ ...p.patch });
    setTacticBase(g, t, year, p.name, p.id);
    setNote(`Geladen: Vorlage ${p.name}`);
    setOpen(null);
  };
  return (
    <div className="tax-sl" ref={root}>
      {note && <span className="tax-sl-note" role="status">{note}</span>}
      <button type="button" className={`b3 tax-sl-btn${open === 'save' ? ' on' : ''}`} data-act="tactic-save" aria-expanded={open === 'save'} aria-haspopup="dialog" onClick={() => toggle('save')}>
        <Icon name="save" size={20} /> Taktik speichern
      </button>
      <button type="button" className={`b3 tax-sl-btn${open === 'load' ? ' on' : ''}`} data-act="tactic-load" aria-expanded={open === 'load'} aria-haspopup="dialog" onClick={() => toggle('load')}>
        <Icon name="loadGame" size={20} /> Taktik laden
      </button>
      {open === 'save' && (
        <div className="tax-pop save" role="dialog" aria-label="Taktik speichern">
          <div className="tax-pop-h">Taktik speichern</div>
          <div className="tax-pop-new">
            <input autoFocus value={name} maxLength={28} placeholder={`Taktik ${saved.length + 1}`} aria-label="Name der Taktik" onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !full) save(); }} />
            <button type="button" className="b3 b3-primary" disabled={full} onClick={save}>Speichern</button>
          </div>
          <div className="tax-pop-hint">{full ? 'Höchstens zwölf Taktiken – lösche eine oder überschreibe sie mit ihrem Namen.'
            : 'Gespeichert werden Anweisungen, Rollen und Einzelanweisungen – nicht die Aufstellung. Gleicher Name überschreibt.'}</div>
          <div className="tax-pop-sec">Eigene Taktiken <span>{saved.length} von {MAX_SAVED_TACTICS}</span></div>
          <div className="tax-pop-list">
            {saved.length ? saved.map((s) => (
              <div key={s.id} className="tax-pop-item">
                <button type="button" className="tax-pop-pick" title="Namen übernehmen (überschreiben)" onClick={() => setName(s.name)}>
                  <b>{s.name}</b><span>{getFormation(s.formation).label}</span>
                </button>
                <button type="button" className="tax-pop-del" aria-label={`${s.name} löschen`} title="Löschen" onClick={() => { deleteTactic(g, s.id); bump((n) => n + 1); }}><Icon name="close" size={16} /></button>
              </div>
            )) : <div className="tax-pop-empty">Noch keine eigene Taktik gespeichert.</div>}
          </div>
        </div>
      )}
      {open === 'load' && (
        <div className="tax-pop load" role="dialog" aria-label="Taktik laden">
          <div className="tax-pop-h">Taktik laden</div>
          <div className="tax-pop-hint">Die Formation bleibt, wie sie ist – du wählst sie unter Aufstellung. Passt eine gespeicherte Taktik nicht zur Formation, gelten nur ihre Anweisungen für die Mannschaft.</div>
          <div className="tax-pop-list">
            <div className="tax-pop-sec">Eigene Taktiken</div>
            {saved.length ? saved.map((s) => {
              const same = sameFormation(t, s);
              return (
                <button key={s.id} type="button" className="tax-pop-pick" data-saved={s.id} onClick={() => loadSaved(s.id)}>
                  <b>{s.name}</b>
                  <span>{getFormation(s.formation).label}{same ? ' · mit Rollen und Einzelanweisungen' : ' · andere Formation: nur Anweisungen der Mannschaft'}</span>
                </button>
              );
            }) : <div className="tax-pop-empty">Noch keine eigene Taktik gespeichert.</div>}
            <div className="tax-pop-sec">Vorlagen</div>
            {presets.map((p) => (
              <button key={p.id} type="button" className={`tax-pop-pick${samePatch(p.patch, cur) ? ' cur' : ''}`} data-preset={p.id} onClick={() => loadPreset(p.id)}>
                <b>{p.name}</b><span>{p.text}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
