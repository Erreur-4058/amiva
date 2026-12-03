import { test, expect } from '@playwright/test';

const TOUTES_PAGES = [
  '/',
  '/agences',
  '/agences/1',
  '/agences/nouveau',
  '/agences/1/modifier',
  '/agences/1/biens',
  '/biens',
  '/biens/1',
  '/biens/nouveau',
  '/biens/1/modifier',
  '/biens/1/prestations',
  '/atelier-ia',
  '/tags',
  '/tags/1',
  '/schema',
  '/connexion',
  '/login',
  '/page-inexistante-404',
];

test.describe('16. Navigation exhaustive sur toutes les routes & liens croisés', () => {
  for (const route of TOUTES_PAGES) {
    test(`barre de navigation présente et logo AMIVA cliquable sur ${route}`, async ({
      page,
    }) => {
      await page.goto(route);
      await expect(page.locator('header.navbar')).toBeVisible();
      await expect(page.locator('header.navbar a.brand')).toContainText('AMIVA');
      await page.click('header.navbar a.brand');
      await expect(page).toHaveURL('/');
    });
  }

  test('liens croisés spécifiques : /biens/12 -> /agences, /agences/8 -> /biens, /tags/4 -> /atelier-ia', async ({
    page,
  }) => {
    await page.goto('/biens/12');
    await page.click('nav.nav-links a[href="/agences"]');
    await expect(page).toHaveURL('/agences');

    await page.goto('/agences/8');
    await page.click('nav.nav-links a[href="/biens"]');
    await expect(page).toHaveURL('/biens');

    await page.goto('/tags/4');
    await page.click('nav.nav-links a[href="/atelier-ia"]');
    await expect(page).toHaveURL('/atelier-ia');

    await page.click('nav.nav-links a[href="/tags"]');
    await expect(page).toHaveURL('/tags');

    await page.goto('/connexion');
    await page.click('nav.nav-links a[href="/schema"]');
    await expect(page).toHaveURL('/schema');
  });

  test('boutons Annuler sur les formulaires agence et bien', async ({ page }) => {
    await page.goto('/agences/1/modifier');
    await page.click('a.btn-secondary:has-text("Annuler")');
    await expect(page).toHaveURL('/agences');

    await page.goto('/biens/1/modifier');
    await page.click('a.btn-secondary:has-text("Annuler")');
    await expect(page).toHaveURL('/biens');
  });
});
