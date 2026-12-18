import { test, expect } from "./helpers/test";

// Standalone pan y queso: no match, no backend writes. Everything lives in
// localStorage, so each test starts from a clean page.
test.describe("pan y queso", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/#/pan-y-queso");
    await page.evaluate(() => localStorage.removeItem("fulbin:pan-y-queso"));
    await page.reload();
  });

  test("splash links to pan y queso", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Pan y queso" }).click();
    await expect(page).toHaveURL(/#\/pan-y-queso$/);
  });

  test("splash: armar partido y armar torneo llevan a su pantalla", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Armar partido" }).click();
    await expect(page).toHaveURL(/#\/nuevo$/);

    await page.goto("/");
    await page.getByRole("button", { name: "Armar torneo" }).click();
    await expect(page).toHaveURL(/#\/torneo\/nuevo$/);
  });

  test("picks two full teams by turns", async ({ page }) => {
    const input = page.getByLabel("Nombre del jugador");
    for (const name of ["Juan", "Pedro", "Tito", "Lucas", "Nico", "Sofi"]) {
      await input.fill(name);
      await input.press("Enter");
    }
    await expect(page.locator(".pyq-chip")).toHaveCount(6);

    await page.getByRole("button", { name: "Elegir capitanes" }).click();
    await page.locator(".pyq-player", { hasText: "Juan" }).click();
    await page.locator(".pyq-player", { hasText: "Pedro" }).click();
    await page.getByRole("button", { name: "Pan y queso", exact: true }).click();

    // The walk-off runs a few steps, then whoever stepped last picks first.
    await page.getByRole("button", { name: "Empezar a elegir" }).click({ timeout: 10_000 });

    for (let i = 0; i < 4; i++) {
      await page.locator(".pyq-player").first().click();
    }

    const teams = page.locator(".pyq-team");
    await expect(teams.nth(0).locator(".pyq-team-player")).toHaveCount(3);
    await expect(teams.nth(1).locator(".pyq-team-player")).toHaveCount(3);
    await expect(page.getByRole("button", { name: "Compartir" })).toBeVisible();
  });

  test("pasting a WhatsApp list adds every name", async ({ page }) => {
    const input = page.getByLabel("Nombre del jugador");
    await input.focus();
    await page.evaluate(() => {
      const el = document.activeElement as HTMLInputElement;
      const data = new DataTransfer();
      data.setData("text", "1. Juan\n2. Pedro\n3. Tito");
      el.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }));
    });
    await expect(page.locator(".pyq-chip")).toHaveCount(3);
  });
});
