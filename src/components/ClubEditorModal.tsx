// =============================================================================
// ClubEditorModal — Editor für kosmetische Vereinseigenschaften (SPIELWEIT)
// =============================================================================
// Ermöglicht dem Spieler, SEINEN gemanagten Verein kosmetisch anzupassen:
//   1) Wappen hochladen (PNG/JPG/SVG → Canvas-Downscale ≤256px → base64-DataURL)
//      inkl. „Wappen zurücksetzen" (zurück zum generierten Standard).
//   2) Reiter Heimtrikot/Auswärtstrikot: Trikot-Studio (components/kit/KitDesigner.tsx – Vorlagen,
//      Schnitt, Muster, Farben, Schalter, Regler, Live-Vorschau mit Wappen) oder eigenes Bild (≤512px),
//      „Zurücksetzen“ = automatisch erzeugtes Trikot (data/kits.ts defaultKit).
// PERSISTENZ: Die Anpassungen werden SPIELWEIT und save-unabhängig im
// Override-Store (IndexedDB, keyed by club.id) abgelegt — sie gelten damit
// über alle Speicherstände hinweg, auch für neue Spiele, und überleben Reload.
// Zusätzlich wird das laufende Save-Objekt via onSaved() synchron gehalten
// (abwärtskompatibel). KEINE Spielwerte editierbar — rein kosmetisch.
// =============================================================================
import { useEffect, useMemo, useRef, useState } from 'react';
import { Club, Kit } from '../types';
import ClubCrest, { crestSvgDataUrl } from './ClubCrest';
import KitImage from './kit/KitImage';
import KitDesigner from './kit/KitDesigner';
import { defaultKit, kitEquals, resolveKit } from '../data/kits';
import { resolveCrestImage } from '../data/clubOverrides';
import Seg from '../ui/Seg';
import { getClubOverrideForClub, setClubOverride, KitOverride } from '../data/clubOverrides';
import Select from '../ui/Select';

/** Maximale Kantenlänge des gespeicherten Wappens (localStorage schonen). */
const MAX_CREST_PX = 256;
/** Maximale Kantenlänge eines hochgeladenen Trikotbildes. */
const MAX_KIT_PX = 512;
/** Sentinel-ID für die Editor-Vorschau (umgeht den Override-Store-Lookup). */
const PREVIEW_ID = '__ce_preview__';

/** Bild-DataURL via Canvas auf max. `maxPx` herunterskalieren (PNG). */
function downscaleToDataURL(src: string, maxPx: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const w = img.naturalWidth || img.width;
      const h = img.naturalHeight || img.height;
      if (!w || !h) { resolve(src); return; }
      const scale = Math.min(1, maxPx / Math.max(w, h));
      const cw = Math.max(1, Math.round(w * scale));
      const ch = Math.max(1, Math.round(h * scale));
      const canvas = document.createElement('canvas');
      canvas.width = cw;
      canvas.height = ch;
      const ctx = canvas.getContext('2d');
      if (!ctx) { resolve(src); return; }
      ctx.clearRect(0, 0, cw, ch);
      ctx.drawImage(img, 0, 0, cw, ch);
      try {
        resolve(canvas.toDataURL('image/png'));
      } catch {
        resolve(src);
      }
    };
    img.onerror = () => reject(new Error('Bild konnte nicht geladen werden.'));
    img.src = src;
  });
}

/** Datei einlesen + auf `maxPx` herunterskalieren → DataURL. */
function fileToScaledDataURL(file: File, maxPx: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        resolve(await downscaleToDataURL(String(reader.result), maxPx));
      } catch (e) {
        reject(e);
      }
    };
    reader.onerror = () => reject(new Error('Datei konnte nicht gelesen werden.'));
    reader.readAsDataURL(file);
  });
}

/** Bearbeitungszustand eines Trikots: Design (Trikot-Studio) und optional ein eigenes Bild (Vorrang). */
interface KitState {
  design: Kit;
  image?: string;
}

/** Anfangszustand eines Trikots aus dem Override-Store / Save / Standard ableiten. */
function initKitState(club: Club, which: 'home' | 'away'): KitState {
  const ov = getClubOverrideForClub(club)?.[which];
  const design = resolveKit(ov?.design ?? club.kits?.[which] ?? defaultKit(club, which));
  return { design, image: ov?.image };
}

