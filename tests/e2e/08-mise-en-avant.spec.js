import { test, expect } from '@playwright/test';
import { loginAsAdmin, getAdminToken } from './helpers.js';

test.describe('8. Mise en avant sur la page d’accueil (F13, F14)', () => {
  test('ajouter, retirer et vider temporairement tous les biens mis en avant', async ({
    page,
    request,
  }) => {
    await loginAsAdmin(page);
    const token = await getAdminToken(request);

    const tousBiens = await request.get('/api/biens').then((r) => r.json());
    const initialFeaturedIds = tousBiens
      .filter((b) => b.mis_en_avant)
      .map((b) => b.id);
    const nonFeatured = tousBiens.find((b) => !b.mis_en_avant);
    expect(nonFeatured).toBeTruthy();

    try {
      // 1. Mettre en avant un bien qui ne l'était pas
      await page.goto(`/biens/${nonFeatured.id}`);
      await page.click('#btn-toggle-vedette');
      await expect(page.locator('#contenu-bien')).toContainText('Mis en avant');

      await page.goto('/');
      await expect(page.locator('#biens-vedettes')).toContainText(
        nonFeatured.titre
      );

      // 2. Retirer la mise en avant de ce bien
      await page.goto(`/biens/${nonFeatured.id}`);
      await page.click('#btn-toggle-vedette');
      await page.goto('/');
      await expect(page.locator('#biens-vedettes')).not.toContainText(
        nonFeatured.titre
      );

      // 3. Retirer temporairement la mise en avant de TOUS les biens
      for (const b of tousBiens) {
        if (b.mis_en_avant) {
          await request.patch(`/api/biens/${b.id}/mise-en-avant`, {
            headers: { Authorization: `Bearer ${token}` },
            data: { mis_en_avant: false },
          });
        }
      }

      await page.goto('/');
      await expect(page.locator('#biens-vedettes')).toContainText(
        "Aucun bien n'est actuellement mis en avant"
      );
    } finally {
      // Restaurer l'état initial des biens mis en avant
      const currentBiens = await request.get('/api/biens').then((r) => r.json());
      for (const b of currentBiens) {
        const shouldBeFeatured = initialFeaturedIds.includes(b.id);
        if (Boolean(b.mis_en_avant) !== shouldBeFeatured) {
          await request.patch(`/api/biens/${b.id}/mise-en-avant`, {
            headers: { Authorization: `Bearer ${token}` },
            data: { mis_en_avant: shouldBeFeatured },
          });
        }
      }
    }
  });
});
