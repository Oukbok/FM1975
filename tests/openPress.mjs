// Presse (Sportzeitung) öffnen: seit 12/2026 kein Reiter der Zentrale mehr (Wunsch Pascal),
// darum über die Suche oben (Seiten-Treffer „Presse“).
export async function openPress(page) {
  await page.locator('.srch-btn').first().click();
  await page.locator('.srch-input').fill('Zeitung');
  await page.locator('.srch-row[data-kind="page"]:has-text("Presse")').first().click({ timeout: 5000 });
  await page.waitForSelector('.np-box', { timeout: 8000 });
  await page.waitForTimeout(300);
}