/** Reiter „Heimtrikot“/„Auswärtstrikot“: Trikot-Studio + eigenes Bild. */
function KitTab({ club, which, state, crest, onChange }: {
  club: Club;
  which: 'home' | 'away';
  state: KitState;
  crest: string | null;
  onChange: (s: KitState) => void;
}) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const upload = (file: File | null) => {
    if (!file) return;
    setErr(null);
    setBusy(true);
    fileToScaledDataURL(file, MAX_KIT_PX)
      .then((dataUrl) => onChange({ ...state, image: dataUrl }))
      .catch(() => setErr('Bild konnte nicht verarbeitet werden. Bitte PNG, JPG oder SVG wählen.'))
      .finally(() => { setBusy(false); if (fileRef.current) fileRef.current.value = ''; });
  };
  return (
    <KitDesigner
      value={state.design}
      image={state.image}
      crest={crest}
      reset={defaultKit(club, which)}
      clubColors={club.colors}
      onChange={(design) => onChange({ design, image: undefined })}
      extra={(
        <div className="kt-own">
          <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/svg+xml" style={{ display: 'none' }}
            onChange={(e) => upload(e.target.files?.[0] ?? null)} />
          <div className="kt-own-row">
            <button type="button" className="b3 b3-s" onClick={() => fileRef.current?.click()} disabled={busy}>
              {busy ? 'Lädt …' : state.image ? 'Bild ersetzen' : 'Eigenes Bild'}
            </button>
            {state.image && <button type="button" className="b3 b3-s" onClick={() => onChange({ ...state, image: undefined })}>Bild entfernen</button>}
          </div>
          <p className="kt-note">{state.image
            ? 'Eigenes Bild hat Vorrang. Eine Änderung am Design ersetzt es wieder.'
            : `PNG, JPG oder SVG statt des Designs (max. ${MAX_KIT_PX} px).`}</p>
          {err && <p className="ce-err">{err}</p>}
        </div>
      )}
    />
  );
}

type EditorTab = 'crest' | 'home' | 'away';

