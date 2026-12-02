// Ziel für Fenster-Portale: in den DisplayFrame (.display-content), nicht in document.body.
// Grund: Vereins- und Länderprofile öffnen innerhalb des DisplayFrame (eigener Stapelkontext durch
// die Skalierung). Ein Spielerprofil in document.body läge immer darüber und verdeckte jedes daraus
// geöffnete Profil (Fehler „Klick auf Nation/Vereinsprofil tut nichts“, 12/2026).
export const modalHost = (): Element =>
  (typeof document !== 'undefined' && (document.querySelector('.display-content') ?? document.body)) as Element;
