// MOCKUP (nicht mergen): Kopfzeile der Taktikseite in Varianten, Wahl über localStorage 'headVariant'.
import type { ReactNode } from 'react';
import Icon from '../Icon';

export interface HeadParts { idea: string; form: string; def: string | null; wizard: ReactNode; saveLoad: ReactNode; cohesion: number }

const Kv = ({ k, v, sub }: { k: string; v: string; sub?: string }) => (
  <span className="thm-kv"><span className="k">{k}</span><span className="v">{v}</span>{sub && <span className="s">{sub}</span>}</span>
);
const Room = () => (
  <span className="thm-room"><span className="k">Spielraum</span><span className="r"><Icon name="navPrev" size={13} /><Icon name="navNext" size={13} /> verstellbar</span><span className="r"><Icon name="lockClosed" size={13} /> fest</span></span>
);

export function TacticsHeadMock({ v, p }: { v: string; p: HeadParts }) {
  const defTxt = p.def ?? 'wie mit Ball';
  if (v === 'strip') return (
    <div className="thm thm-strip card"><Kv k="Grundidee" v={p.idea} /><i className="sep" /><Kv k="Mit Ball" v={p.form} /><i className="sep" /><Kv k="Gegen den Ball" v={defTxt} /><i className="sep" /><Room />
      <span className="thm-btns">{p.wizard}{p.saveLoad}</span></div>
  );
  if (v === 'cols') return (
    <div className="thm thm-cols">
      <div className="card thm-c"><Kv k="Mit Ball" v={p.form} /><Kv k="Gegen den Ball" v={defTxt} /></div>
      <div className="card thm-c"><Kv k="Grundidee" v={p.idea} /><Room />{p.wizard}</div>
      <div className="card thm-c thm-c-btn">{p.saveLoad}</div>
    </div>
  );
  if (v === 'navy') return (
    <div className="thm thm-navy"><Kv k="Grundidee" v={p.idea} /><Kv k="Mit Ball" v={p.form} /><Kv k="Gegen den Ball" v={defTxt} /><Room />
      <span className="thm-btns">{p.wizard}{p.saveLoad}</span></div>
  );
  if (v === 'title') return (
    <div className="thm thm-title card">
      <span className="thm-big"><span className="k">Grundidee</span><span className="v">{p.idea}</span></span>
      <span className="thm-sub"><span>{p.form}</span><span className="dot" /><span>gegen den Ball {defTxt}</span><span className="dot" /><span>eingespielt {p.cohesion} %</span></span>
      <span className="thm-btns">{p.wizard}{p.saveLoad}</span>
    </div>
  );
  if (v === 'two') return (
    <div className="thm thm-two">
      <div className="card thm-c"><Kv k="Grundidee" v={p.idea} /><i className="sep" /><Kv k="Mit Ball" v={p.form} /><i className="sep" /><Kv k="Gegen den Ball" v={defTxt} /><i className="sep" /><Room /><span className="thm-btns">{p.wizard}</span></div>
      <div className="card thm-c thm-c-btn">{p.saveLoad}</div>
    </div>
  );
  if (v === 'tabs') return (
    <div className="thm thm-tabs">
      <div className="thm-t"><Kv k="Formation" v={p.form} sub={`gegen den Ball ${defTxt}`} /></div>
      <div className="thm-t"><Kv k="Grundidee" v={p.idea} /><Room />{p.wizard}</div>
      <div className="thm-t thm-c-btn">{p.saveLoad}</div>
    </div>
  );
  return null;
}
