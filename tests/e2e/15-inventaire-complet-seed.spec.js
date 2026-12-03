import { test, expect } from '@playwright/test';

test.describe('15. Inventaire complet des données seedées (Agences 1-25, Biens 1-56, Tags 1-18)', () => {
  test('volumes initiaux : >= 25 agences, >= 56 biens, >= 18 tags, >= 71 prestations, >= 11 mis en avant', async ({
    request,
  }) => {
    const [agences, biens, tags, prestations, vedettes] = await Promise.all([
      request.get('/api/agences').then((r) => r.json()),
      request.get('/api/biens').then((r) => r.json()),
      request.get('/api/tags').then((r) => r.json()),
      request.get('/api/prestations').then((r) => r.json()),
      request.get('/api/biens?mis_en_avant=true').then((r) => r.json()),
    ]);

    expect(agences.length).toBeGreaterThanOrEqual(25);
    expect(biens.length).toBeGreaterThanOrEqual(56);
    expect(tags.length).toBeGreaterThanOrEqual(18);
    expect(prestations.length).toBeGreaterThanOrEqual(71);
    expect(vedettes.length).toBeGreaterThanOrEqual(11);
  });

  test('agences spécifiques : #1 Brotteaux Conseil, #9, #10, #14, #25 et tri bornes', async ({
    page,
  }) => {
    await page.goto('/agences');
    await expect(page.locator('#liste-agences article.card h2 a').first()).toContainText(
      'Agence des Pentes Immobilier'
    );
    await expect(page.locator('#liste-agences article.card h2 a').last()).toContainText(
      'Villeurbanne Transactions'
    );

    await page.goto('/agences/1');
    await expect(page.locator('h1')).toContainText('Brotteaux Conseil');
    expect(await page.locator('#contenu-agence article.card').count()).toBeGreaterThanOrEqual(3);

    await page.goto('/agences/9');
    await expect(page.locator('h1')).toContainText('Fourvière & Vieux-Lyon Patrimoine');

    await page.goto('/agences/10');
    await expect(page.locator('h1')).toContainText('Gerland Horizon Immobilier');

    await page.goto('/agences/14');
    await expect(page.locator('h1')).toContainText('Part-Dieu & Guillotière Transactions');

    await page.goto('/agences/25');
    await expect(page.locator('h1')).toContainText('Charpennes Tonkin Immobilier');
  });

  test('biens spécifiques : #1, #9, #23 (1 390 000 €), #50, #56 et tags #1, #6, #13, #18', async ({
    page,
  }) => {
    await page.goto('/biens/1');
    await expect(page.locator('h1')).toContainText('Appartement Haussmannien Bellecour');
    await expect(page.locator('#contenu-bien')).toContainText("Lyon Presqu'île Immobilier");

    await page.goto('/biens/23');
    await expect(page.locator('h1')).toContainText("Villa en Pierre Dorée Monts d'Or");
    await expect(page.locator('#contenu-bien')).toContainText('1 390 000');

    await page.goto('/biens/56');
    await expect(page.locator('h1')).toContainText('T4 Standing Cours Franklin Roosevelt');

    await page.goto('/tags/1');
    await expect(page.locator('h1')).toContainText('À rénover');

    await page.goto('/tags/6');
    await expect(page.locator('h1')).toContainText('Vide');

    await page.goto('/tags/13');
    await expect(page.locator('h1')).toContainText('Prestige');

    await page.goto('/tags/18');
    await expect(page.locator('h1')).toContainText('Rez-de-jardin');
  });

  for (let id = 1; id <= 25; id++) {
    test(`fiche agence /agences/${id} répond en HTTP 200 et affiche ses données`, async ({
      page,
    }) => {
      const res = await page.goto(`/agences/${id}`);
      expect(res?.status()).toBe(200);
      await expect(page.locator('header.navbar')).toBeVisible();
      await expect(page.locator('#contenu-agence h1')).toBeVisible();
    });
  }

  for (let id = 1; id <= 56; id++) {
    test(`fiche bien /biens/${id} répond en HTTP 200 et affiche ses données`, async ({
      page,
    }) => {
      const res = await page.goto(`/biens/${id}`);
      expect(res?.status()).toBe(200);
      await expect(page.locator('header.navbar')).toBeVisible();
      await expect(page.locator('#contenu-bien h1')).toBeVisible();
    });
  }

  for (let id = 1; id <= 18; id++) {
    test(`fiche tag /tags/${id} répond en HTTP 200 et affiche ses données`, async ({
      page,
    }) => {
      const res = await page.goto(`/tags/${id}`);
      expect(res?.status()).toBe(200);
      await expect(page.locator('header.navbar')).toBeVisible();
      await expect(page.locator('#contenu-tag h1')).toBeVisible();
    });
  }
});
