import { test, expect } from '@playwright/test';

test.describe('1. Démarrage, Port 3000 & Données initiales (D1 à D4)', () => {
  test('la page d’accueil charge sur le port 3000 avec des biens mis en avant', async ({
    page,
  }) => {
    const response = await page.goto('/');
    expect(response?.status()).toBe(200);
    await expect(page.locator('h1').first()).toContainText('AMIVA');

    const featuredCards = page.locator('#biens-vedettes article.card');
    await expect(featuredCards.first()).toBeVisible();
    expect(await featuredCards.count()).toBeGreaterThanOrEqual(1);
  });

  test('présence d’au moins 5 agences, 5 biens, 5 prestations et 5 tags', async ({
    page,
  }) => {
    await page.goto('/agences');
    await expect(page.locator('#liste-agences article.card').first()).toBeVisible();
    expect(await page.locator('#liste-agences article.card').count()).toBeGreaterThanOrEqual(5);

    await page.goto('/biens');
    await expect(page.locator('#liste-biens article.card').first()).toBeVisible();
    expect(await page.locator('#liste-biens article.card').count()).toBeGreaterThanOrEqual(5);

    await page.goto('/atelier-ia');
    await expect(page.locator('#tbody-prestations tr a').first()).toBeVisible();
    expect(await page.locator('#tbody-prestations tr').count()).toBeGreaterThanOrEqual(5);

    await page.goto('/tags');
    await expect(page.locator('#liste-tags article.card').first()).toBeVisible();
    expect(await page.locator('#liste-tags article.card').count()).toBeGreaterThanOrEqual(5);
  });

  test('idempotence des données : aucun doublon après rechargements', async ({
    request,
  }) => {
    const [ag1, bi1, pr1, ta1] = await Promise.all([
      request.get('/api/agences').then((r) => r.json()),
      request.get('/api/biens').then((r) => r.json()),
      request.get('/api/prestations').then((r) => r.json()),
      request.get('/api/tags').then((r) => r.json()),
    ]);

    const nomsAgences = new Set(ag1.map((a) => a.nom));
    const titresBiens = new Set(bi1.map((b) => b.titre));
    const labelsTags = new Set(ta1.map((t) => t.label));

    expect(nomsAgences.size).toBe(ag1.length);
    expect(titresBiens.size).toBe(bi1.length);
    expect(labelsTags.size).toBe(ta1.length);
    expect(pr1.length).toBeGreaterThanOrEqual(5);
  });
});