export default function ClubEditorModal({
  club,
  clubs,
  onClose,
  onSaved,
}: {
  /** Standardmäßig vorgewählter Verein (i.d.R. der gemanagte Verein). */
  club: Club;
  /** Alle im Spiel verfügbaren Vereine (für die Auswahlliste). */
  clubs: Club[];
  onClose: () => void;
  /** Wird nach dem Speichern aufgerufen, damit die Oberfläche aktualisiert und
   *  das laufende Save-Objekt synchron gehalten wird (abwärtskompatibel).
   *  `clubId` ist der bearbeitete Verein — das Save-Objekt darf nur für den
   *  gemanagten Verein gepatcht werden. */
  onSaved?: (clubId: string, patch: { customCrest?: string; kits: { home: Kit; away: Kit } }) => void;
}) {
  // Alphabetisch sortierte Auswahlliste aller Vereine.
  const sortedClubs = useMemo(
    () => [...clubs].sort((a, b) => a.name.localeCompare(b.name, 'de')),
    [clubs],
  );
  // Aktuell im Editor bearbeiteter Verein (Default: übergebener Verein).
  const [selectedId, setSelectedId] = useState<string>(club.id);
  const activeClub: Club = clubs.find((c) => c.id === selectedId) ?? club;

  const [crest, setCrest] = useState<string | undefined>(getClubOverrideForClub(club)?.crest ?? club.customCrest);
  const [home, setHome] = useState<KitState>(() => initKitState(club, 'home'));
  const [away, setAway] = useState<KitState>(() => initKitState(club, 'away'));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const savedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (savedTimer.current) clearTimeout(savedTimer.current); }, []);
  const fileRef = useRef<HTMLInputElement | null>(null);

  // Beim Wechsel des gewählten Vereins die Editor-Felder neu aus dessen
  // gespeichertem Override bzw. Standard laden (keine Vermischung der Teams).
  const firstRef = useRef(true);
  useEffect(() => {
    if (firstRef.current) { firstRef.current = false; return; } // Initialzustand steht schon
    const c = clubs.find((x) => x.id === selectedId) ?? club;
    setCrest(getClubOverrideForClub(c)?.crest ?? c.customCrest);
    setHome(initKitState(c, 'home'));
    setAway(initKitState(c, 'away'));
    setErr(null);
    setSaved(false);
    if (fileRef.current) fileRef.current.value = '';
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleCrestFile = (file: File | null) => {
    if (!file) return;
    setErr(null);
    setBusy(true);
    fileToScaledDataURL(file, MAX_CREST_PX)
      .then((dataUrl) => setCrest(dataUrl))
      .catch(() => setErr('Bild konnte nicht verarbeitet werden. Bitte PNG, JPG oder SVG wählen.'))
      .finally(() => { setBusy(false); if (fileRef.current) fileRef.current.value = ''; });
  };

  // Vorschau-Verein mit Sentinel-ID: umgeht den Override-Store-Lookup, sodass
  // die Wappen-Vorschau exakt den aktuell bearbeiteten Zustand zeigt.
  const previewClub: Club = { ...activeClub, id: PREVIEW_ID, customCrest: crest };
  // Wappen auf der Brust: bearbeitetes Wappen, sonst Datensatz/mitgeliefert, sonst generiert.
  const crestOnKit = crest ?? resolveCrestImage({ ...activeClub, customCrest: undefined }) ?? crestSvgDataUrl(activeClub);
  const [tab, setTab] = useState<EditorTab>('home');

  const save = () => {
    // 1) Spielweiter Override-Store (primäre Anzeigequelle) — für den GEWÄHLTEN Verein.
    const toOverride = (s: KitState, which: 'home' | 'away'): KitOverride | undefined => {
      if (s.image) return { image: s.image, design: s.design };
      return kitEquals(s.design, defaultKit(activeClub, which)) ? undefined : { design: s.design };
    };
    setClubOverride(activeClub, {
      crest,
      home: toOverride(home, 'home'),
      away: toOverride(away, 'away'),
    });
    // 2) Save-Objekt synchron halten (abwärtskompatibel; Design-Fallback).
    onSaved?.(activeClub.id, { customCrest: crest, kits: { home: home.design, away: away.design } });
    // Fenster NICHT schließen — nur speichern und kurz bestätigen.
    setSaved(true);
    if (savedTimer.current) clearTimeout(savedTimer.current);
    savedTimer.current = setTimeout(() => setSaved(false), 2000);
  };

  const kitThumb = (which: 'home' | 'away', st: KitState) => (
    <KitImage kit={st.design} image={st.image} crest={crestOnKit} size={30} />
  );

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-xl ce-modal" onClick={(e) => e.stopPropagation()}>
        <div className="ce-header">
          <h2 className="ce-title">Trikots & Wappen</h2>
          <div className="ce-head-pick">
            <span className="ce-field-lbl">Verein</span>
            <Select className="ce-select" size="s" width={300} value={selectedId} onChange={(v) => setSelectedId(v)} aria-label="Verein">
              {sortedClubs.map((c) => (
                <option key={c.id} value={c.id}>{c.name}{c.id === club.id ? ' (dein Verein)' : ''}</option>
              ))}
            </Select>
          </div>
          <Seg size="s" value={tab} onChange={(v) => setTab(v)} className="ce-tabs" aria-label="Bereich"
            options={[
              { v: 'crest', label: <span className="ce-tab-l"><ClubCrest club={previewClub} size={20} />Wappen</span> },
              { v: 'home', label: <span className="ce-tab-l">{kitThumb('home', home)}Heimtrikot</span> },
              { v: 'away', label: <span className="ce-tab-l">{kitThumb('away', away)}Auswärtstrikot</span> },
            ]} />
          <button className="modal-close" onClick={onClose}>×</button>
        </div>

        <div className={`ce-body ${tab === 'crest' ? '' : 'ce-body-kit'}`}>
          {tab === 'crest' ? (
            <section className="ce-section">
              <h3 className="ce-sec-title">Wappen</h3>
              <div className="ce-crest-row">
                <div className="ce-crest-preview"><ClubCrest club={previewClub} size={96} /></div>
                <div className="ce-crest-actions">
                  <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/svg+xml" style={{ display: 'none' }}
                    onChange={(e) => handleCrestFile(e.target.files?.[0] ?? null)} />
                  <button className="b3 b3-s" onClick={() => fileRef.current?.click()} disabled={busy}>
                    {busy ? 'Lädt …' : 'Wappen hochladen'}
                  </button>
                  <button className="b3 b3-s" onClick={() => setCrest(undefined)} disabled={busy || !crest}>
                    Wappen zurücksetzen
                  </button>
                  <p className="ce-hint">PNG, JPG oder SVG. Wird automatisch auf max. {MAX_CREST_PX} px verkleinert. Das Wappen sitzt auch auf der Brust beider Trikots.</p>
                  {err && <p className="ce-err">{err}</p>}
                </div>
              </div>
              <div className="ce-crest-kits">
                <KitImage kit={home.design} image={home.image} crest={crestOnKit} size={150} />
                <KitImage kit={away.design} image={away.image} crest={crestOnKit} size={150} />
              </div>
              <p className="ce-note">Anpassungen gelten spielweit — über alle Spielstände hinweg und auch für neue Spiele.</p>
            </section>
          ) : (
            <KitTab key={`${activeClub.id}-${tab}`} club={activeClub} which={tab} crest={crestOnKit}
              state={tab === 'home' ? home : away} onChange={tab === 'home' ? setHome : setAway} />
          )}
        </div>

        <div className="ce-foot">
          {saved && <span className="ce-saved" role="status">Gespeichert</span>}
          <span className="ce-foot-note">Gilt spielweit, auch für neue Spiele.</span>
          <button className="b3" onClick={onClose}>Schließen</button>
          <button className="b3 b3-primary" onClick={save}>Speichern</button>
        </div>
      </div>
    </div>
  );
}
