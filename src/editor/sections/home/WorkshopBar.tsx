import { useEffect, useState } from 'react';
import type { Dataset } from '../../../data/dataset/schema';
import { steamApi, steamOffText, steamStatus, type SteamStatus } from '../../../engine/steamBridge';
import {
  openWorkshopItem, publishDataset, pullSummary, pullWorkshop, VISIBILITY_OPTIONS, workshopItemOf, workshopSourceOf, type WorkshopVisibility,
} from '../../../data/dataset/workshop';
import Seg from '../../../ui/Seg';
import { workshopPreview } from './workshopPreview';

// -----------------------------------------------------------------------------
// Editor › Datensätze: Leiste „Steam-Workshop“ (nur Desktop-Fassung). Ohne
// Steam (keine App-ID, Steam aus) bleibt sie sichtbar, aber gesperrt, mit Grund.
// Veröffentlichen nimmt den gespeicherten Stand der Arbeitskopie; ungespeichert
// wird erst gespeichert. Logik in data/dataset/workshop.ts.
// -----------------------------------------------------------------------------
type Msg = { kind: 'ok' | 'err' | 'info'; text: string };

export function WorkshopBar({ ds, dirty, onSave, onMsg, onPulled }: {
  ds: Dataset; dirty: boolean; onSave: () => Promise<boolean>; onMsg: (m: Msg) => void; onPulled: () => void;
}) {
  const [st, setSt] = useState<SteamStatus | null>(null);
  const [dlg, setDlg] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => { let on = true; void steamStatus().then((s) => { if (on) setSt(s); }); return () => { on = false; }; }, []);
  if (!steamApi()) return null; // Browser-Fassung: kein Workshop

  const ok = st?.available === true;
  const item = workshopItemOf(ds.meta.id);
  const source = workshopSourceOf(ds.meta.id);
  const pull = async () => {
    setBusy(true);
    try { const r = await pullWorkshop(); onMsg({ kind: r.errors.length ? 'err' : 'ok', text: pullSummary(r) }); onPulled(); }
    finally { setBusy(false); }
  };
  return (
    <div className="ed-guide ed-ws" data-ws={ok ? 'on' : 'off'}>
      <span>
        <b>Steam-Workshop:</b>{' '}
        {st == null ? 'Steam wird geprüft …'
          : ok ? (item ? `„${ds.meta.name}“ ist im Workshop (Nr. ${item}). Erneut veröffentlichen aktualisiert ihn.`
            : source ? `„${ds.meta.name}“ stammt aus dem Workshop (Nr. ${source}).`
              : 'Datensätze teilen und abonnierte Datensätze anderer in die Bibliothek holen.')
            : steamOffText(st)}
      </span>
      <span className="ed-guide-links">
        <button className="ed-btn" data-act="ws-publish" disabled={!ok || busy || !!source} onClick={() => setDlg(true)}>
          {item ? 'Im Workshop aktualisieren …' : 'Im Workshop veröffentlichen …'}
        </button>
        {item && <button className="ed-btn" data-act="ws-open" disabled={!ok} onClick={() => openWorkshopItem(item)}>Workshop-Seite</button>}
        <button className="ed-btn" data-act="ws-pull" disabled={!ok || busy} onClick={() => void pull()}>Abonnierte holen</button>
      </span>
      {dlg && <PublishDialog ds={ds} dirty={dirty} update={!!item} onSave={onSave} onMsg={onMsg} close={() => setDlg(false)} />}
    </div>
  );
}

function PublishDialog({ ds, dirty, update, onSave, onMsg, close }: {
  ds: Dataset; dirty: boolean; update: boolean; onSave: () => Promise<boolean>; onMsg: (m: Msg) => void; close: () => void;
}) {
  const [title, setTitle] = useState(ds.meta.name);
  const [desc, setDesc] = useState(ds.meta.description ?? '');
  const [note, setNote] = useState('');
  const [vis, setVis] = useState<WorkshopVisibility>(0);
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true);
    try {
      if (dirty && !(await onSave())) return;
      const preview = await workshopPreview(title || ds.meta.name, ds.meta.author);
      const r = await publishDataset(ds, { title, description: desc, changeNote: note, visibility: vis, preview });
      close();
      onMsg({ kind: 'ok', text: `${r.updated ? 'Im Workshop aktualisiert' : 'Im Workshop veröffentlicht'} (Nr. ${r.itemId}).${r.needsAgreement ? ' Steam verlangt noch deine Zustimmung zur Workshop-Vereinbarung – die Seite ist geöffnet.' : ''}` });
      if (r.needsAgreement) openWorkshopItem(r.itemId);
    } catch (e) {
      onMsg({ kind: 'err', text: `Veröffentlichen fehlgeschlagen: ${(e as Error).message}` });
    } finally { setBusy(false); }
  };
  return (
    <div className="ed-dlg-back" onMouseDown={(e) => { if (e.target === e.currentTarget && !busy) close(); }}>
      <div className="ed-dlg ed-ws-dlg" role="dialog" aria-label="Im Workshop veröffentlichen">
        <div className="ed-dlg-title">{update ? 'Im Workshop aktualisieren' : 'Im Workshop veröffentlichen'}</div>
        <div className="ed-dlg-body">
          <label className="ed-field"><span className="ed-label">Titel</span>
            <input className="ed-in" data-ws="title" value={title} maxLength={128} onChange={(e) => setTitle(e.target.value)} /></label>
          <label className="ed-field"><span className="ed-label">Beschreibung</span>
            <textarea className="ed-in ed-ws-desc" data-ws="desc" value={desc} maxLength={7900} onChange={(e) => setDesc(e.target.value)} /></label>
          <label className="ed-field"><span className="ed-label">{update ? 'Was ist neu?' : 'Hinweis zur Fassung (optional)'}</span>
            <input className="ed-in" data-ws="note" value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} /></label>
          <div className="ed-field"><span className="ed-label">Sichtbarkeit</span>
            <Seg<WorkshopVisibility> value={vis} options={VISIBILITY_OPTIONS} onChange={setVis} size="s" aria-label="Sichtbarkeit" /></div>
          <span className="ed-hint">{dirty ? 'Ungespeicherte Änderungen werden vorher gespeichert. ' : ''}Hochgeladen wird die Datei wie bei „Exportieren“ (englisch, mit allen Bildern).</span>
        </div>
        <div className="ed-dlg-foot">
          <button className="ed-btn on" data-act="ws-go" disabled={busy || !title.trim()} aria-busy={busy} onClick={() => void go()}>{busy ? 'Lädt hoch …' : update ? 'Aktualisieren' : 'Veröffentlichen'}</button>
          <button className="ed-btn" data-act="dlg-cancel" disabled={busy} onClick={close}>Abbrechen</button>
        </div>
      </div>
    </div>
  );
}
