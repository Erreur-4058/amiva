import { test, expect } from '@playwright/test';
import { loginAsAdmin, expectSortedFr, getAdminToken } from './helpers.js';

test.describe('3. Tris & Cohérence d’affichage (N3)', () => {
  test('toutes les listes sont triées selon l’ordre alphabétique documenté', async ({
    page,
  }) => {
    // Agences par nom
    await page.goto('/agences');
    await expect(page.locator('#liste-agences article.card h2 a').first()).toBeVisible();
    const nomsAgences = await page
      .locator('#liste-agences article.card h2 a')
      .allTextContents();
    expectSortedFr(nomsAgences);

    // Biens par titre
    await page.goto('/biens');
    await expect(page.locator('#liste-biens article.card h2 a').first()).toBeVisible();
    const titresBiens = await page
      .locator('#liste-biens article.card h2 a')
      .allTextContents();
    expectSortedFr(titresBiens);

    // Tags par label
    await page.goto('/tags');
    await expect(page.locator('#liste-tags article.card h2 a').first()).toBeVisible();
    const labelsTags = await page
      .locator('#liste-tags article.card h2 a')
      .allTextContents();
    expectSortedFr(labelsTags);

    // Prestations Atelier IA par titre du bien
    await page.goto('/atelier-ia');
    await expect(page.locator('#tbody-prestations tr td:first-child a').first()).toBeVisible();
    const biensPrestations = await page
      .locator('#tbody-prestations tr td:first-child a')
      .allTextContents();
    expectSortedFr(biensPrestations);

    // Biens sur fiche agence triés
    await page.goto('/agences');
    await page.locator('#liste-agences article.card h2 a').first().click();
    const biensAgence = await page
      .locator('#contenu-agence article.card h3 a')
      .allTextContents();
    expectSortedFr(biensAgence);

    // Biens sur fiche tag triés
    await page.goto('/tags');
    await page.locator('#liste-tags article.card h2 a').first().click();
    const biensTag = await page
      .locator('#contenu-tag article.card h2 a')
      .allTextContents();
    expectSortedFr(biensTag);
  });

  test('le tri est dynamique en base avec AAA... et ZZZ...', async ({
    page,
    request,
  }) => {
    await loginAsAdmin(page);
    const token = await getAdminToken(request);

    const createdIds = [];
    try {
      for (const nom of ['AAA Agence Test Tri', 'ZZZ Agence Test Tri']) {
        const res = await request.post('/api/agences', {
          headers: { Authorization: `Bearer ${token}` },
          data: {
            nom,
            email: 'tri@test.fr',
            telephone: '04 78 00 00 00',
            ville: 'Lyon',
          },
        });
        const created = await res.json();
        createdIds.push(created.id);
      }

      await page.goto('/agences');
      await expect(page.locator('#liste-agences article.card h2 a').first()).toBeVisible();
      const noms = await page
        .locator('#liste-agences article.card h2 a')
        .allTextContents();

      expect(noms.indexOf('AAA Agence Test Tri')).toBeLessThan(
        noms.indexOf('Brotteaux Conseil')
      );
      expect(noms.indexOf('ZZZ Agence Test Tri')).toBeGreaterThan(
        noms.indexOf('Villeurbanne Transactions')
      );
    } finally {
      for (const id of createdIds) {
        await request.delete(`/api/agences/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
      }
    }
  });
});
