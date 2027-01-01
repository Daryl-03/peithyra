import { expect, test } from "@playwright/test";

test("le menu tactile revient à la recherche et Lancer reste utilisable", async ({
    page,
}) => {
    await page.goto("/fr/agora");
    const list = page.getByRole("dialog", { name: "Les débats" });
    await expect(list.getByRole("tab", { selected: true })).toHaveText(
        "À rejoindre",
    );
    const menu = page.getByRole("button", { name: "Ouvrir le menu" });
    await menu.tap();
    await page.getByRole("button", { name: "Fermer le menu" }).tap();
    await list
        .getByRole("button", { name: "Rechercher dans les débats" })
        .tap();
    const search = list.getByRole("searchbox");
    await search.fill("musées");
    await menu.tap();
    await expect(page.getByRole("dialog", { name: "Menu" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(search).toHaveValue("musées");
    await expect(menu).toBeFocused();
    await page.route("**/api/auth/login**", (route) =>
        route.fulfill({ body: "Login" }),
    );
    await page.getByRole("link", { name: "Lancer", exact: true }).tap();
    await expect(page).toHaveURL(/\/api\/auth\/login\?lang=fr/);
});

test("la barre du navigateur ne décale pas l’en-tête sur le titre", async ({
    page,
}) => {
    await page.goto("/fr/agora");
    const title = page.getByRole("heading", { name: "Les débats" });
    await expect(title).toBeVisible();
    // Apply the override after navigation so Chrome keeps it on the target document.
    const toolbar = 54;
    const height = await page.evaluate(() => window.innerHeight);
    const client = await page.context().newCDPSession(page);
    await client.send("Emulation.setSmallViewportHeightDifferenceOverride", {
        difference: toolbar,
    });
    // Simulate the toolbar being fully expanded, when the dynamic height equals the small height.
    await page.addStyleTag({ content: ".min-h-dvh { min-height: 100svh }" });
    await expect(page.locator("body")).toHaveCSS(
        "height",
        `${height - toolbar}px`,
    );
    const header = page.locator("header:visible");
    const bottom = await header.evaluate(
        (el) => el.getBoundingClientRect().bottom,
    );
    const search = page.getByRole("button", {
        name: "Rechercher dans les débats",
    });
    for (const control of [title, search]) {
        expect(
            await control.evaluate((el) => el.getBoundingClientRect().top),
        ).toBeGreaterThanOrEqual(bottom);
    }
    await page.getByRole("button", { name: "Retour au débat" }).tap();
    await expect(title).toBeHidden();
    await expect
        .poll(() => header.evaluate((el) => el.getBoundingClientRect().top))
        .toBe(0);
    await page.setViewportSize({ width: 360, height: 320 });
    await page.evaluate(() => window.scrollTo(0, 150));
    await expect
        .poll(() => page.evaluate(() => window.scrollY))
        .toBeGreaterThan(0);
    await expect
        .poll(() => header.evaluate((el) => el.getBoundingClientRect().top))
        .toBe(0);
});

test("sur tablette, la navigation reste accessible et le filtre passe à la colonne desktop", async ({
    page,
}) => {
    await page.setViewportSize({ width: 768, height: 900 });
    await page.goto("/fr/agora");
    const list = page.getByRole("dialog", { name: "Les débats" });
    await expect(list).toBeVisible();
    await page.getByRole("button", { name: /Passer au mode/ }).tap();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await list
        .getByRole("button", { name: "Rechercher dans les débats" })
        .tap();
    await list.getByRole("searchbox").fill("Alice");
    await page.setViewportSize({ width: 1023, height: 900 });
    await expect(list).toBeVisible();
    await page.setViewportSize({ width: 1024, height: 900 });
    await expect(list).toBeHidden();
    await expect(page.getByRole("searchbox")).toHaveValue("Alice");
});

test("Tab et Maj+Tab restent dans la liste ouverte manuellement, en incluant son en-tête", async ({
    page,
}) => {
    await page.goto("/fr/agora");
    const back = page.getByRole("button", { name: "Retour au débat" });
    await back.tap();
    await page.getByRole("button", { name: "Tous les débats" }).tap();
    await expect(back).toBeFocused();
    const list = page.getByRole("dialog", { name: "Les débats" });
    const home = list.getByRole("link", { name: "Peithyra, accueil" });
    await home.focus();
    await page.keyboard.press("Shift+Tab");
    await expect(list.getByRole("tabpanel").getByRole("button")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(home).toBeFocused();
});
