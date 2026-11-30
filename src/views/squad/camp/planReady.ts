// =============================================================================
// TRAININGSLAGER-PLANER – Prüfliste „Bereit zum Buchen“. Eine Zeile je Bedingung mit
// Schritt (für den Sprung dorthin), Stand und – wenn offen – was noch fehlt. Dieselbe
// Liste steuert die Marken an den Schritt-Reitern, die Prüfliste rechts und den Hinweis
// neben „Trainingslager buchen“ (Wunsch Pascal: man sieht sofort, warum Buchen nicht geht).
// Nur Anzeige: die Buchung prüft weiter selbst (game/trainingCampGame.ts `bookCamp`).
// =============================================================================
import { fmtDM } from '../../../ui/format';

export interface ReadyItem {
  key: 'dates' | 'dest' | 'lodging' | 'program' | 'group' | 'money';
  step: number;
  label: string;
  ok: boolean;
  /** Gewählter Stand (rechts in der Zeile). */
  value: string;
  /** Was fehlt (nur wenn !ok) – kurz, als Aufforderung. */
  todo?: string;
}

export function readyItems(x: {
  dateErr?: string; dateText: string;
  destName?: string; destOk: boolean; destReason?: string;
  lodgingName?: string;
  programErr?: string | null; programText: string;
  pros: number; youth: number; minGroup: number;
  cost?: number; balance: number;
}): ReadyItem[] {
  const group = x.pros + x.youth;
  const items: ReadyItem[] = [
    { key: 'dates', step: 0, label: 'Zeitraum', ok: !x.dateErr, value: x.dateErr ? 'offen' : x.dateText, todo: x.dateErr },
    {
      key: 'dest', step: 1, label: 'Ziel', ok: !!x.destName && x.destOk, value: x.destName ?? 'nicht gewählt',
      todo: !x.destName ? 'Ziel auf der Karte wählen' : !x.destOk ? `${x.destName} ist nicht buchbar${x.destReason ? `: ${x.destReason}` : ''}` : undefined,
    },
    {
      key: 'lodging', step: 1, label: 'Unterkunft', ok: !!x.lodgingName && x.destOk, value: x.lodgingName && x.destOk ? x.lodgingName : 'nach dem Ziel',
      todo: !x.destName || !x.destOk ? 'Erst ein buchbares Ziel wählen' : !x.lodgingName ? 'Unterkunft wählen' : undefined,
    },
    { key: 'program', step: 2, label: 'Programm', ok: !x.programErr, value: x.programText, todo: x.programErr ?? undefined },
    {
      key: 'group', step: 3, label: 'Reisegruppe', ok: group >= x.minGroup, value: `${x.pros} Profis${x.youth ? ` + ${x.youth} Jugend` : ''}`,
      todo: group < x.minGroup ? `Mindestens ${x.minGroup} Spieler mitnehmen (jetzt ${group})` : undefined,
    },
  ];
  if (x.cost != null && x.balance < x.cost) {
    items.push({ key: 'money', step: 1, label: 'Kasse', ok: false, value: `fehlen ${fmtDM(x.cost - x.balance)}`, todo: `Kontostand reicht nicht – es fehlen ${fmtDM(x.cost - x.balance)}` });
  }
  return items;
}

/** Erster offener Punkt (für den Sprung-Knopf), sonst undefined. */
export const firstOpen = (items: ReadyItem[]) => items.find((i) => !i.ok);

/** Schritt-Stand für die Reiter: offen, wenn dort etwas fehlt. */
export function stepState(items: ReadyItem[], step: number): 'ok' | 'open' {
  return items.some((i) => i.step === step && !i.ok) ? 'open' : 'ok';
}
