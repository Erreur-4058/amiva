import { test, expect } from '@playwright/test';
import { loginAsAdmin, getAdminToken } from './helpers.js';

test.describe('6. Relation 1-N Prestations / Atelier IA (F11)', () => {
  test('affichage, création de prestation liée à un bien et évolution de statut', async ({
    page,
    request,
  }) => {
    await loginAsAdmin(page);
    const token = await getAdminToken(request);

    // Créer une agence et un bien dédiés pour isoler le test même en parallèle
    const agRes = await request.post('/api/agences', {
      headers: { Authorization: `Bearer ${token}` },
      data: {
        nom: `Agence Atelier ${Date.now()}`,
        email: 'atelier@test.fr',
        telephone: '04 78 00 00 02',
        ville: 'Lyon',
      },
    });
    const agence = await agRes.json();

    const bienRes = await request.post('/api/biens', {
      headers: { Authorization: `Bearer ${token}` },
      data: {
        titre: `Bien Atelier Test ${Date.now()}`,
        description: 'Bien dédié au test Atelier IA',
        prix: 310000,
        statut: 'En vente',
        mis_en_avant: false,
        agence_id: agence.id,
      },
    });
    const bien = await bienRes.json();

    try {
      // 1. Créer une prestation depuis /atelier-ia
      await page.goto('/atelier-ia');
      await expect(page.locator('#tbody-prestations tr').first()).toBeVisible();

      await page.selectOption('#bien_id', String(bien.id));
      await page.selectOption('#type_service', 'Mise en scène virtuelle');
      await page.click('#form-commande button[type="submit"]');

      await expect(page.locator('#tbody-prestations')).toContainText(bien.titre);
      await expect(page.locator('#tbody-prestations')).toContainText(
        'Mise en scène virtuelle'
      );

      // 2. Changer le statut de la prestation sur /biens/:id/prestations
      await page.goto(`/biens/${bien.id}/prestations`);
      const selectStatut = page.locator('#tbody-prestations .select-statut').first();
      await selectStatut.selectOption('Livré');
      await expect(page.locator('#tbody-prestations .badge').first()).toContainText('Livré');

      // 3. Vérifier l'affichage sur la fiche détaillée du bien (/biens/:id)
      await page.goto(`/biens/${bien.id}`);
      await expect(page.locator('#contenu-bien')).toContainText(
        'Mise en scène virtuelle'
      );
      await expect(page.locator('#contenu-bien')).toContainText('Livré');
    } finally {
      await request.delete(`/api/agences/${agence.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
    }
  });
});
