// =============================================================================
// Seitenleiste: Sprache der Inhalte wählen (contentLang.ts). Neben den Sprachen des Spiels jede
// weitere per Kürzel (BCP 47, z. B. fr, pt-BR, ja) – der Datensatz kann Texte in Sprachen tragen,
// die das Spiel selbst noch nicht anbietet. Für Tests: `.ed-clang`, Auswahl `[data-act=clang]`.
// =============================================================================
import { useState } from 'react';
import Icon from '../components/Icon';
import Select from '../ui/Select';
import { baseLang, canonLang, contentLangs, langName, setContentLang, useContentLang } from './contentLang';

const ADD = '+';

export function ContentLangPick() {
  const lang = useContentLang();
  const [adding, setAdding] = useState(false);
  const [code, setCode] = useState('');
  const ok = canonLang(code);
  const add = () => { if (ok) { setContentLang(ok); setAdding(false); setCode(''); } };
  return (
    <div className="ed-clang" title="In welcher Sprache die Texte des Datensatzes (Chronik, Ligen, Einrichtungen, Pressefragen …) gezeigt und bearbeitet werden. Die Sprache des Editors selbst stellst du in den Einstellungen des Spiels um.">
      <span className="ed-clang-l">Sprache der Inhalte</span>
      {adding ? (
        <div className="ed-clang-r">
          <input className={`ed-in ${code && !ok ? 'bad' : ''}`} autoFocus value={code} placeholder="Kürzel, z. B. fr" data-act="clang-code" translate="no"
            onChange={(e) => setCode(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') add(); if (e.key === 'Escape') setAdding(false); }} />
          <button type="button" className="ed-ib" disabled={!ok} title={ok ? `${langName(ok)} hinzufügen` : 'Gültiges Sprachkürzel eingeben'} aria-label="Sprache hinzufügen" data-act="clang-add" onClick={add}><Icon name="check" size={16} /></button>
        </div>
      ) : (
        <div className="ed-clang-r" data-act="clang">
          <Select className="ed-sel" value={lang} onChange={(v) => { if (v === ADD) setAdding(true); else setContentLang(v); }}>
            {contentLangs().map((l) => <option key={l} value={l}>{`${langName(l)}${l === baseLang() ? ' *' : ''}`}</option>)}
            <option value={ADD}>Weitere Sprache …</option>
          </Select>
        </div>
      )}
    </div>
  );
}
