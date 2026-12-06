// Menü des Datensatz-Editors (Seitenleiste, Umbau 12/2026): Nur das Menü des aktiven Bereichs
// ist aufgeklappt. `goSec` klappt bei Bedarf das passende Hauptmenü auf und wählt den Bereich.
export async function goSec(page, sec) {
  const item = page.locator(`.ed-nav-item[data-sec="${sec}"]`);
  if (!(await item.isVisible())) await page.locator(`.ed-nav-grp[data-secs~="${sec}"]`).click();
  await item.click();
}
