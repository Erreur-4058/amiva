import { test, expect } from '@playwright/test';

test.describe('9. Connexion & Schéma du projet', () => {
  test('échec de connexion, connexion réussie, déconnexion et page schéma', async ({
    page,
  }) => {
    await page.goto('/connexion');

    // 1. Mauvais identifiants
    await page.fill('#email', 'inconnu@amiva.fr');
    await page.fill('#mot_de_passe', 'mauvais');
    await page.click('button[type="submit"]');
    await expect(page.locator('#feedback .alert-erreur')).toBeVisible();

    // 2. Connexion avec le compte de test
    await page.click('#fill-admin');
    await page.click('button[type="submit"]');
    await page.waitForURL('/');
    await expect(page.locator('.user-pill')).toContainText('Camille Laurent');

    // 3. Déconnexion
    await page.click('#btn-logout');
    await expect(page).toHaveURL('/login');
    await expect(page.locator('.nav-auth a[href="/login"]')).toBeVisible();

    // 4. Page Schéma du projet
    await page.goto('/schema');
    await expect(page.locator('svg')).toBeVisible();
    await expect(page.locator('main')).toContainText('agences');
    await expect(page.locator('main')).toContainText('biens');
    await expect(page.locator('main')).toContainText('prestations');
    await expect(page.locator('main')).toContainText('bien_tag');
    await expect(page.locator('main')).toContainText('tags');
  });
});
