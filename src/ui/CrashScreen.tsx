// Statt eines weißen Bildschirms: Fängt einen Absturz der Oberfläche ab und zeigt die Fehlermeldung
// (zum Weitergeben) mit „Neu laden“. Fehlende Programmteile nach einer neuen Veröffentlichung
// (ui/chunkReload.ts) laden die Seite einmal von selbst neu.
import { Component, ReactNode } from 'react';
import { isChunkLoadError, reloadAfterChunkError } from './chunkReload';

export class CrashScreen extends Component<{ children: ReactNode }, { err: Error | null }> {
  state: { err: Error | null } = { err: null };
  static getDerivedStateFromError(err: Error) { return { err }; }
  componentDidCatch(err: Error) {
    console.error('Absturz der Oberfläche', err);
    if (isChunkLoadError(err)) reloadAfterChunkError(err);
  }
  render() {
    const { err } = this.state;
    if (!err) return this.props.children;
    const text = `${err.name}: ${err.message}\n${(err.stack ?? '').split('\n').slice(0, 8).join('\n')}\n${navigator.userAgent}`;
    return (
      <div className="crash-screen" role="alert">
        <h2>Da ist etwas schiefgegangen</h2>
        <p>Bitte diese Meldung weitergeben (Screenshot genügt) und die Seite neu laden. Gespeicherte Spielstände bleiben erhalten.</p>
        <pre>{text}</pre>
        <div className="crash-actions">
          <button className="b3 b3-primary" onClick={() => location.reload()}>Neu laden</button>
          <button onClick={() => navigator.clipboard?.writeText(text).catch(() => {})}>Meldung kopieren</button>
        </div>
      </div>
    );
  }
}
