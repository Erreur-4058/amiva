import { test, expect } from '@playwright/test';

const PAGES_NAV = [
  '/',
  '/agences',
  '/biens',
  '/atelier-ia',
  '/tags',
  '/schema',
  '/connexion',
];

test.describe('2. Navigation globale & Liens cliquables (N1, N2)', () => {
  test('la barre de navigation principale est présente et fonctionnelle sur toutes les pages', async ({
    page,
  }) => {
    for (const url of PAGES_NAV) {
      await page.goto(url);
      const nav = page.locator('header.navbar nav.nav-links');
      await expect(nav).toBeVisible();
      await expect(nav.locator('a[href="/"]')).toBeVisible();
      await expect(nav.locator('a[href="/agences"]')).toBeVisible();
      await expect(nav.locator('a[href="/biens"]')).toBeVisible();
      await expect(nav.locator('a[href="/atelier-ia"]')).toBeVisible();
      await expect(nav.locator('a[href="/tags"]')).toBeVisible();
      await expect(nav.locator('a[href="/schema"]')).toBeVisible();
    }

    // Cliquer sur chaque lien de la barre depuis /
    await page.goto('/');
    for (const lien of ['/agences', '/biens', '/atelier-ia', '/tags', '/schema', '/']) {
      await page.click(`header.navbar nav.nav-links a[href="${lien}"]`);
      await expect(page).toHaveURL(lien);
    }
  });

  test('navigation croisée entre Accueil, Biens, Agences, Atelier IA et Tags', async ({
    page,
  }) => {
    // Accueil -> Bien détail
    await page.goto('/');
    await page.locator('#biens-vedettes article.card h2 a').first().click();
    await expect(page).toHaveURL(/\/biens\/\d+/);

    // Fiche bien -> Agence détail
    await page.locator('#contenu-bien a[href^="/agences/"]').first().click();
    await expect(page).toHaveURL(/\/agences\/\d+/);

    // Fiche agence -> Bien détail
    await page.locator('#contenu-agence article.card h3 a').first().click();
    await expect(page).toHaveURL(/\/biens\/\d+/);

    // Fiche bien -> Tag détail -> Bien détail
    await page.locator('#liste-tags-bien a[href^="/tags/"]').first().click();
    await expect(page).toHaveURL(/\/tags\/\d+/);
    await page.locator('#contenu-tag article.card h2 a').first().click();
    await expect(page).toHaveURL(/\/biens\/\d+/);

    // /agences -> /agences/:id
    await page.goto('/agences');
    await page.locator('#liste-agences article.card h2 a').first().click();
    await expect(page).toHaveURL(/\/agences\/\d+/);

    // /biens -> /biens/:id
    await page.goto('/biens');
    await page.locator('#liste-biens article.card h2 a').first().click();
    await expect(page).toHaveURL(/\/biens\/\d+/);

    // /atelier-ia -> /biens/:id
    await page.goto('/atelier-ia');
    await page.locator('#tbody-prestations a[href^="/biens/"]').first().click();
    await expect(page).toHaveURL(/\/biens\/\d+/);
  });
});
